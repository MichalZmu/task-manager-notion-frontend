import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { BehaviorSubject, EMPTY, Subject, of } from 'rxjs';
import MyPreset from '../../../assets/scss/myPreset';
import { AuthService } from '../../services/auth.service';
import { DayPlanService } from '../../services/day-plan.service';
import { CardDetails, MyTasksService, OwnTaskCard } from '../../services/my-tasks.service';
import { ProductivityService } from '../../services/productivity.service';
import { MyTasksComponent } from './my-tasks.component';

describe('My Tasks sidebar', () => {
  const first: OwnTaskCard = { id: 'first', columnId: 'todo', title: 'Pierwsze' };
  const second: OwnTaskCard = { id: 'second', columnId: 'todo', title: 'Drugie' };
  const created: OwnTaskCard = { id: 'new', columnId: 'todo', title: 'Nowe' };
  const cards = [first, second, created];
  const details = (card: OwnTaskCard): CardDetails => ({
    ...card,
    version: 1,
    content: { schemaVersion: 1, blocks: [] },
  });

  let fixture: ComponentFixture<MyTasksComponent>;
  let host: HTMLElement;
  let addCard: jasmine.Spy;
  let moveCard: jasmine.Spy;
  let getDetails: jasmine.Spy;
  let saveDetails: jasmine.Spy;
  let sessionToken: string | null;
  let authChanges: BehaviorSubject<unknown>;

  beforeEach(() => {
    sessionToken = 'test';
    authChanges = new BehaviorSubject<unknown>(null);
    addCard = jasmine.createSpy('addCard');
    moveCard = jasmine.createSpy('moveCard');
    saveDetails = jasmine.createSpy('saveDetails');
    getDetails = jasmine.createSpy('getDetails').and.callFake((_token: string, id: string) => {
      return of({ card: details(cards.find((card) => card.id === id)!) });
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        providePrimeNG({ theme: { preset: MyPreset } }),
        { provide: AuthService, useValue: { getToken: () => sessionToken, authChanges$: authChanges } },
        { provide: DayPlanService, useValue: { load() {}, error: () => '' } },
        { provide: ProductivityService, useValue: {} },
        {
          provide: MyTasksService,
          useValue: {
            fieldChanges$: new Subject(),
            getTagFields: () => of({ fields: [] }),
            focusChanges$: EMPTY,
            load: () =>
              of({
                board: {
                  columns: [
                    { id: 'todo', name: 'Do zrobienia' },
                    { id: 'doing', name: 'W toku' },
                  ],
                  cards: [first, second],
                  completedColumnId: null,
                },
              }),
            addCard,
            moveCard,
            getDetails,
            saveDetails,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(MyTasksComponent);
    host = fixture.nativeElement;
    fixture.detectChanges();
  });

  function click(selector: string) {
    host.querySelector<HTMLElement>(selector)!.click();
    fixture.detectChanges();
  }

  function type(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  }

  async function waitFor(condition: () => boolean) {
    for (let attempt = 0; attempt < 100 && !condition(); attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      fixture.detectChanges();
    }
  }

  async function loadedTitle(title: string) {
    const input = () => host.querySelector<HTMLInputElement>('#own-task-title');
    await waitFor(() => input()?.value === title);
    return input()!;
  }

  it('keeps a failed draft in the sidebar and opens the created task after a retry', async () => {
    const failed = new Subject<{ card: OwnTaskCard }>();
    addCard.and.returnValues(failed, of({ card: created }));
    const board = host.querySelector<HTMLElement>('.my-tasks')!;
    expect(getComputedStyle(board.querySelector('.task-title')!).textDecorationLine).toBe('none');
    const boardWidth = board.getBoundingClientRect().width;
    click('#my-tasks-add-todo');
    await fixture.whenStable();
    const panel = host.querySelector<HTMLElement>('#my-tasks-task-panel')!;
    const mask = Array.from(document.querySelectorAll<HTMLElement>('.p-drawer-mask')).at(-1)!;
    await Promise.allSettled(panel.getAnimations().map((animation) => animation.finished));
    const draft = panel.querySelector('input')!;
    expect(document.activeElement).toBe(draft);
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-modal')).toBe('true');
    expect(mask.classList).toContain('p-overlay-mask');
    expect(board.getBoundingClientRect().width).toBeCloseTo(boardWidth, 0);
    const bounds = panel.getBoundingClientRect();
    expect(bounds.top).toBeCloseTo(0, 0);
    expect(bounds.bottom).toBeCloseTo(window.innerHeight, 0);
    expect(bounds.right).toBeCloseTo(document.documentElement.clientWidth, 0);
    if (bounds.left > 0) expect(document.elementFromPoint(1, 1)).toBe(mask);

    type(draft, ' Nowe ');
    click('#my-tasks-task-panel button[type="submit"]');
    expect(addCard).toHaveBeenCalledOnceWith('test', 'todo', 'Nowe');
    expect(fixture.componentInstance.saveBeforeLeaving()).toBeFalse();
    expect(panel.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBeTrue();
    mask.click();
    expect(mask.isConnected).toBeTrue();
    failed.error(new HttpErrorResponse({ status: 503, error: { error: 'Spróbuj ponownie.' } }));
    fixture.detectChanges();
    expect(panel.querySelector('[role="alert"]')!.textContent).toContain('Spróbuj ponownie.');
    expect(draft.value).toBe(' Nowe ');

    click('#my-tasks-task-panel button[type="submit"]');
    expect((await loadedTitle('Nowe')).value).toBe('Nowe');
    expect(host.querySelector('#my-tasks-task-panel')).toBe(panel);
    const editor = panel.querySelector<HTMLElement>('[contenteditable="true"]')!;
    editor.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }),
    );
    expect(mask.classList).toContain('p-overlay-mask-enter-active');
    const close = panel.querySelector<HTMLButtonElement>('[aria-label="Zamknij panel zadania"]')!;
    close.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }),
    );
    await waitFor(() => document.activeElement?.id === 'my-tasks-open-new');
    expect(host.querySelector('#my-tasks-task-panel')).toBeNull();
    expect(mask.isConnected).toBeFalse();
    expect(document.activeElement?.id).toBe('my-tasks-open-new');
  });

  it('shows the completed column name and card count without an extra status label', () => {
    const component = fixture.componentInstance;
    component.board.set({
      columns: [{ id: 'todo', name: 'Gotowe' }],
      cards: [first, second],
      completedColumnId: 'todo',
    });
    fixture.detectChanges();

    const label = host.querySelector('.lane-label');
    expect(label?.querySelector('h2')?.textContent).toBe('Gotowe');
    expect(label?.querySelector('.count')?.textContent?.trim()).toBe('2');
    expect(label?.textContent).not.toContain('Ukończone');
    expect(component.board()?.completedColumnId).toBe('todo');
  });

  it('shows the relevant active-board empty state only when the session has a settled healthy board', () => {
    const component = fixture.componentInstance;
    component.board.set({ columns: [], cards: [], completedColumnId: null });
    fixture.detectChanges();
    expect(host.querySelector('.empty-state h2')?.textContent).toContain('Dodaj pierwszą kolumnę');
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeNull();

    component.loading.set(true);
    fixture.detectChanges();
    expect(host.querySelector('.empty-state')).toBeNull();
    expect(host.querySelector('.board-viewport')).toBeNull();
    expect(host.querySelector('#my-tasks-drag-hint')).toBeNull();
    component.loading.set(false);
    component.error.set('Nie udało się wczytać tablicy.');
    fixture.detectChanges();
    expect(host.querySelector('.empty-state')).toBeNull();
    expect(host.querySelector('.board-viewport')).toBeNull();
    expect(host.querySelector('#my-tasks-drag-hint')).toBeNull();
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeNull();
    component.error.set('');

    component.board.set({
      columns: [{ id: 'todo', name: 'Do zrobienia' }],
      cards: [],
      completedColumnId: null,
    });
    fixture.detectChanges();
    expect(host.querySelector('.empty-state')).toBeNull();
    expect(host.querySelector('#my-tasks-first-task-hint')?.textContent).toContain(
      'Dodaj pierwsze zadanie',
    );
    expect(host.querySelector('#my-tasks-add-todo')?.textContent).toContain('Dodaj zadanie');
    component.loading.set(true);
    fixture.detectChanges();
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeNull();
    component.loading.set(false);
    component.error.set('Nie udało się wczytać tablicy.');
    fixture.detectChanges();
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeNull();
    component.error.set('');

    component.board.set({
      columns: [{ id: 'todo', name: 'Do zrobienia' }],
      cards: [{ id: 'one', columnId: 'todo', title: 'Pierwsza karta' }],
      completedColumnId: null,
    });
    fixture.detectChanges();
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeNull();
    component.board.set({
      columns: [{ id: 'todo', name: 'Do zrobienia' }],
      cards: [],
      completedColumnId: null,
    });
    fixture.detectChanges();
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeTruthy();

    component.archiveView.set(true);
    component.archivedCards.set([]);
    fixture.detectChanges();
    expect(host.textContent).toContain('Archiwum jest puste.');
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeNull();

    component.archiveView.set(false);
    sessionToken = null;
    authChanges.next({});
    fixture.detectChanges();
    expect(host.querySelector('.empty-state')).toBeNull();
    expect(host.querySelector('#my-tasks-first-task-hint')).toBeNull();
    expect(host.textContent).toContain('Zaloguj się ponownie');
  });

  it('keeps the drawer open until the current edit is saved', async () => {
    const pending = new Subject<{ card: CardDetails }>();
    const saved = { card: details({ ...first, title: 'Zmienione' }) };
    saveDetails.and.returnValues(pending, of(saved));
    click('#my-tasks-open-first');
    const input = await loadedTitle('Pierwsze');
    type(input, 'Zmienione');
    const close = '[aria-label="Zamknij panel zadania"]';
    click(close);
    await waitFor(() => saveDetails.calls.count() === 1);
    expect(saveDetails).toHaveBeenCalledOnceWith(
      'test',
      'first',
      jasmine.objectContaining({ title: 'Zmienione' }),
    );
    expect(getDetails).toHaveBeenCalledOnceWith('test', 'first');
    expect(host.querySelector('#own-task-title')).toBe(input);

    pending.error(new HttpErrorResponse({ status: 503, error: { error: 'Spróbuj ponownie.' } }));
    const alert = '#my-tasks-task-panel [role="alert"]';
    await waitFor(() => !input.disabled && !!host.querySelector(alert));
    expect(host.querySelector('#own-task-title')).toBe(input);
    expect(input.value).toBe('Zmienione');
    expect(host.querySelector(alert)!.textContent).toContain('Spróbuj ponownie.');

    click(close);
    await waitFor(() => !host.querySelector('#my-tasks-task-panel'));
    expect(host.querySelector('#my-tasks-task-panel')).toBeNull();
    expect(host.querySelector('#my-tasks-open-first')!.textContent).toContain('Zmienione');
  });

  it('keeps the saved title when a pending board move returns an older title', async () => {
    const pendingMove = new Subject<{ card: OwnTaskCard }>();
    moveCard.and.returnValue(pendingMove);
    saveDetails.and.returnValue(of({ card: details({ ...first, title: 'Zmienione' }) }));
    click('#my-tasks-open-first');
    const input = await loadedTitle('Pierwsze');

    fixture.componentInstance.dropCard({
      isPointerOverContainer: true,
      container: { data: 'doing' },
      item: { data: first },
    } as CdkDragDrop<string, string, OwnTaskCard>);
    type(input, 'Zmienione');
    expect(await fixture.componentInstance.saveBeforeLeaving()).toBeTrue();

    pendingMove.next({ card: { ...first, columnId: 'doing' } });
    pendingMove.complete();
    expect(fixture.componentInstance.board()?.cards.find(({ id }) => id === first.id)).toEqual({
      ...first,
      columnId: 'doing',
      title: 'Zmienione',
    });
  });
});
