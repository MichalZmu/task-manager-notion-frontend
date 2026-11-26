import { TestBed } from '@angular/core/testing';
import { DemoBoardStore } from './demo-board.store';
import { DemoFocusRecord, DemoFocusStore, DEMO_FOCUS_SEED } from './demo-focus.store';
import { DemoHabiticaStore } from './demo-habitica.store';

describe('DemoFocusStore reports', () => {
  const today = '2026-11-25';
  let store: DemoFocusStore;

  beforeEach(() => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(`${today}T12:00:00Z`));
    TestBed.configureTestingModule({
      providers: [DemoBoardStore, DemoHabiticaStore, DemoFocusStore, { provide: DEMO_FOCUS_SEED, useValue: true }],
    });
    store = TestBed.inject(DemoFocusStore);
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    TestBed.resetTestingModule();
  });

  it('seeds finished relative-week records without creating an active session', () => {
    expect(store.currentSessionId).toBeNull();
    expect(store.sessions.length).toBe(3);
    expect(store.sessions.every((record) => record.session.state === 'finished')).toBeTrue();
    const week = store.week(today);
    expect(week.weekStart).toBe('2026-11-23');
    expect(week.days.length).toBe(7);
    expect(week.seconds).toBe(65 * 60);
    expect(week.tasks.map((task) => task.taskName)).toContain('Przygotować prezentację projektu');
  });

  it('reports selected task sessions, stable cursor pages and full totals', () => {
    const task = store.sessions[0].session;
    const first = store.taskStatistics(task.taskId, task.taskType, today, null);
    expect(first.taskName).toBe(task.taskName);
    expect(first.sessions.length).toBe(1);
    expect(first.nextCursor).toBeNull();
    expect(first.seconds).toBe(task.plannedSeconds);
    expect(store.taskStatistics('missing', 'own', today, null).taskName).toBeNull();
    expect(store.taskStatistics(task.taskId, task.taskType, today, 'missing').sessions[0].id).toBe(task.id);
  });

  it('keeps all-time task history and latest task snapshots across week boundaries', () => {
    const task = store.sessions[0].session;
    const add = (id: string, date: string, name: string, seconds: number) => {
      const start = `${date}T${date === today ? '11' : '10'}:00:00.000Z`;
      const end = new Date(Date.parse(start) + seconds * 1000).toISOString();
      store.sessions.push({
        session: {
          ...task, id, taskName: name, startedAt: start, endedAt: end,
          plannedSeconds: seconds, elapsedMs: seconds * 1000,
        },
        segments: [{ start, end }], operationIds: [id], startOperationId: id,
      });
    };
    add('older-week-session', '2026-11-18', 'Stara nazwa zadania', 120);
    add('latest-snapshot-session', '2026-11-25', 'Najnowsza nazwa zadania', 180);
    const report = store.week('2026-11-16');
    expect(report.tasks[0].taskName).toBe('Najnowsza nazwa zadania');
    const details = store.taskStatistics(task.taskId, task.taskType, '2026-11-16', null);
    expect(details.taskName).toBe('Najnowsza nazwa zadania');
    expect(details.totalSeconds).toBe(task.plannedSeconds + 300);
    expect(details.sessions.find((session) => session.id === 'latest-snapshot-session')?.seconds).toBe(0);
    expect(details.sessions[0].taskName).toBe('Najnowsza nazwa zadania');
  });

  it('handles same-time ordering and excludes breaks, incomplete and other task records', () => {
    const base = store.sessions[0];
    const session = base.session;
    const end = session.endedAt!;
    const start = session.startedAt;
    const add = (id: string, taskType: 'own' | 'todo', phase: 'work' | 'break', state: 'finished' | 'cancelled', endedAt: string | null = end) => {
      store.sessions.push({
        session: { ...session, id, taskType, phase, state, endedAt, startedAt: start, taskName: id },
        segments: [{ start, end: endedAt ?? end }], operationIds: [id], startOperationId: id,
      });
    };
    add('same-time-task', 'own', 'work', 'finished');
    add('other-source', 'todo', 'work', 'finished');
    add('break-only', 'own', 'break', 'finished');
    add('cancelled-work', 'own', 'work', 'cancelled');
    const tiedId = 'another-task';
    store.sessions.push({
      session: { ...session, id: 'tied-duration-task', taskId: tiedId, taskName: 'Tied task', startedAt: start, endedAt: end },
      segments: [{ start, end }], operationIds: ['tied-duration-task'], startOperationId: 'tied-duration-task',
    });
    const report = store.week(today);
    expect(report.tasks.length).toBe(5);
    const details = store.taskStatistics(session.taskId, 'own', today, null);
    expect(details.sessions.map((item) => item.id)).toContain('same-time-task');
    expect(details.sessions.some((item) => item.id === 'break-only' || item.id === 'cancelled-work')).toBeFalse();
  });

  it('paginates more than twenty sessions while returning complete aggregate totals', () => {
    const task = store.sessions[0].session;
    const original = store.sessions[0];
    const baseline = Date.parse(`${today}T10:00:00Z`);
    for (let index = 0; index < 21; index++) {
      const start = new Date(baseline + index * 60_000).toISOString();
      const end = new Date(baseline + index * 60_000 + 30_000).toISOString();
      const session = {
        ...original.session, id: `page-${index}`, startedAt: start, endedAt: end,
        plannedSeconds: 30, elapsedMs: 30_000,
      };
      store.sessions.push({
        session,
        segments: [{ start, end }], operationIds: [`page-${index}`], startOperationId: `page-${index}`,
      } satisfies DemoFocusRecord);
    }
    const first = store.taskStatistics(task.taskId, task.taskType, today, null);
    const second = store.taskStatistics(task.taskId, task.taskType, today, first.nextCursor);
    expect(first.sessions.length).toBe(20);
    expect(first.nextCursor).toBeTruthy();
    expect(second.sessions.length).toBe(2);
    expect(second.nextCursor).toBeNull();
    expect(first.seconds).toBe(second.seconds);
    expect(first.totalSeconds).toBe(second.totalSeconds);
  });

  it('rejects malformed and future week dates', () => {
    expect(() => store.week('not-a-day')).toThrowError();
    expect(() => store.week('2026-11-26')).toThrowError();
  });
});
