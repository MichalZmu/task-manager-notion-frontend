import { TestBed } from '@angular/core/testing';
import { DemoBoardStore } from './demo-board.store';
import { DemoFocusError, DemoFocusStore } from './demo-focus.store';
import { DemoHabiticaStore } from './demo-habitica.store';

describe('DemoFocusStore', () => {
  let store: DemoFocusStore;
  let boards: DemoBoardStore;
  let habitica: DemoHabiticaStore;
  const ownId = 'b34c8682-62cb-45a2-9385-2e57c1370001';
  const todoId = '5d5f00aa-63dd-4a1a-8dbe-000000000001';
  const dailyId = '5d5f00aa-63dd-4a1a-8dbe-000000000003';
  let now: number;

  const start = (
    taskId = ownId,
    taskType: 'own' | 'todo' | 'daily' = 'own',
    phase: 'work' | 'break' = 'work',
    operationId = 'start-1',
    previousSessionId?: string,
  ) =>
    store.start({
      taskId,
      taskType,
      phase,
      operationId,
      ...(previousSessionId ? { previousSessionId } : {}),
    });
  const action = (
    id: string,
    actionName: 'pause' | 'resume' | 'finish' | 'cancel',
    operationId: string,
    version?: number,
  ) =>
    store.action(id, {
      action: actionName,
      operationId,
      version: version ?? store.sessions.find((item) => item.session.id === id)!.session.version,
    });
  const expectStatus = (status: number, callback: () => unknown) => {
    try {
      callback();
      fail('expected DemoFocusError');
    } catch (error) {
      expect(error instanceof DemoFocusError).toBeTrue();
      expect((error as DemoFocusError).status).toBe(status);
    }
  };

  beforeEach(() => {
    now = Date.parse('2026-11-25T10:00:00.000Z');
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(now));
    TestBed.configureTestingModule({
      providers: [DemoBoardStore, DemoHabiticaStore, DemoFocusStore],
    });
    store = TestBed.inject(DemoFocusStore);
    boards = TestBed.inject(DemoBoardStore);
    habitica = TestBed.inject(DemoHabiticaStore);
    habitica.updatePreferences({ pomodoro: { workMinutes: 1, breakMinutes: 2 } });
  });

  afterEach(() => jasmine.clock().uninstall());

  it('starts one available work phase from each source and rejects unavailable or conflicting starts', () => {
    expect(store.currentSessionId).toBeNull();
    expect(store.getState().session).toBeNull();
    store.currentSessionId = 'stale-current-id';
    expect(store.getState().session).toBeNull();
    store.currentSessionId = null;
    const own = start();
    expect(own.session?.taskName).toBe('Przygotować plan tygodnia');
    expect(own.session?.plannedSeconds).toBe(60);
    expectStatus(409, () => start(todoId, 'todo', 'work', 'conflict'));
    expectStatus(400, () => start(ownId, 'own', 'work', ''));
    action(own.session!.id, 'cancel', 'cancel-1');
    expectStatus(404, () => start('missing', 'own', 'work', 'missing'));
    const completed = boards.board.cards.find((card) => card.id === ownId)!;
    completed.columnId = boards.board.completedColumnId!;
    expectStatus(404, () => start(ownId, 'own', 'work', 'done'));
    completed.columnId = boards.board.columns[0].id;
    expect(start(todoId, 'todo', 'work', 'todo').session?.taskType).toBe('todo');
    action(store.currentSessionId!, 'cancel', 'cancel-2');
    expectStatus(404, () => start('wrong-type', 'daily', 'work', 'wrong'));
    expect(start(dailyId, 'daily', 'work', 'daily').session?.taskType).toBe('daily');
    const daily = habitica.getTask(dailyId)!;
    daily.completed = true;
    action(store.currentSessionId!, 'cancel', 'cancel-3');
    expectStatus(404, () => start(dailyId, 'daily', 'work', 'daily-done'));
    daily.completed = false;
    daily.isDue = false;
    expectStatus(404, () => start(dailyId, 'daily', 'work', 'not-due'));
    daily.isDue = true;
    daily.unsupportedGroupTask = true;
    expectStatus(404, () => start(dailyId, 'daily', 'work', 'unsupported'));
  });

  it('pauses without counting idle time, resumes in a new segment and finishes early', () => {
    const session = start().session!;
    now += 10_125;
    jasmine.clock().mockDate(new Date(now));
    const paused = action(session.id, 'pause', 'pause-1').session!;
    expect(paused.elapsedMs).toBe(10_125);
    expect(store.sessions[0].segments).toEqual([
      { start: new Date(now - 10_125).toISOString(), end: new Date(now).toISOString() },
    ]);
    now += 60_000;
    jasmine.clock().mockDate(new Date(now));
    const resumed = action(session.id, 'resume', 'resume-1').session!;
    expect(resumed.runningSince).toBe(new Date(now).toISOString());
    now += 5_500;
    jasmine.clock().mockDate(new Date(now));
    const finished = action(session.id, 'finish', 'finish-1').session!;
    expect(finished.state).toBe('finished');
    expect(finished.elapsedMs).toBe(15_625);
    expect(finished.version).toBe(4);
    expect(store.sessions[0].segments.length).toBe(2);
    expect(store.summary('2026-11-25').seconds).toBe(15.625);
    expect(store.summary('2026-11-25').minutes).toBe(0);
  });

  it('supports idempotent starts and actions and returns conflicts for stale versions', () => {
    const first = start();
    const duplicate = start(ownId, 'own', 'work', 'start-1');
    expect(duplicate.session?.id).toBe(first.session?.id);
    const paused = action(first.session!.id, 'pause', 'same-action');
    expect(action(first.session!.id, 'pause', 'same-action', -99).session).toEqual(paused.session);
    expectStatus(409, () => action(first.session!.id, 'resume', 'stale', 1));
    expect(store.getState().session?.state).toBe('paused');
  });

  it('rejects actions with the wrong state and cancels without adding focus time', () => {
    const session = start().session!;
    expectStatus(409, () => action(session.id, 'resume', 'wrong-state'));
    expectStatus(400, () =>
      store.action(session.id, { action: 'pause', operationId: '', version: 1 }),
    );
    now += 30_000;
    jasmine.clock().mockDate(new Date(now));
    const cancelled = action(session.id, 'cancel', 'cancel');
    expect(cancelled.session?.state).toBe('cancelled');
    expect(cancelled.session?.elapsedMs).toBe(30_000);
    expect(store.summary('2026-11-25').seconds).toBe(0);
    expectStatus(409, () => action(session.id, 'finish', 'after-cancel'));
    expectStatus(404, () =>
      store.action('absent', { action: 'finish', operationId: 'unknown', version: 1 }),
    );
  });

  it('ends at the nominal boundary after expiry and allows a matching break only after saved work', () => {
    const work = start(todoId, 'todo').session!;
    const duplicated = start(todoId, 'todo', 'work', 'start-1');
    expect(duplicated.session?.id).toBe(work.id);
    expectStatus(409, () => start(todoId, 'todo', 'break', 'bad-break'));
    now += 60_125;
    jasmine.clock().mockDate(new Date(now));
    expect(store.getState().session?.state).toBe('finished');
    expect(store.getState().session?.elapsedMs).toBe(60_000);
    expect(store.sessions[0].segments[0].end).toBe(new Date(now - 125).toISOString());
    expectStatus(409, () => start(todoId, 'todo', 'break', 'bad-previous', 'wrong'));
    habitica.getTask(todoId)!.completed = true;
    const broken = start(todoId, 'todo', 'break', 'break-1', work.id).session!;
    expect(broken.plannedSeconds).toBe(120);
    expect(broken.phase).toBe('break');
    expectStatus(409, () => start(ownId, 'own', 'work', 'still-active'));
    now += 120_000;
    jasmine.clock().mockDate(new Date(now));
    expect(store.getState().session?.state).toBe('finished');
    expect(store.summary('2026-11-25').sessions.length).toBe(1);
  });

  it('caps manual finish at the planned duration and can finish a paused session', () => {
    const session = start().session!;
    now += 20_000;
    jasmine.clock().mockDate(new Date(now));
    action(session.id, 'pause', 'pause');
    now += 100_000;
    jasmine.clock().mockDate(new Date(now));
    expect(action(session.id, 'finish', 'finish').session?.elapsedMs).toBe(20_000);
    const next = start(ownId, 'own', 'work', 'second').session!;
    now += 70_000;
    jasmine.clock().mockDate(new Date(now));
    expect(action(next.id, 'finish', 'finish-late').session?.elapsedMs).toBe(60_000);
    expect(store.sessions[1].segments[0].end).toBe(new Date(now - 10_000).toISOString());
  });

  it('reconciles expiry before start and before every action, preserving nominal end time', () => {
    const first = start().session!;
    now += 60_001;
    jasmine.clock().mockDate(new Date(now));
    const next = start(ownId, 'own', 'work', 'after-expiry').session!;
    expect(store.sessions[0].session.state).toBe('finished');
    expect(store.sessions[0].session.endedAt).toBe(new Date(now - 1).toISOString());
    expect(next.id).not.toBe(first.id);
    for (const [index, actionName] of (['pause', 'cancel', 'finish'] as const).entries()) {
      const active = index === 0 ? next : start(ownId, 'own', 'work', `fresh-${index}`).session!;
      now += 60_001;
      jasmine.clock().mockDate(new Date(now));
      const state = action(active.id, actionName, `late-${index}`).session!;
      expect(state.state).toBe('finished');
      expect(state.elapsedMs).toBe(60_000);
      expect(state.endedAt).toBe(new Date(Date.parse(active.startedAt) + 60_000).toISOString());
      if (index === 0) {
        expectStatus(409, () =>
          store.action(active.id, {
            action: 'pause',
            operationId: 'stale-finished',
            version: state.version - 1,
          }),
        );
        expectStatus(409, () =>
          store.action(active.id, {
            action: 'pause',
            operationId: 'new-action-on-finished',
            version: state.version,
          }),
        );
      }
    }
  });

  it('returns the latest current state for repeated operations after a later session starts', () => {
    const first = start();
    action(first.session!.id, 'finish', 'finish-first');
    const second = start(ownId, 'own', 'work', 'start-second');
    expect(start(ownId, 'own', 'work', 'start-1').session?.id).toBe(second.session?.id);
    expect(action(first.session!.id, 'finish', 'finish-first').session?.id).toBe(
      second.session?.id,
    );
    now += 60_001;
    jasmine.clock().mockDate(new Date(now));
    expect(action(first.session!.id, 'finish', 'finish-first').session?.state).toBe('finished');
  });

  it('excludes a finished zero duration session from the daily report', () => {
    const session = start().session!;
    action(session.id, 'finish', 'instant-finish');
    expect(store.summary('2026-11-25').sessions).toEqual([]);
    expect(store.summary('2026-11-25').seconds).toBe(0);
  });

  it('reconciles an expired running phase before building the daily report', () => {
    const session = start().session!;
    now += 60_001;
    jasmine.clock().mockDate(new Date(now));
    const summary = store.summary('2026-11-25');
    expect(summary.seconds).toBe(60);
    expect(summary.sessions[0].id).toBe(session.id);
    expect(store.sessions[0].session.state).toBe('finished');
  });

  it('splits finished work across Warsaw midnight and DST while excluding breaks and unfinished sessions', () => {
    habitica.updatePreferences({ pomodoro: { workMinutes: 120 } });
    now = Date.parse('2026-03-28T22:30:00.000Z');
    jasmine.clock().mockDate(new Date(now));
    const session = start(ownId, 'own', 'work', 'dst').session!;
    now += 2 * 60 * 60 * 1000;
    jasmine.clock().mockDate(new Date(now));
    action(session.id, 'finish', 'dst-finish');
    expect(store.summary('2026-03-28').seconds).toBe(1_800);
    expect(store.summary('2026-03-28').minutes).toBe(30);
    expect(store.summary('2026-03-29').seconds).toBe(5_400);
    expect(store.summary('2026-03-29').sessions[0].seconds).toBe(5_400);
    expect(store.summary('2026-03-29').sessions[0].totalSeconds).toBe(7_200);
    expectStatus(400, () => store.summary('2026-02-30'));
    expectStatus(400, () => store.summary('2026-99-01'));
    expectStatus(400, () => store.summary('not-a-date'));
  });
});
