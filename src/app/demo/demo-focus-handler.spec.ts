import { HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { DemoBoardStore } from './demo-board.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { DemoFocusStore, DEMO_FOCUS_SEED } from './demo-focus.store';
import { DemoHabiticaStore } from './demo-habitica.store';

describe('DemoFocusHandler reports', () => {
  let handler: DemoFocusHandler;
  const request = (method: 'GET', path: string) => new HttpRequest(method, `http://demo${path}`);
  const send = (method: 'GET', path: string) => {
    const parsed = new URL(`http://demo${path}`);
    return handler.handle(request(method, path), parsed.pathname, parsed.searchParams) as any;
  };

  beforeEach(() => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-11-25T12:00:00Z'));
    TestBed.configureTestingModule({
      providers: [DemoBoardStore, DemoHabiticaStore, DemoFocusStore, DemoFocusHandler, { provide: DEMO_FOCUS_SEED, useValue: true }],
    });
    handler = TestBed.inject(DemoFocusHandler);
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    TestBed.resetTestingModule();
  });

  it('serves weekly and task reports from finished records and rejects malformed report requests', () => {
    const week = send('GET', '/api/focus/week?date=2026-11-25');
    expect(week.seconds).toBe(65 * 60);
    const task = send('GET', '/api/focus/task?taskId=b34c8682-62cb-45a2-9385-2e57c1370001&taskType=own&date=2026-11-25');
    expect(task.sessions.length).toBe(1);
    expect(task.taskName).toBe('Przygotować plan tygodnia');
    expect(() => send('GET', '/api/focus/task?date=2026-11-25')).toThrow();
    expect(() => send('GET', '/api/focus/task?taskId=x&taskType=unknown&date=2026-11-25')).toThrow();
    expect(() => send('GET', '/api/focus/unknown')).toThrow();
    expect(() => send('GET', '/api/focus/week')).toThrow();
    expect(() => send('GET', '/api/focus/task?taskId=x&taskType=own')).toThrow();
  });
});
