import { PLATFORM_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { MyTasksComponent } from './my-tasks.component';
import { AuthService } from '../../services/auth.service';
import { MyTasksService, MyTasksBoard } from '../../services/my-tasks.service';
import { ProductivityService } from '../../services/productivity.service';
import { DayPlanService } from '../../services/day-plan.service';

describe('Own board state and mutations', () => {
  let component: any;
  let fixture: ComponentFixture<MyTasksComponent>;
  let token: string | null;
  let account: BehaviorSubject<unknown>;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let focusChanges: Subject<any>;
  let api: any;
  let auth: any;
  let focus: any;
  let day: any;
  const board = (): MyTasksBoard => ({
    columns: [
      { id: 'todo', name: 'Todo' },
      { id: 'done', name: 'Done' },
    ],
    completedColumnId: null,
    cards: [
      { id: 'one', title: 'First', columnId: 'todo' },
      { id: 'two', title: 'Second', columnId: 'todo' },
    ],
  });
  function setup(platform = 'browser', initialToken: string | null = 'owner') {
    token = initialToken;
    account = new BehaviorSubject<unknown>(null);
    params = new BehaviorSubject(convertToParamMap({}));
    focusChanges = new Subject();
    api = jasmine.createSpyObj('MyTasksService', [
      'load',
      'getArchive',
      'addColumn',
      'reorderColumns',
      'deleteColumn',
      'setCompletedColumn',
      'addCard',
      'moveCard',
      'archiveCard',
      'restoreCard',
    ]);
    api.focusChanges$ = focusChanges;
    api.load.and.callFake(() => of({ board: board() }));
    api.getArchive.and.returnValue(
      of({
        cards: [
          { id: 'archived', title: 'Archived', archivedAt: '2026-11-23', previousColumnId: 'todo' },
        ],
      }),
    );
    api.addColumn.and.callFake((_token: string, name: string) =>
      of({ column: { id: 'new-column', name } }),
    );
    api.reorderColumns.and.callFake((_token: string, ids: string[]) =>
      of({ columns: ids.map((id) => board().columns.find((column) => column.id === id)) }),
    );
    api.deleteColumn.and.returnValue(of({ completedColumnId: null }));
    api.setCompletedColumn.and.callFake((_token: string, completedColumnId: string | null) =>
      of({ completedColumnId }),
    );
    api.addCard.and.returnValue(of({ card: { id: 'new', title: 'New task', columnId: 'todo' } }));
    api.moveCard.and.callFake((_token: string, id: string, columnId: string) =>
      of({ card: { ...board().cards.find((card) => card.id === id), columnId } }),
    );
    api.archiveCard.and.returnValue(of({}));
    api.restoreCard.and.returnValue(
      of({ card: { id: 'archived', title: 'Archived', columnId: 'todo' } }),
    );
    auth = { getToken: () => token, authChanges$: account, logout: jasmine.createSpy('logout') };
    focus = {
      hasActiveSession: () => false,
      focusPending: () => false,
      focusLoading: () => false,
      focusConfirmed: () => true,
      start: jasmine.createSpy('start'),
    };
    day = {
      load: jasmine.createSpy('load'),
      isPinned: () => false,
      disabled: () => false,
      toggle: jasmine.createSpy('toggle'),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platform },
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
        { provide: AuthService, useValue: auth },
        { provide: MyTasksService, useValue: api },
        { provide: ProductivityService, useValue: focus },
        { provide: DayPlanService, useValue: day },
      ],
    }).overrideComponent(MyTasksComponent, { set: { template: '' } });
    fixture = TestBed.createComponent(MyTasksComponent);
    component = fixture.componentInstance;
  }
  function command(label: string) {
    const action = component.actions().find((item: any) => item.label === label);
    expect(action).toBeDefined();
    return action.command({});
  }

  it('refreshes completed cards after a pending board read and closes forms for vanished columns', () => {
    setup();
    focusChanges.next({ token: 'owner', completed: false });
    focusChanges.next({ token: 'other', completed: true });
    const reads = api.load.calls.count();
    focusChanges.next({ token: 'owner', completed: true });
    expect(api.load.calls.count()).toBe(reads + 1);
    const pending = new Subject<any>();
    api.load.and.returnValue(pending);
    component.taskPanel.set({ kind: 'create', columnId: 'vanished' });
    component.load();
    focusChanges.next({ token: 'owner', completed: true });
    api.load.and.returnValue(of({ board: board() }));
    pending.next({ board: board() });
    expect(component.taskPanel()).toBeNull();
    expect(component.loading()).toBeFalse();
    component.board.set({ ...board() });
    expect(component.keepRecentlySavedTitles(board(), board())).toEqual(board());
  });

  it('serializes panel transitions around save confirmation and respects invalid destinations', async () => {
    setup();
    component.closeTaskPanel();
    component.confirmCard(board().cards[0]);
    component.addCard();
    await component.openTaskPanel({ kind: 'create', columnId: 'missing' });
    expect(component.taskPanel()).toBeNull();
    component.archiveView.set(true);
    await component.openTaskPanel({ kind: 'create', columnId: 'todo' });
    expect(component.taskPanel()).toBeNull();
    component.archiveView.set(false);
    await component.openTaskPanel({ kind: 'create', columnId: 'todo' });
    await component.openTaskPanel({ kind: 'create', columnId: 'todo' });
    await component.openTaskPanel({ kind: 'create', columnId: 'done' });
    expect(component.taskPanel().columnId).toBe('done');
    component.requestCloseTaskPanel();
    expect(component.taskPanel()).toBeNull();
    await component.openTaskPanel({ kind: 'edit', id: 'missing', token: 'owner' });
    expect(component.taskPanel()).toBeNull();
    await component.openTaskPanel({ kind: 'edit', id: 'one', token: 'owner' });
    await component.openTaskPanel({ kind: 'edit', id: 'one', token: 'owner' });
    expect(component.saveBeforeLeaving()).toBeTrue();
    const details = {
      saveBeforeClose: jasmine.createSpy().and.resolveTo(false),
      closing: () => true,
      uploading: () => 0,
      close: jasmine.createSpy(),
    };
    component.cardDetails = () => details;
    expect(await component.saveBeforeLeaving()).toBeFalse();
    component.requestCloseTaskPanel();
    expect(details.close).not.toHaveBeenCalled();
    await component.openTaskPanel({ kind: 'edit', id: 'two', token: 'owner' });
    expect(component.taskPanel().id).toBe('one');
    details.saveBeforeClose.and.resolveTo(true);
    details.closing = () => false;
    await component.openTaskPanel({ kind: 'edit', id: 'two', token: 'owner' });
    expect(component.taskPanel().id).toBe('two');
    details.saveBeforeClose.and.callFake(async () => {
      component.showTaskPanel(null);
      return true;
    });
    await component.openTaskPanel({ kind: 'edit', id: 'one', token: 'owner' });
    expect(component.taskPanel()).toBeNull();
    component.saving.set(true);
    await component.openTaskPanel({ kind: 'create', columnId: 'todo' });
    component.saving.set(false);
    component.board.set(null);
    await component.openTaskPanel({ kind: 'create', columnId: 'todo' });
    expect(component.taskPanel()).toBeNull();
    token = null;
    account.next(null);
    await component.openTaskPanel({ kind: 'edit', id: 'one', token: 'owner' });
  });

  it('saves an open card before archiving and aborts changed or busy panel transitions', async () => {
    setup();
    component.archiveView.set(true);
    component.taskPanel.set({ kind: 'edit', id: 'one', token: 'owner' });
    await component.archiveCard('one');
    expect(api.archiveCard).not.toHaveBeenCalled();
    const details = { saveBeforeClose: jasmine.createSpy().and.resolveTo(false) };
    component.cardDetails = () => details;
    await component.archiveCard('one');
    expect(api.archiveCard).not.toHaveBeenCalled();
    details.saveBeforeClose.and.callFake(async () => {
      component.taskPanel.set(null);
      return true;
    });
    await component.archiveCard('one');
    expect(api.archiveCard).not.toHaveBeenCalled();
    component.taskPanel.set({ kind: 'edit', id: 'one', token: 'owner' });
    details.saveBeforeClose.and.callFake(async () => {
      component.saving.set(true);
      return true;
    });
    await component.archiveCard('one');
    await component.archiveCard('one');
    expect(api.archiveCard).not.toHaveBeenCalled();
    component.saving.set(false);
    details.saveBeforeClose.and.resolveTo(true);
    await component.archiveCard('one');
    expect(api.archiveCard).toHaveBeenCalledOnceWith('owner', 'one');
    expect(api.getArchive).toHaveBeenCalled();
    fixture.detectChanges();
  });

  it('ignores failed board/archive and write responses when a different token is detected', () => {
    setup();
    for (const [method, invoke] of [
      ['load', () => component.load()],
      ['getArchive', () => component.loadArchive()],
      [
        'addColumn',
        () => {
          component.columnDraft.set('New');
          component.addColumn();
        },
      ],
    ] as const) {
      for (const fail of [false, true]) {
        token = 'owner';
        account.next({});
        component.loading.set(false);
        component.saving.set(false);
        const pending = new Subject<any>();
        api[method].and.returnValue(pending);
        invoke();
        api.load.and.returnValue(of({ board: board() }));
        token = 'other';
        if (fail) pending.error(new Error('stale'));
        else pending.next({ board: board(), cards: [], column: { id: 'new', name: 'New' } });
        expect(component.error()).toBe('');
        api.load.and.returnValue(of({ board: board() }));
      }
    }
    component.board.set(null);
    component.columnDraft.set('New');
    component.addColumn();
  });

  it('keeps SSR and anonymous state empty and groups only cards in existing columns', () => {
    setup('server');
    expect(component.hasSession()).toBeFalse();
    expect(component.lanes()).toEqual([]);
    expect(component.dropLists()).toEqual([]);
    expect(component.settingsToken()).toBe('');
    component.load();
    component.loadArchive();
    expect(api.load).not.toHaveBeenCalled();
    component.showColumnActions(new Event('click'), board().columns[0], 0);
    component.showCardActions(new Event('click'), board().cards[0]);
    TestBed.resetTestingModule();
    setup('browser', null);
    expect(component.saveBeforeLeaving()).toBeTrue();
    token = 'owner';
    account.next({});
    expect(component.hasSession()).toBeTrue();
    expect(component.settingsToken()).toBe('owner');
    component.board.set({
      ...board(),
      cards: [...board().cards, { id: 'orphan', title: 'Orphan', columnId: 'missing' }],
    });
    expect(component.lanes()[0].cards.length).toBe(2);
    expect(component.dropLists()).toEqual(['my-tasks-list-todo', 'my-tasks-list-done']);
  });

  it('adds and removes columns, reorders with menus and drag, and toggles the completion destination', () => {
    setup();
    component.openColumnForm();
    expect(component.columnFormOpen()).toBeTrue();
    for (const name of ['', 'x'.repeat(121)]) {
      component.columnDraft.set(name);
      component.addColumn();
    }
    expect(api.addColumn).not.toHaveBeenCalled();
    component.columnDraft.set(' New ');
    component.addColumn();
    expect(api.addColumn).toHaveBeenCalledWith('owner', 'New');
    expect(component.board().columns.length).toBe(3);
    component.closeColumnForm();
    expect(component.columnDraft()).toBe('');
    component.board.set(board());
    component.showColumnActions(new Event('click'), board().columns[0], 0);
    command('Przesuń w lewo');
    expect(api.reorderColumns).not.toHaveBeenCalled();
    command('Przesuń w prawo');
    expect(api.reorderColumns).toHaveBeenCalledWith('owner', ['done', 'todo']);
    component.dropColumn({ isPointerOverContainer: false, previousIndex: 0, currentIndex: 1 });
    component.dropColumn({ isPointerOverContainer: true, previousIndex: 1, currentIndex: 0 });
    component.showColumnActions(new Event('click'), board().columns[1], 1);
    command('Przesuń w lewo');
    component.showColumnActions(new Event('click'), board().columns[1], 1);
    command('Ustaw jako kolumnę ukończonych');
    expect(component.board().completedColumnId).toBe('done');
    component.showColumnActions(new Event('click'), board().columns[1], 1);
    command('Usuń oznaczenie ukończenia');
    expect(component.board().completedColumnId).toBeNull();
    component.taskPanel.set({ kind: 'create', columnId: 'done' });
    component.showColumnActions(new Event('click'), board().columns[1], 1);
    command('Usuń kolumnę');
    expect(component.board().columns.length).toBe(1);
    expect(component.taskPanel()).toBeNull();
    component.loading.set(true);
    component.openColumnForm();
    component.showColumnActions(new Event('click'), board().columns[0], 0);
    expect(component.columnFormOpen()).toBeFalse();
    component.loading.set(false);
    component.board.set(null);
    component.dropColumn({ isPointerOverContainer: true, previousIndex: 0, currentIndex: 1 });
    fixture.detectChanges();
  });

  it('moves cards, invokes focus and priority actions, archives and restores cards', async () => {
    setup();
    const event = new Event('click');
    const card = board().cards[0];
    component.showCardActions(event, card);
    command('Skup się');
    expect(focus.start).toHaveBeenCalledOnceWith({ id: card.id, type: 'own' });
    command('Przypnij do Dzisiaj');
    expect(day.toggle).toHaveBeenCalledWith('own', card.id);
    command('Przenieś do: Done');
    expect(component.board().cards[0].columnId).toBe('done');
    component.dropCard({ isPointerOverContainer: false });
    component.dropCard({
      isPointerOverContainer: true,
      item: { data: { ...card, columnId: 'done' } },
      container: { data: 'todo' },
    });
    component.dropCard({
      isPointerOverContainer: true,
      item: { data: card },
      container: { data: 'todo' },
    });
    component.dropCard({
      isPointerOverContainer: true,
      item: { data: card },
      container: { data: 'missing' },
    });
    component.showCardActions(event, card);
    await command('Przenieś do archiwum');
    expect(component.board().cards.some((item: any) => item.id === card.id)).toBeFalse();
    component.loadArchive();
    component.restoreCard({ id: 'archived' });
    expect(api.restoreCard).toHaveBeenCalledWith('owner', 'archived', undefined);
    expect(component.archivedCards()).toEqual([]);
    component.archiveLoading.set(true);
    component.restoreCard({ id: 'blocked' });
    expect(api.restoreCard).toHaveBeenCalledTimes(1);
    component.archiveLoading.set(false);
    component.archivedCards.set(null);
    component.restoreCard({ id: 'archived', columnId: 'todo' });
    expect(component.archivedCards()).toBeNull();
    day.isPinned = () => true;
    component.board.set({ ...board(), columns: [board().columns[0]], completedColumnId: 'todo' });
    component.showCardActions(event, card);
    expect(
      component.actions().some((item: any) => item.label?.startsWith('Przenieś do:')),
    ).toBeFalse();
    expect(component.actions().find((item: any) => item.label === 'Skup się').disabled).toBeTrue();
    command('Odepnij z Dzisiaj');
    fixture.detectChanges();
  });

  it('loads the archive on route changes, cancels obsolete requests and responds to account storage events', () => {
    setup();
    component.taskPanel.set({ kind: 'create', columnId: 'todo' });
    params.next(convertToParamMap({ widok: 'archiwum' }));
    expect(component.archiveView()).toBeTrue();
    expect(component.taskPanel()).toBeNull();
    expect(api.getArchive).toHaveBeenCalled();
    component.refreshView();
    params.next(convertToParamMap({}));
    expect(component.archiveView()).toBeFalse();
    window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));
    token = null;
    window.dispatchEvent(new StorageEvent('storage', { key: 'auth_token' }));
    expect(component.board()).toBeNull();
    token = 'new-owner';
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(api.load).toHaveBeenCalledWith('new-owner');
    api.getArchive.and.returnValue(throwError(() => new Error('offline')));
    component.loadArchive();
    expect(component.archiveError()).toContain('Nie udało');
    api.getArchive.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    component.loadArchive();
    expect(auth.logout).toHaveBeenCalled();
    const pending = new Subject<any>();
    api.getArchive.and.returnValue(pending);
    component.loadArchive();
    component.loadArchive();
    pending.next({ cards: [] });
    expect(component.archiveLoading()).toBeFalse();
    expect(component.archivedCards()).toEqual([]);
  });

  it('reverts optimistic failures, preserves errors during conflicts and rejects stale account responses', () => {
    setup();
    const card = board().cards[0];
    api.moveCard.and.returnValue(throwError(() => new Error('offline')));
    component.moveCard(card, 'done');
    expect(component.board().cards[0].columnId).toBe('todo');
    expect(component.error()).toContain('Nie udało się potwierdzić');
    api.load.and.returnValue(
      throwError(
        () => new HttpErrorResponse({ status: 500, error: { error: 'Server unavailable' } }),
      ),
    );
    component.load();
    expect(component.error()).toBe('Server unavailable');
    api.load.and.returnValue(of({ board: board() }));
    component.load();
    component.archiveView.set(true);
    api.restoreCard.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { error: 'Choose a column' } })),
    );
    component.restoreCard({ id: 'archived' });
    expect(component.error()).toBe('Choose a column');
    expect(api.getArchive).toHaveBeenCalled();
    api.load.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    component.load();
    expect(auth.logout).toHaveBeenCalled();
    const pending = new Subject<any>();
    api.load.and.callFake((value: string) =>
      value === 'owner' ? pending : of({ board: { ...board(), cards: [] } }),
    );
    component.load();
    token = 'other';
    pending.next({ board: board() });
    expect(component.board().cards).toEqual([]);
  });
});
