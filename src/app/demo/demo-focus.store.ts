import { Injectable, InjectionToken, inject } from '@angular/core';
import type { FocusSession, FocusSummary, FocusTaskType } from '../models/productivity.model';
import type { FocusTaskStatistics, FocusWeekSummary } from '../models/productivity.model';
import { calendarDay, focusWeekStart, validFocusDate } from '../utils/focus-statistics';
import { DemoBoardStore } from './demo-board.store';
import { DemoHabiticaStore } from './demo-habitica.store';

export interface DemoFocusSegment {
  start: string;
  end: string;
}

export interface DemoFocusRecord {
  session: FocusSession;
  segments: DemoFocusSegment[];
  operationIds: string[];
  startOperationId: string;
}

export class DemoFocusError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const timezone = 'Europe/Warsaw';
export const DEMO_FOCUS_SEED = new InjectionToken<boolean>('DEMO_FOCUS_SEED', { factory: () => false });
const warsawDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const localDate = (epoch: number): string => warsawDateFormatter.format(epoch);

function dayStart(day: string): number {
  const approximate = Date.parse(`${day}T00:00:00Z`);
  let low = approximate - 12 * 60 * 60 * 1000;
  let high = approximate + 36 * 60 * 60 * 1000;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (localDate(middle) < day) low = middle;
    else high = middle;
  }
  return high;
}

function nextDay(day: string): string {
  const value = new Date(`${day}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

@Injectable()
export class DemoFocusStore {
  readonly sessions: DemoFocusRecord[] = [];
  currentSessionId: string | null = null;
  private sequence = 1;
  private readonly boards = inject(DemoBoardStore);
  private readonly habitica = inject(DemoHabiticaStore);
  private readonly seedExamples = inject(DEMO_FOCUS_SEED);

  constructor() {
    if (!this.seedExamples) return;
    const today = localDate(this.now());
    this.seed('own', 'b34c8682-62cb-45a2-9385-2e57c1370001', 'Przygotować plan tygodnia', today, 22);
    this.seed('todo', '5d5f00aa-63dd-4a1a-8dbe-000000000001', 'Przygotować prezentację projektu', calendarDay(today, -1), 25);
    this.seed('daily', '5d5f00aa-63dd-4a1a-8dbe-000000000003', 'Zaplanować dzień', calendarDay(today, -2), 18);
  }

  private seed(taskType: FocusTaskType, taskId: string, taskName: string, date: string, minutes: number) {
    const plannedStart = Date.parse(`${date}T10:00:00Z`);
    const end = new Date(Math.min(plannedStart + minutes * 60_000, this.now()));
    const start = new Date(end.getTime() - minutes * 60_000);
    const session: FocusSession = {
      id: this.id(), taskId, taskType, taskName, phase: 'work', state: 'finished',
      plannedSeconds: minutes * 60, elapsedMs: minutes * 60_000, runningSince: null,
      startedAt: start.toISOString(), endedAt: end.toISOString(), version: 2,
    };
    this.sessions.push({
      session, segments: [{ start: session.startedAt, end: session.endedAt! }],
      operationIds: [`seed:${session.id}`], startOperationId: `seed:${session.id}`,
    });
  }

  private now(): number {
    return Date.now();
  }

  private id(): string {
    return `demo-focus-${this.sequence++}`;
  }

  private record(id: string): DemoFocusRecord | undefined {
    return this.sessions.find((item) => item.session.id === id);
  }

  private current(): DemoFocusRecord | null {
    return this.currentSessionId ? (this.record(this.currentSessionId) ?? null) : null;
  }

  private result(record: DemoFocusRecord | null) {
    return { serverNow: new Date(this.now()).toISOString(), session: record?.session ?? null };
  }

  getState() {
    this.reconcileExpiry();
    return this.result(this.current());
  }

  private reconcileExpiry() {
    const current = this.current();
    if (current?.session.state === 'running') {
      const end =
        Date.parse(current.session.runningSince!) +
        (current.session.plannedSeconds * 1000 - current.session.elapsedMs);
      if (this.now() >= end) this.finishAtPlan(current, end);
    }
  }

  private task(taskId: string, taskType: FocusTaskType) {
    if (taskType === 'own') {
      const card = this.boards.board.cards.find((item) => item.id === taskId);
      if (!card || card.columnId === this.boards.board.completedColumnId)
        throw new DemoFocusError(404, 'Zadanie jest niedostępne.');
      return { id: card.id, name: card.title };
    }
    const task = this.habitica.getTask(taskId);
    if (
      !task ||
      task.completed ||
      (taskType === 'todo' && task.type !== 'todo') ||
      (taskType === 'daily' &&
        (task.type !== 'daily' || task.isDue !== true || task.unsupportedGroupTask))
    )
      throw new DemoFocusError(404, 'Zadanie jest niedostępne.');
    return { id: task.id, name: task.text };
  }

  start(input: {
    taskId: string;
    taskType: FocusTaskType;
    phase: 'work' | 'break';
    operationId: string;
    previousSessionId?: string;
  }) {
    if (!input.operationId) throw new DemoFocusError(400, 'Brakuje identyfikatora operacji.');
    const repeated = this.sessions.find((item) => item.startOperationId === input.operationId);
    if (repeated) return this.getState();
    this.reconcileExpiry();
    const current = this.current();
    if (current?.session.state === 'running' || current?.session.state === 'paused')
      throw new DemoFocusError(409, 'Inna faza jest już aktywna.');
    const previous =
      input.phase === 'break' && input.previousSessionId
        ? this.record(input.previousSessionId)
        : undefined;
    const task =
      input.phase === 'work' ? this.task(input.taskId, input.taskType) : previous?.session;
    let plannedMinutes = this.habitica.preferences.pomodoro.workMinutes;
    if (input.phase === 'break') {
      if (
        !previous ||
        previous.session.phase !== 'work' ||
        previous.session.state !== 'finished' ||
        previous.session.taskId !== input.taskId ||
        previous.session.taskType !== input.taskType
      )
        throw new DemoFocusError(409, 'Przerwa wymaga zakończonej pracy nad tym zadaniem.');
      plannedMinutes = this.habitica.preferences.pomodoro.breakMinutes;
    }
    const now = this.now();
    const session: FocusSession = {
      id: this.id(),
      taskId: input.taskId,
      taskType: input.taskType,
      taskName:
        input.phase === 'break' ? previous!.session.taskName : (task as { name: string }).name,
      phase: input.phase,
      state: 'running',
      plannedSeconds: plannedMinutes * 60,
      elapsedMs: 0,
      runningSince: new Date(now).toISOString(),
      startedAt: new Date(now).toISOString(),
      endedAt: null,
      version: 1,
    };
    const record: DemoFocusRecord = {
      session,
      segments: [{ start: session.runningSince!, end: '' }],
      operationIds: [input.operationId],
      startOperationId: input.operationId,
    };
    this.sessions.push(record);
    this.currentSessionId = session.id;
    return this.result(record);
  }

  action(
    id: string,
    input: {
      action: 'pause' | 'resume' | 'finish' | 'cancel';
      version: number;
      operationId: string;
    },
  ) {
    const record = this.record(id);
    if (!record) throw new DemoFocusError(404, 'Nie znaleziono sesji.');
    if (record.operationIds.includes(input.operationId)) return this.getState();
    const session = record.session;
    if (input.version !== session.version)
      throw new DemoFocusError(409, 'Sesja zmieniła się. Odtworzono jej aktualny stan.');
    if (this.currentSessionId !== id || (session.state !== 'running' && session.state !== 'paused'))
      throw new DemoFocusError(409, 'Sesja nie jest aktywna.');
    if (!input.operationId) throw new DemoFocusError(400, 'Brakuje identyfikatora operacji.');
    const now = this.now();
    if (session.state === 'running') {
      const end =
        Date.parse(session.runningSince!) + (session.plannedSeconds * 1000 - session.elapsedMs);
      if (now >= end) {
        this.finishAtPlan(record, end);
        record.operationIds.push(input.operationId);
        return this.getState();
      }
    }
    if (input.action === 'pause' && session.state === 'running') {
      this.closeSegment(record, now);
      session.elapsedMs += Math.max(0, now - Date.parse(session.runningSince!));
      session.runningSince = null;
      session.state = 'paused';
    } else if (input.action === 'resume' && session.state === 'paused') {
      session.state = 'running';
      session.runningSince = new Date(now).toISOString();
      record.segments.push({ start: session.runningSince, end: '' });
    } else if (input.action === 'cancel') {
      if (session.state === 'running') {
        this.closeSegment(record, now);
        session.elapsedMs += Math.max(0, now - Date.parse(session.runningSince!));
      }
      session.runningSince = null;
      session.state = 'cancelled';
      session.endedAt = new Date(now).toISOString();
    } else if (input.action === 'finish') {
      if (session.state === 'running') {
        const segmentStart = Date.parse(session.runningSince!);
        const actualEnd = Math.min(
          now,
          segmentStart + session.plannedSeconds * 1000 - session.elapsedMs,
        );
        this.closeSegment(record, actualEnd);
        session.elapsedMs += Math.max(0, actualEnd - segmentStart);
      }
      session.elapsedMs = Math.min(session.elapsedMs, session.plannedSeconds * 1000);
      session.runningSince = null;
      session.state = 'finished';
      session.endedAt = new Date(now).toISOString();
    } else {
      throw new DemoFocusError(409, 'Ta akcja nie pasuje do bieżącego stanu sesji.');
    }
    session.version++;
    record.operationIds.push(input.operationId);
    return this.result(record);
  }

  private closeSegment(record: DemoFocusRecord, end: number) {
    const segment = record.segments.at(-1);
    if (segment && !segment.end) segment.end = new Date(end).toISOString();
  }

  private finishAtPlan(record: DemoFocusRecord, end: number) {
    const session = record.session;
    this.closeSegment(record, end);
    session.elapsedMs = session.plannedSeconds * 1000;
    session.runningSince = null;
    session.state = 'finished';
    session.endedAt = new Date(end).toISOString();
    session.version++;
    const operationId = `expiry:${session.id}`;
    if (!record.operationIds.includes(operationId)) record.operationIds.push(operationId);
  }

  summary(date: string): FocusSummary {
    this.reconcileExpiry();
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
    const valid =
      Number.isFinite(parsed) &&
      new Date(parsed).toISOString().slice(0, 10) === date &&
      localDate(dayStart(date)) === date;
    if (!valid) throw new DemoFocusError(400, 'Nieprawidłowa data podsumowania.');
    const start = dayStart(date);
    const end = dayStart(nextDay(date));
    const sessions = this.sessions.flatMap((record) => {
      const session = record.session;
      if (session.phase !== 'work' || session.state !== 'finished') return [];
      const seconds = record.segments.reduce((total, segment) => {
        const from = Math.max(start, Date.parse(segment.start));
        const until = Math.min(end, Date.parse(segment.end));
        return total + Math.max(0, until - from) / 1000;
      }, 0);
      return seconds > 0
        ? [{ ...structuredClone(session), seconds, totalSeconds: session.elapsedMs / 1000 }]
        : [];
    });
    const seconds = sessions.reduce((total, session) => total + session.seconds, 0);
    return { date, timezone, seconds, minutes: Math.floor(seconds / 60), sessions };
  }

  week(date: string): FocusWeekSummary {
    const requested = validFocusDate(date) ? date : '';
    if (!requested || requested > localDate(this.now()))
      throw new DemoFocusError(400, 'Nieprawidłowa data raportu.');
    const start = focusWeekStart(requested);
    const end = calendarDay(start, 7);
    const days = Array.from({ length: 7 }, (_, index) => ({ date: calendarDay(start, index), seconds: 0 }));
    const taskTotals = new Map<string, { taskId: string; taskType: FocusTaskType; taskName: string; seconds: number }>();
    for (const day of days) {
      const daily = this.summary(day.date);
      day.seconds = daily.seconds;
      for (const session of daily.sessions) {
        const key = `${session.taskType}:${session.taskId}`;
        const item = taskTotals.get(key) ?? { taskId: session.taskId, taskType: session.taskType, taskName: session.taskName, seconds: 0 };
        item.seconds += session.seconds;
        taskTotals.set(key, item);
      }
    }
    const latestRecords = this.sessions
      .map(({ session }) => session)
      .filter((session) => session.phase === 'work' && session.state === 'finished')
      .sort((a, b) => a.endedAt!.localeCompare(b.endedAt!) || a.id.localeCompare(b.id));
    const latestByTask = new Map<string, FocusSession>();
    for (const session of latestRecords)
      latestByTask.set(`${session.taskType}:${session.taskId}`, session);
    for (const task of taskTotals.values())
      task.taskName = latestByTask.get(`${task.taskType}:${task.taskId}`)!.taskName;
    const seconds = days.reduce((total, day) => total + day.seconds, 0);
    const startAt = dayStart(start);
    const endAt = dayStart(end);
    return {
      weekStart: start, weekEnd: end, timezone, start: new Date(startAt).toISOString(),
      end: new Date(endAt).toISOString(), seconds, days,
      tasks: [...taskTotals.values()].sort((a, b) => b.seconds - a.seconds || a.taskName.localeCompare(b.taskName)),
    };
  }

  taskStatistics(taskId: string, taskType: FocusTaskType, date: string, cursor: string | null): FocusTaskStatistics {
    const week = this.week(date);
    const matches = this.sessions
      .filter(({ session }) => session.taskId === taskId && session.taskType === taskType && session.phase === 'work' && session.state === 'finished')
      .flatMap((record) => {
        const session = record.session;
        const seconds = record.segments.reduce((sum, segment) => {
          const from = Math.max(Date.parse(week.start), Date.parse(segment.start));
          const until = Math.min(Date.parse(week.end), Date.parse(segment.end));
          return sum + Math.max(0, until - from) / 1000;
        }, 0);
        return [{ ...structuredClone(session), seconds, totalSeconds: session.elapsedMs / 1000 }];
      })
      .sort((a, b) => b.endedAt!.localeCompare(a.endedAt!) || b.id.localeCompare(a.id));
    const index = cursor ? matches.findIndex((session) => session.id === cursor) + 1 : 0;
    const page = matches.slice(Math.max(0, index), Math.max(0, index) + 20);
    const task = matches[0];
    const seconds = matches.reduce((sum, session) => sum + session.seconds, 0);
    const totalSeconds = matches.reduce((sum, session) => sum + session.totalSeconds, 0);
    return {
      taskId, taskType, taskName: task?.taskName ?? null, weekStart: week.weekStart, weekEnd: week.weekEnd,
      timezone, seconds, totalSeconds, sessions: page,
      nextCursor: index + page.length < matches.length ? page.at(-1)!.id : null,
    };
  }
}
