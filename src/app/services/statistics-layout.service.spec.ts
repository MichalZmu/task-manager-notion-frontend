import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';
import { StatisticsLayoutService } from './statistics-layout.service';
import {
  defaultStatisticsLayout,
  normalizeStatisticsLayout,
  STATISTICS_TILES,
  StatisticsLayout,
} from '../models/statistics-layout.model';

describe('Statistics layout account preferences', () => {
  let state: StatisticsLayoutService;
  let http: HttpTestingController;
  let auth: BehaviorSubject<unknown>;
  let token: string | null;
  const layoutUrl = (request: { url: string }) =>
    request.url.endsWith('/api/user/statistics-layout');
  beforeEach(() => {
    token = 'account-a';
    auth = new BehaviorSubject<unknown>(null);
    TestBed.configureTestingModule({
      providers: [
        StatisticsLayoutService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            authChanges$: auth,
            getToken: () => token,
            logout: () => {
              token = null;
              auth.next(null);
            },
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    state = TestBed.inject(StatisticsLayoutService);
  });
  afterEach(() => http.verify());
  function loaded() {
    http.expectOne(layoutUrl).flush({ layout: defaultStatisticsLayout() });
  }
  it('rejects malformed reads and writes and handles expired sessions', () => {
    http.expectOne(layoutUrl).flush({ layout: null });
    expect(state.loaded()).toBeFalse();
    state.reset();
    state.setVisible('todo-summary', true);
    state.reorder(0, 1);
    state.load();
    loaded();
    state.edit();
    state.setVisible('todo-summary', true);
    for (const [from, to] of [
      [0, 0],
      [-1, 0],
      [99, 0],
      [0, -1],
      [0, 99],
    ])
      state.reorder(from, to);
    state.save();
    state.cancel();
    state.reset();
    state.setVisible('todo-summary', false);
    state.reorder(0, 1);
    http.expectOne(layoutUrl).flush({ layout: null });
    expect(state.saveError()).toContain('Szkic');
    state.save();
    http.expectOne(layoutUrl).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(token).toBeNull();
    token = 'new';
    auth.next({});
    http.expectOne(layoutUrl).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(token).toBeNull();
  });

  it('ignores stale reads and writes when a token changes before its storage event', () => {
    const old = http.expectOne(layoutUrl);
    token = 'unannounced';
    old.flush({ layout: defaultStatisticsLayout() });
    expect(state.loaded()).toBeFalse();
    state.load();
    const oldError = http.expectOne(layoutUrl);
    token = 'other';
    oldError.flush({}, { status: 500, statusText: 'Late' });
    expect(state.error()).toBe('');
    state.load();
    loaded();
    state.edit();
    state.save();
    const write = http.expectOne(layoutUrl);
    token = 'another';
    write.flush({ layout: defaultStatisticsLayout() });
    expect(state.draft()).not.toBeNull();
    state.load();
    loaded();
    state.edit();
    state.save();
    const failure = http.expectOne(layoutUrl);
    token = 'last';
    failure.flush({}, { status: 500, statusText: 'Late' });
    expect(state.saveError()).toBe('');
  });

  it('derives hidden tiles from the draft and reloads only when storage changes the account', () => {
    loaded();
    state.edit();
    state.setVisible('daily-summary', false);
    expect(state.hidden().some((tile) => tile.id === 'daily-summary')).toBeTrue();
    expect(state.hidden().some((tile) => tile.id === 'todo-summary')).toBeFalse();
    window.dispatchEvent(new Event('storage'));
    http.expectNone(layoutUrl);
    token = 'storage-account';
    window.dispatchEvent(new Event('storage'));
    loaded();
    expect(state.draft()).toBeNull();
    token = null;
    window.dispatchEvent(new Event('storage'));
    expect(state.hasSession()).toBeFalse();
  });

  it('normalizes missing tiles as hidden and drops tiles of the removed Notion module', () => {
    loaded();
    const result = normalizeStatisticsLayout({
      version: 1,
      tiles: [
        { id: 'notion-summary', visible: true },
        { id: 'focus-report', visible: true },
        { id: 'notion-status', visible: true },
        { id: 'notion-priority', visible: false },
      ],
    } as unknown as StatisticsLayout);
    expect(result.tiles[0]).toEqual({ id: 'focus-report', visible: true });
    expect(result.tiles.length).toBe(STATISTICS_TILES.length);
    expect(result.tiles.some((tile) => tile.id.startsWith('notion-'))).toBeFalse();
    expect(result.tiles.slice(1).every((tile) => !tile.visible)).toBeTrue();
    expect(() => normalizeStatisticsLayout(null as unknown as StatisticsLayout)).toThrow();
    expect(() =>
      normalizeStatisticsLayout({ version: 1, tiles: {} } as unknown as StatisticsLayout),
    ).toThrow();
    expect(() =>
      normalizeStatisticsLayout({
        version: 1,
        tiles: [
          { id: 'focus-report', visible: true },
          { id: 'focus-report', visible: false },
        ],
      }),
    ).toThrow();
  });
  it('keeps hidden tiles in place while reordering the visible ones', () => {
    loaded();
    state.edit();
    state.setVisible('todo-summary', false);
    state.reorder(1, 0);
    const tiles = state.draft()!.tiles;
    expect(tiles[1]).toEqual({ id: 'todo-summary', visible: false });
    expect(tiles.slice(0, 3).map((tile) => tile.id)).toEqual([
      'activity-count',
      'todo-summary',
      'daily-summary',
    ]);
    state.cancel();
  });
  it('does not write cancel or reset; buttons and drag share the same visible ordering', () => {
    loaded();
    state.edit();
    state.move('todo-summary', -1);
    const moved = state.visible().map((tile) => tile.id);
    state.cancel();
    expect(state.visible()[0].id).toBe('daily-summary');
    state.edit();
    state.reorder(1, 0);
    expect(state.visible().map((tile) => tile.id)).toEqual(moved);
    state.reset();
    expect(state.draft()).toEqual(defaultStatisticsLayout());
    state.cancel();
    http.expectNone((request) => request.method === 'PUT');
  });
  it('can save an empty screen, waits for confirmation, retains draft on failure, and blocks concurrent writes', () => {
    loaded();
    state.edit();
    for (const tile of state.catalog) state.setVisible(tile.id, false);
    expect(state.visible()).toEqual([]);
    state.save();
    state.save();
    const failed = http.expectOne(layoutUrl);
    expect(failed.request.method).toBe('PUT');
    expect(state.draft()).not.toBeNull();
    expect(state.announcement()).not.toContain('Zapisano');
    failed.flush({}, { status: 500, statusText: 'Offline' });
    expect(state.saveError()).toContain('Szkic');
    const draft = state.draft()!;
    state.save();
    http.expectOne(layoutUrl).flush({ layout: draft });
    expect(state.draft()).toBeNull();
    expect(state.saved()).toEqual(draft);
    expect(state.announcement()).toContain('Zapisano');
  });
  it('uses a neutral confirmation for a locally saved demo layout', () => {
    loaded();
    (state as unknown as { routePrefix: string }).routePrefix = '/demo';
    state.edit();
    state.save();
    http.expectOne(layoutUrl).flush({ layout: state.draft() });
    expect(state.announcement()).toBe('Zapisano układ.');
  });
  it('uses defaults for read failures but prevents edits and accidental overwrite until retry succeeds', () => {
    http.expectOne(layoutUrl).flush({}, { status: 500, statusText: 'Offline' });
    state.edit();
    state.save();
    expect(state.saved()).toEqual(defaultStatisticsLayout());
    expect(state.draft()).toBeNull();
    expect(state.loaded()).toBeFalse();
    state.load();
    loaded();
    state.edit();
    expect(state.draft()).not.toBeNull();
  });
  it('cancels reads and writes on account switch and clears the previous draft', () => {
    const oldRead = http.expectOne(layoutUrl);
    token = 'account-b';
    auth.next({ id: 'b' });
    expect(oldRead.cancelled).toBeTrue();
    loaded();
    state.edit();
    state.setVisible('daily-summary', false);
    state.save();
    const oldWrite = http.expectOne(layoutUrl);
    token = 'account-c';
    auth.next({ id: 'c' });
    expect(oldWrite.cancelled).toBeTrue();
    expect(state.draft()).toBeNull();
    expect(state.loaded()).toBeFalse();
    http.expectOne(layoutUrl).flush({ layout: { version: 1, tiles: [] } });
    expect(state.visible()).toEqual([]);
    token = null;
    auth.next(null);
    expect(state.draft()).toBeNull();
    expect(state.loaded()).toBeFalse();
  });
});
