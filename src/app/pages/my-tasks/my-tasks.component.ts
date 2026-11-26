import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { APP_ROUTE_PREFIX } from '../../config/app-route-prefix';
import { MenuItem } from 'primeng/api';
import { Menu } from 'primeng/menu';
import { Observable, Subject, filter, fromEvent, merge, takeUntil } from 'rxjs';
import { ButtonComponent } from '../../components/button/button.component';
import { AuthService } from '../../services/auth.service';
import { DayPlanService } from '../../services/day-plan.service';
import {
  ArchivedTaskCard,
  MyTasksBoard,
  MyTasksService,
  OwnTaskCard,
  TaskColumn,
} from '../../services/my-tasks.service';
import { ProductivityService } from '../../services/productivity.service';
import { OwnCardDetailsComponent } from './card-details/card-details.component';
import { TaskArchiveComponent } from './task-archive.component';
import { TaskDraftFormComponent } from './task-draft-form.component';
import { CardFieldsComponent } from './card-fields/card-fields.component';
import { TaskSidebarComponent } from './task-sidebar.component';

type TaskPanel = { kind: 'create'; columnId: string } | { kind: 'edit'; id: string; token: string };

@Component({
  selector: 'app-my-tasks',
  imports: [
    RouterLink,
    ButtonComponent,
    Menu,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    CdkScrollable,
    OwnCardDetailsComponent,
    TaskArchiveComponent,
    TaskDraftFormComponent,
    TaskSidebarComponent,
    CardFieldsComponent,
  ],
  templateUrl: './my-tasks.component.html',
  styleUrl: './my-tasks.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyTasksComponent {
  readonly routePrefix = inject(APP_ROUTE_PREFIX);
  private readonly api = inject(MyTasksService);
  private readonly productivity = inject(ProductivityService);
  private refreshAfterCompletion = false;
  readonly dayPlan = inject(DayPlanService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly token = signal<string | null>(null);
  private readonly accountChanged = new Subject<void>();
  private readonly archiveReloaded = new Subject<void>();
  private readonly menu = viewChild<Menu>('actionsMenu');
  private readonly cardDetails = viewChild(OwnCardDetailsComponent);

  protected readonly fieldsSettingsOpen = signal(false);
  protected readonly settingsToken = computed(() => this.token() ?? '');
  readonly board = signal<MyTasksBoard | null>(null);
  readonly archiveView = signal(false);
  readonly archivedCards = signal<ArchivedTaskCard[] | null>(null);
  readonly archiveLoading = signal(false);
  readonly archiveError = signal('');
  readonly hasSession = computed(() => this.token() !== null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly busy = computed(() => this.loading() || this.saving());
  readonly error = signal('');
  readonly announcement = signal('');
  protected readonly columnFormOpen = signal(false);
  protected readonly columnDraft = signal('');
  protected readonly taskPanel = signal<TaskPanel | null>(null);
  protected readonly taskDraft = signal('');
  protected readonly taskError = signal('');
  protected readonly taskPanelBusy = computed(() => {
    if (this.taskPanel()?.kind === 'create') return this.busy();
    const details = this.cardDetails();
    return !!(details?.closing() || details?.uploading());
  });
  readonly actions = signal<MenuItem[]>([]);
  readonly dragDelay = { mouse: 0, touch: 120 };
  readonly dropLists = computed(() =>
    (this.board()?.columns ?? []).map(({ id }) => this.listId(id)),
  );

  readonly lanes = computed(() => {
    const board = this.board();
    if (!board) return [];
    const cardsByColumn = new Map(board.columns.map(({ id }) => [id, [] as OwnTaskCard[]]));
    for (const card of board.cards) cardsByColumn.get(card.columnId)?.push(card);
    return board.columns.map((column) => ({ column, cards: cardsByColumn.get(column.id)! }));
  });

  constructor() {
    const window = this.document.defaultView;
    if (!isPlatformBrowser(inject(PLATFORM_ID)) || !window) return;
    this.dayPlan.load();
    this.api.focusChanges$.pipe(takeUntilDestroyed()).subscribe((change) => {
      if (!change.completed || !this.isCurrent(change.token)) return;
      this.refreshAfterCompletion = true;
      this.refreshCompletedCard();
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const archive = params.get('widok') === 'archiwum';
      if (archive === this.archiveView()) return;
      this.archiveView.set(archive);
      this.error.set('');
      if (archive) {
        if (this.taskPanel()?.kind === 'create') this.showTaskPanel(null);
        this.load();
        this.loadArchive();
      }
    });
    merge(
      this.auth.authChanges$,
      fromEvent<StorageEvent>(window, 'storage').pipe(
        filter(({ key }) => key === 'auth_token' || key === null),
      ),
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.syncSession());
  }

  private syncSession() {
    const token = this.auth.getToken();
    if (token === this.token()) return;
    this.token.set(token);
    this.fieldsSettingsOpen.set(false);
    this.refreshAfterCompletion = false;
    this.accountChanged.next();
    this.showTaskPanel(null);
    this.board.set(null);
    this.archivedCards.set(null);
    this.archiveLoading.set(false);
    this.archiveError.set('');
    this.loading.set(false);
    this.saving.set(false);
    this.columnFormOpen.set(false);
    this.columnDraft.set('');
    this.error.set('');
    this.announcement.set('');
    this.actions.set([]);
    this.menu()?.hide();
    if (token) {
      this.load();
      if (this.archiveView()) this.loadArchive();
    }
  }

  private isCurrent(token: string) {
    const current = this.auth.getToken();
    if (current !== this.token()) this.syncSession();
    return token === current;
  }

  private refreshCompletedCard() {
    if (!this.refreshAfterCompletion || this.busy()) return;
    this.refreshAfterCompletion = false;
    this.load(true);
  }

  load(preserveError = false) {
    const token = this.token();
    if (!token || this.busy() || !this.isCurrent(token)) return;
    const previousBoard = this.board();
    if (!preserveError) this.error.set('');
    this.loading.set(true);
    this.api
      .load(token)
      .pipe(takeUntil(this.accountChanged), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ board }) => {
          if (!this.isCurrent(token)) return;
          this.board.set(this.keepRecentlySavedTitles(board, previousBoard));
          this.loading.set(false);
          const panel = this.taskPanel();
          if (panel?.kind === 'create' && !board.columns.some(({ id }) => id === panel.columnId)) {
            this.closeTaskPanel();
          }
          this.refreshCompletedCard();
        },
        error: (error: unknown) => {
          if (!this.isCurrent(token)) return;
          this.loading.set(false);
          this.handleError(error, 'Nie udało się wczytać tablicy.');
          this.refreshCompletedCard();
        },
      });
  }

  loadArchive() {
    const token = this.token();
    if (!token || !this.isCurrent(token)) return;
    this.archiveReloaded.next();
    this.archiveLoading.set(true);
    this.archiveError.set('');
    this.api
      .getArchive(token)
      .pipe(
        takeUntil(this.accountChanged),
        takeUntil(this.archiveReloaded),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ cards }) => {
          if (!this.isCurrent(token)) return;
          this.archivedCards.set(cards);
          this.archiveLoading.set(false);
        },
        error: (error: unknown) => {
          if (!this.isCurrent(token)) return;
          this.archiveLoading.set(false);
          if (error instanceof HttpErrorResponse && error.status === 401) this.auth.logout();
          else this.archiveError.set('Nie udało się wczytać archiwum.');
        },
      });
  }

  refreshView() {
    this.load();
    if (this.archiveView()) this.loadArchive();
  }

  listId(columnId: string) {
    return `my-tasks-list-${columnId}`;
  }

  saveBeforeLeaving() {
    const panel = this.taskPanel();
    const token = this.token();
    if (!panel || !token || !this.isCurrent(token)) return true;
    if (panel.kind === 'create') return !this.saving();
    return this.cardDetails()?.saveBeforeClose() ?? true;
  }

  protected openCard(id: string) {
    const token = this.token();
    if (token) void this.openTaskPanel({ kind: 'edit', id, token });
  }

  protected openTaskForm(columnId: string) {
    void this.openTaskPanel({ kind: 'create', columnId });
  }

  private async openTaskPanel(next: TaskPanel) {
    const token = this.token();
    if (!token || this.busy() || !this.isCurrent(token)) return;
    const current = this.taskPanel();
    if (next.kind === 'edit' && current?.kind === 'edit' && current.id === next.id) {
      this.focusAfterRender('my-tasks-task-panel-title');
      return;
    }
    if (
      next.kind === 'create' &&
      current?.kind === 'create' &&
      current.columnId === next.columnId
    ) {
      this.focusAfterRender('my-tasks-new-task-title');
      return;
    }

    const details = this.cardDetails();
    if (details && !(await details.saveBeforeClose())) return;
    if (this.taskPanel() !== current || this.busy() || !this.isCurrent(token)) return;
    const board = this.board();
    if (
      next.kind === 'create' &&
      (this.archiveView() || !board?.columns.some(({ id }) => id === next.columnId))
    )
      return;
    if (next.kind === 'edit' && !board?.cards.some(({ id }) => id === next.id)) return;
    this.showTaskPanel(next);
    if (next.kind === 'create' && current?.kind === 'create') {
      this.focusAfterRender('my-tasks-new-task-title');
    }
  }

  private showTaskPanel(panel: TaskPanel | null) {
    this.taskPanel.set(panel);
    this.taskDraft.set('');
    this.taskError.set('');
    if (panel?.kind === 'edit') this.focusAfterRender('my-tasks-task-panel-title');
  }

  protected confirmCard(card: OwnTaskCard) {
    const panel = this.taskPanel();
    if (panel?.kind !== 'edit' || panel.id !== card.id || !this.isCurrent(panel.token)) return;
    this.board.update(
      (board) =>
        board && {
          ...board,
          cards: board.cards.map((item) =>
            item.id === card.id ? { ...item, title: card.title } : item,
          ),
        },
    );
  }

  protected requestCloseTaskPanel() {
    if (this.taskPanelBusy()) return;
    if (this.taskPanel()?.kind === 'edit') void this.cardDetails()?.close();
    else this.closeTaskPanel();
  }

  protected closeTaskPanelOnEscape(event: Event) {
    if (
      event.defaultPrevented ||
      (event.target instanceof Element && event.target.closest('.editor'))
    )
      return;
    this.requestCloseTaskPanel();
  }

  protected closeTaskPanel() {
    const panel = this.taskPanel();
    if (!panel) return;
    this.showTaskPanel(null);
    this.focusAfterRender(
      panel.kind === 'create' ? `my-tasks-add-${panel.columnId}` : `my-tasks-open-${panel.id}`,
      'my-tasks-title',
    );
  }

  protected openColumnForm() {
    if (this.busy()) return;
    this.columnFormOpen.set(true);
    this.columnDraft.set('');
  }

  protected closeColumnForm() {
    this.columnFormOpen.set(false);
    this.columnDraft.set('');
    this.focusAfterRender('my-tasks-add-column');
  }

  protected addColumn() {
    const name = this.columnDraft().trim();
    if (!name || name.length > 120) return;
    this.save(
      (token) => this.api.addColumn(token, name),
      (board, { column }) => ({ ...board, columns: [...board.columns, column] }),
      { message: 'Dodano kolumnę.', afterSave: () => this.closeColumnForm() },
    );
  }

  protected addCard() {
    const panel = this.taskPanel();
    const token = this.token();
    const title = this.taskDraft().trim();
    if (panel?.kind !== 'create' || !token || !title || title.length > 300) return;
    this.save(
      (token) => this.api.addCard(token, panel.columnId, title),
      (board, { card }) => ({ ...board, cards: [...board.cards, card] }),
      {
        message: 'Dodano zadanie.',
        errorTarget: this.taskError,
        afterSave: ({ card }) => {
          if (this.taskPanel() === panel) this.showTaskPanel({ kind: 'edit', id: card.id, token });
        },
      },
    );
  }

  dropColumn(event: CdkDragDrop<TaskColumn[]>) {
    if (event.isPointerOverContainer) this.reorder(event.previousIndex, event.currentIndex);
  }

  dropCard(event: CdkDragDrop<string, string, OwnTaskCard>) {
    if (event.isPointerOverContainer) this.moveCard(event.item.data, event.container.data);
  }

  showColumnActions(event: Event, column: TaskColumn, index: number) {
    const board = this.board();
    if (!board || this.busy()) return;
    const completed = board.completedColumnId === column.id;
    this.actions.set([
      {
        label: 'Przesuń w lewo',
        disabled: index === 0,
        command: () => this.reorder(index, index - 1),
      },
      {
        label: 'Przesuń w prawo',
        disabled: index === board.columns.length - 1,
        command: () => this.reorder(index, index + 1),
      },
      { separator: true },
      {
        label: completed ? 'Usuń oznaczenie ukończenia' : 'Ustaw jako kolumnę ukończonych',
        command: () => this.setCompletedColumn(completed ? null : column.id),
      },
      { label: 'Usuń kolumnę', command: () => this.deleteColumn(column.id) },
    ]);
    this.menu()?.toggle(event);
  }

  showCardActions(event: Event, card: OwnTaskCard) {
    const board = this.board();
    if (!board || this.busy()) return;
    const destinations = board.columns
      .filter(({ id }) => id !== card.columnId)
      .map(({ id, name }) => ({
        label: `Przenieś do: ${name}`,
        command: () => this.moveCard(card, id, true),
      }));
    this.actions.set([
      ...destinations,
      ...(destinations.length ? [{ separator: true }] : []),
      {
        label: 'Skup się',
        disabled:
          card.columnId === board.completedColumnId ||
          this.productivity.hasActiveSession() ||
          this.productivity.focusPending() ||
          this.productivity.focusLoading() ||
          !this.productivity.focusConfirmed(),
        command: () => this.productivity.start({ id: card.id, type: 'own' }),
      },
      {
        label: this.dayPlan.isPinned('own', card.id) ? 'Odepnij z Dzisiaj' : 'Przypnij do Dzisiaj',
        disabled: this.dayPlan.disabled('own', card.id),
        command: () => this.dayPlan.toggle('own', card.id),
      },
      { label: 'Przenieś do archiwum', command: () => void this.archiveCard(card.id) },
    ]);
    this.menu()?.toggle(event);
  }

  private async archiveCard(id: string) {
    if (this.busy()) return;
    const panel = this.taskPanel();
    if (panel?.kind === 'edit' && panel.id === id) {
      const details = this.cardDetails();
      if (!details || !(await details.saveBeforeClose()) || this.taskPanel() !== panel) return;
      if (this.busy()) return;
      this.closeTaskPanel();
    }
    this.save(
      (token) => this.api.archiveCard(token, id),
      (board) => ({ ...board, cards: board.cards.filter((card) => card.id !== id) }),
      {
        message: 'Przeniesiono kartę do archiwum.',
        afterSave: () => {
          if (this.archiveView()) this.loadArchive();
          this.dayPlan.load();
          this.focusAfterRender('my-tasks-archive-link');
        },
      },
    );
  }

  restoreCard({ id, columnId }: { id: string; columnId?: string }) {
    if (this.archiveLoading()) return;
    this.save(
      (token) => this.api.restoreCard(token, id, columnId),
      (board, { card }) => ({
        ...board,
        cards: [...board.cards.filter((item) => item.id !== card.id), card],
      }),
      {
        message: 'Przywrócono kartę na tablicę.',
        reloadOnConflict: true,
        afterSave: () => {
          this.archivedCards.update((cards) => cards?.filter((card) => card.id !== id) ?? null);
          this.load();
          this.focusAfterRender('my-tasks-archive-title');
        },
      },
    );
  }

  private focusAfterRender(id: string, fallbackId?: string) {
    afterNextRender(
      () => {
        const element = this.document.getElementById(id);
        if (element) element.focus();
        else if (fallbackId) this.document.getElementById(fallbackId)?.focus();
      },
      { injector: this.injector },
    );
  }

  private reorder(from: number, to: number) {
    const board = this.board();
    if (!board || from === to || !board.columns[from] || !board.columns[to]) return;
    const ordered = [...board.columns];
    moveItemInArray(ordered, from, to);
    this.save(
      (token) =>
        this.api.reorderColumns(
          token,
          ordered.map(({ id }) => id),
        ),
      (board, { columns }) => ({ ...board, columns }),
      { optimistic: { ...board, columns: ordered }, message: 'Zmieniono kolejność kolumn.' },
    );
  }

  private moveCard(card: OwnTaskCard, columnId: string, restoreFocus = false) {
    const board = this.board();
    const target = board?.columns.find(({ id }) => id === columnId);
    if (!board || !target || card.columnId === columnId) return;
    const updateCard = (board: MyTasksBoard, moved: OwnTaskCard): MyTasksBoard => ({
      ...board,
      cards: board.cards.map((item) => (item.id === moved.id ? moved : item)),
    });
    this.save(
      (token) => this.api.moveCard(token, card.id, columnId),
      (board, { card }) => updateCard(board, card),
      {
        optimistic: updateCard(board, { ...card, columnId }),
        message: `Przeniesiono zadanie do: ${target.name}.`,
        afterSave: restoreFocus
          ? () =>
              afterNextRender(
                () => this.document.getElementById(`my-tasks-move-${card.id}`)?.focus(),
                { injector: this.injector },
              )
          : undefined,
      },
    );
  }

  private setCompletedColumn(columnId: string | null) {
    this.save(
      (token) => this.api.setCompletedColumn(token, columnId),
      (board, { completedColumnId }) => ({ ...board, completedColumnId }),
      { message: columnId ? 'Ustawiono kolumnę ukończonych.' : 'Usunięto oznaczenie ukończenia.' },
    );
  }

  private deleteColumn(id: string) {
    this.save(
      (token) => this.api.deleteColumn(token, id),
      (board, { completedColumnId }) => ({
        ...board,
        completedColumnId,
        columns: board.columns.filter((column) => column.id !== id),
      }),
      {
        message: 'Usunięto kolumnę.',
        afterSave: () => {
          const panel = this.taskPanel();
          if (panel?.kind === 'create' && panel.columnId === id) this.closeTaskPanel();
        },
      },
    );
  }

  private save<T>(
    send: (token: string) => Observable<T>,
    apply: (board: MyTasksBoard, response: T) => MyTasksBoard,
    options: {
      optimistic?: MyTasksBoard;
      message: string;
      afterSave?: (response: T) => void;
      errorTarget?: WritableSignal<string>;
      reloadOnConflict?: boolean;
    },
  ) {
    const token = this.token();
    const confirmed = this.board();
    if (!token || !confirmed || this.busy() || !this.isCurrent(token)) return;
    this.saving.set(true);
    const errorTarget = options.errorTarget ?? this.error;
    errorTarget.set('');
    this.announcement.set('');
    if (options.optimistic) this.board.set(options.optimistic);
    const previousBoard = options.optimistic ?? confirmed;

    send(token)
      .pipe(takeUntil(this.accountChanged), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isCurrent(token)) return;
          this.board.set(this.keepRecentlySavedTitles(apply(confirmed, response), previousBoard));
          this.saving.set(false);
          this.announcement.set(options.message);
          options.afterSave?.(response);
          this.refreshCompletedCard();
        },
        error: (error: unknown) => {
          if (!this.isCurrent(token)) return;
          this.board.set(this.keepRecentlySavedTitles(confirmed, previousBoard));
          this.saving.set(false);
          this.handleError(
            error,
            'Nie udało się potwierdzić zapisu. Odśwież tablicę i sprawdź wynik.',
            errorTarget,
          );
          if (
            options.reloadOnConflict &&
            error instanceof HttpErrorResponse &&
            error.status === 409
          ) {
            this.load(true);
            if (this.archiveView()) this.loadArchive();
          }
          this.refreshCompletedCard();
        },
      });
  }

  private keepRecentlySavedTitles(board: MyTasksBoard, previous: MyTasksBoard | null) {
    const current = this.board();
    if (!current || !previous || current === previous) return board;

    // The sidebar can confirm a title while a board request is in flight.
    const previousTitles = new Map(previous.cards.map(({ id, title }) => [id, title]));
    const updatedTitles = new Map(
      current.cards
        .filter(({ id, title }) => previousTitles.has(id) && previousTitles.get(id) !== title)
        .map(({ id, title }) => [id, title]),
    );
    if (!updatedTitles.size) return board;
    return {
      ...board,
      cards: board.cards.map((card) => ({
        ...card,
        title: updatedTitles.get(card.id) ?? card.title,
      })),
    };
  }

  private handleError(error: unknown, fallback: string, target = this.error) {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        this.auth.logout();
        return;
      }
      if (typeof error.error?.error === 'string') {
        target.set(error.error.error);
        return;
      }
    }
    target.set(fallback);
  }
}
