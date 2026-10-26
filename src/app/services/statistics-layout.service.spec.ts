import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';
import { StatisticsLayoutService } from './statistics-layout.service';
import {
  defaultStatisticsLayout,
  normalizeStatisticsLayout,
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

  it('normalizes missing and future tiles as hidden and preserves disabled module preferences', () => {
    loaded();
    const result = normalizeStatisticsLayout({
      version: 1,
      tiles: [{ id: 'notion-status', visible: true }],
    });
    expect(result.tiles[0]).toEqual({ id: 'notion-status', visible: true });
    expect(result.tiles.slice(1).every((tile) => !tile.visible)).toBeTrue();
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
    expect(
      state
        .saved()
        .tiles.filter((tile) => tile.id.startsWith('notion-'))
        .every((tile) => tile.visible),
    ).toBeTrue();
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
