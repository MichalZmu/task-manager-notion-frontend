import { InfoTooltipComponent } from '../../components/info-tooltip/info-tooltip.component';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  effect,
  DestroyRef,
  inject,
  Injector,
  signal,
  viewChild,
  input,
  untracked,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, finalize, map, of, startWith, Subject, switchMap, takeUntil } from 'rxjs';
import { ButtonComponent } from '../../components/button/button.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { UserService } from '../../services/user.service';
import { HabiticaTodoFormComponent } from '../../components/habitica-todo-form/habitica-todo-form.component';
import { TaskListComponent, TaskListItem } from '../../components/task-list/task-list.component';
import {
  TaskDetailsComponent,
  TaskDetailsItem,
} from '../../components/task-details/task-details.component';
import {
  HABITICA_DIFFICULTIES,
  HabiticaTask,
  HabiticaTaskQueryType,
  HabiticaTodoInput,
  HabiticaTodoOptions,
} from '../../models/habitica.model';
import { ProductivityService } from '../../services/productivity.service';
import { warsawDate } from '../../utils/habitica-date';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DayPlanService } from '../../services/day-plan.service';
import { AuthService } from '../../services/auth.service';
import { MyTasksBoard, MyTasksService } from '../../services/my-tasks.service';

interface ViewState {
  data: HabiticaTask[];
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-habitica-tasks',
  imports: [
    TaskListComponent,
    TaskDetailsComponent,
    HabiticaTodoFormComponent,
    ButtonComponent,
    InfoTooltipComponent,
    FormFieldComponent,
    RouterLink,
  ],
  templateUrl: './habitica-tasks.component.html',
  styleUrl: './habitica-tasks.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HabiticaTasksComponent {
  private router = inject(Router);
  private habiticaTasksService = inject(HabticiaTasksService);
  private readonly userService = inject(UserService);
  private readonly injector = inject(Injector);
  readonly productivity = inject(ProductivityService);
  readonly dayPlan = inject(DayPlanService);
  readonly dayPlanPage = inject(ActivatedRoute).snapshot.data['dayPlan'] === true;
  readonly preview = input(false);
  private readonly ownTasks = inject(MyTasksService);
  private readonly auth = inject(AuthService);
  private readonly refreshOwn = new Subject<void>();
  readonly ownCompleting = signal<string | null>(null);
  readonly ownCompletionError = signal('');
  private destroyRef = inject(DestroyRef);
  private refresh = new Subject<void>();
  private refreshToday = new Subject<void>();
  private readonly todoClosed = new Subject<void>();
  private readonly addTodoTrigger = viewChild<unknown, ElementRef<HTMLButtonElement>>('addTodo', {
    read: ElementRef,
  });
  protected readonly todoOpen = signal(false);
  protected readonly todoOptions = signal<HabiticaTodoOptions | null>(null);
  protected readonly todoOptionsLoading = signal(false);
  protected readonly todoOptionsError = signal('');
  protected readonly todoSaving = signal(false);
  protected readonly todoProblem = signal<{ message: string; unconfirmed: boolean } | null>(null);
  protected readonly todoNotice = signal('');
  todayMode = signal(false);
  tagId = signal<string | null>(null);
  sort = signal<'original' | 'date' | 'difficulty'>('original');
  protected readonly sortOptions = [
    { value: 'original', label: 'Kolejność oryginalna' },
    { value: 'date', label: 'Termin rosnąco' },
    { value: 'difficulty', label: 'Trudność malejąco' },
  ];
  private viewVersion = 0;
  private filters: Record<
    HabiticaTaskQueryType,
    { query: string; due: boolean; status: 'all' | 'open' | 'done' }
  > = {
    todos: { query: '', due: false, status: 'all' },
    dailys: { query: '', due: true, status: 'all' },
  };
  activeType = signal<HabiticaTaskQueryType>('todos');
  private difficultyOverrides = signal<ReadonlyMap<string, number>>(new Map());
  private completionOverrides = signal<ReadonlyMap<string, boolean>>(new Map());

  query = signal('');
  onlyDue = signal(false);
  onlyCompleted = signal<'all' | 'open' | 'done'>('all');
  completingIds = signal<ReadonlySet<string>>(new Set());
  completionErrors = signal<Record<string, string>>({});
  completionNotice = signal('');
  difficultyPendingIds = signal<ReadonlySet<string>>(new Set());
  difficultyErrors = signal<Record<string, string>>({});
  lastCompletedTask = signal<HabiticaTask | null>(null);
  selectedTaskId = signal<string | null>(null);
  private detailsTrigger: HTMLElement | null = null;
  selectedTask = computed<TaskDetailsItem | null>(() => {
    const id = this.selectedTaskId();
    const task = id ? this.findTask(id) : undefined;
    return task ? { ...this.toListItem(task), notes: task.notes ?? '' } : null;
  });

  openTaskDetails(id: string) {
    if (!this.findTask(id)) return;
    this.detailsTrigger = document.activeElement as HTMLElement | null;
    this.selectedTaskId.set(id);
  }

  closeTaskDetails() {
    this.selectedTaskId.set(null);
  }

  restoreDetailsFocus() {
    const target = this.detailsTrigger?.isConnected
      ? this.detailsTrigger
      : document.getElementById('habitica-task-panel');
    target?.focus();
    this.detailsTrigger = null;
  }

  protected openTodo() {
    if (this.todoOpen()) return;
    this.todoNotice.set('');
    this.todoOpen.set(true);
    this.loadTodoOptions();
  }

  protected loadTodoOptions() {
    if (!this.todoOpen() || this.todoOptionsLoading() || this.todoSaving()) return;
    this.todoOptionsLoading.set(true);
    this.todoOptionsError.set('');
    this.todoOptions.set(null);
    this.habiticaTasksService
      .getTodoOptions()
      .pipe(
        takeUntil(this.todoClosed),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.todoOptionsLoading.set(false)),
      )
      .subscribe({
        next: (options) => {
          this.todoOptions.set(options);
          if (!this.todoProblem()?.unconfirmed) this.todoProblem.set(null);
        },
        error: (error: unknown) => {
          this.todoOptionsError.set(
            this.todoErrorMessage(error, 'Nie udało się pobrać opcji To Do.'),
          );
        },
      });
  }

  protected closeTodo(restoreFocus = true) {
    if (!this.todoOpen()) return;
    this.todoOpen.set(false);
    this.todoClosed.next();
    this.todoOptions.set(null);
    this.todoOptionsError.set('');
    this.todoProblem.set(null);
    if (restoreFocus) {
      afterNextRender(() => this.addTodoTrigger()?.nativeElement.focus(), {
        injector: this.injector,
      });
    }
  }

  protected saveTodo(input: HabiticaTodoInput) {
    if (!this.todoOpen() || this.todoSaving() || this.todoOptionsLoading() || !this.todoOptions())
      return;
    this.todoSaving.set(true);
    this.todoProblem.set(null);
    this.habiticaTasksService
      .createTodo(input)
      .pipe(
        takeUntil(this.todoClosed),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.todoSaving.set(false)),
      )
      .subscribe({
        next: () => {
          this.closeTodo();
          this.todoNotice.set('Dodano To Do w Habitice.');
          this.refresh.next();
        },
        error: (error: unknown) => {
          const unconfirmed =
            !(error instanceof HttpErrorResponse) ||
            error.status === 0 ||
            error.error?.code === 'todo_unconfirmed' ||
            (error.status >= 500 && typeof error.error?.error !== 'string');
          this.todoProblem.set({
            unconfirmed,
            message: unconfirmed
              ? 'Nie udało się potwierdzić zapisu. Sprawdź listę To Do przed ponowieniem.'
              : this.todoErrorMessage(error, 'Nie udało się zapisać To Do. Spróbuj ponownie.'),
          });
        },
      });
  }

  private todoErrorMessage(error: unknown, fallback: string) {
    return error instanceof HttpErrorResponse && typeof error.error?.error === 'string'
      ? error.error.error
      : fallback;
  }

  constructor() {
    this.dayPlan.load();
    if (this.dayPlanPage) {
      this.selectToday();
      this.ownTasks.focusChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((change) => {
        if (change.completed && this.auth.getToken() === change.token) this.refreshOwn.next();
      });
      effect(() => {
        this.dayPlan.habiticaConfigured();
        untracked(() => this.refreshToday.next());
      });
    }
    effect(() => {
      const preferences = this.productivity.preferences()[this.activeType()];
      this.onlyDue.set(preferences.due);
      this.onlyCompleted.set(preferences.status);
      this.tagId.set(preferences.tagId);
      this.sort.set(preferences.sort ?? 'original');
    });
    effect(() => {
      if (this.dayPlanPage) return;
      const tags = this.availableTags();
      const id = this.tagId();
      if (
        id &&
        !this.tasksState().loading &&
        !this.tasksState().error &&
        !tags.some((tag) => tag.id === id)
      ) {
        this.setTag(null);
      }
    });
    this.productivity.accountChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.closeTodo(false);
      this.todoNotice.set('');
      this.habiticaTasksService.refreshTasks();
      this.completionOverrides.set(new Map());
      this.difficultyOverrides.set(new Map());
      this.completingIds.set(new Set());
      this.difficultyPendingIds.set(new Set());
      this.query.set('');
      this.filters.todos.query = '';
      this.filters.dailys.query = '';
      this.resetViewFeedback();
      this.refresh.next();
      if (this.dayPlanPage) {
        this.ownCompleting.set(null);
        this.ownCompletionError.set('');
        this.refreshOwn.next();
      } else this.refreshToday.next();
    });
    this.userService.integrationChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.closeTodo(false);
      this.todoNotice.set('');
      this.habiticaTasksService.refreshTasks();
      if (this.todayMode()) this.refreshToday.next();
      else this.refresh.next();
    });
    this.habiticaTasksService.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((change) => {
        if ('completed' in change)
          this.completionOverrides.update((states) =>
            new Map(states).set(change.id, change.completed),
          );
        if ('priority' in change)
          this.difficultyOverrides.update((states) =>
            new Map(states).set(change.id, change.priority),
          );
      });
  }

  private todaySource(type: HabiticaTaskQueryType) {
    return this.refreshToday.pipe(
      switchMap(() =>
        this.dayPlan.habiticaConfigured() !== true
          ? of<ViewState>({ data: [], loading: false, error: null })
          : this.habiticaTasksService.getTasks([], [], type).pipe(
              map((data) => ({ data: data ?? [], loading: false, error: null }) as ViewState),
              catchError(() =>
                of<ViewState>({
                  data: [],
                  loading: false,
                  error: `Nie udało się pobrać ${type === 'todos' ? 'To Do' : 'Daily'}.`,
                }),
              ),
              startWith<ViewState>({ data: [], loading: true, error: null }),
            ),
      ),
    );
  }
  todayTodos = toSignal(this.todaySource('todos'), {
    initialValue: { data: [], loading: false, error: null } as ViewState,
  });
  todayDailys = toSignal(this.todaySource('dailys'), {
    initialValue: { data: [], loading: false, error: null } as ViewState,
  });
  readonly ownState = toSignal(
    this.refreshOwn.pipe(
      switchMap(() => {
        const token = this.auth.getToken();
        if (!token) return of({ board: null, loading: false, error: '' });
        return this.ownTasks.load(token).pipe(
          map(({ board }) => ({ board, loading: false, error: '' })),
          catchError(() =>
            of({ board: null, loading: false, error: 'Nie udało się wczytać własnych zadań.' }),
          ),
          startWith({ board: null, loading: true, error: '' }),
        );
      }),
    ),
    {
      initialValue: { board: null, loading: false, error: '' } as {
        board: MyTasksBoard | null;
        loading: boolean;
        error: string;
      },
    },
  );
  viewLoading = computed(() =>
    this.todayMode()
      ? this.todayTodos().loading ||
        this.todayDailys().loading ||
        this.ownState().loading ||
        this.dayPlan.loading()
      : this.tasksState().loading,
  );

  readonly priorityRows = computed(() => {
    const habitica = new Map(this.todayTodos().data.map((task) => [task.id, task]));
    const own = new Map(this.ownState().board?.cards.map((card) => [card.id, card]) ?? []);
    return this.dayPlan.priorities().map((priority) => {
      const task = priority.source === 'habitica' ? habitica.get(priority.id) : undefined;
      return {
        priority,
        habitica: task
          ? { ...this.toListItem(this.withOverrides(task)), scheduleLabel: 'Habitica' }
          : null,
        own: priority.source === 'own' ? own.get(priority.id) : undefined,
      };
    });
  });

  readonly ownFocusDisabled = computed(
    () =>
      this.ownState().loading ||
      this.productivity.hasActiveSession() ||
      this.productivity.focusPending() ||
      this.productivity.focusLoading() ||
      !this.productivity.focusConfirmed(),
  );

  focusOwn(id: string) {
    const board = this.ownState().board;
    const card = board?.cards.find((item) => item.id === id);
    if (card && card.columnId !== board?.completedColumnId && !this.ownFocusDisabled()) {
      this.productivity.start({ id, type: 'own' });
    }
  }

  completeOwn(id: string) {
    const token = this.auth.getToken();
    if (!token || this.ownCompleting() || !this.ownState().board?.completedColumnId) return;
    this.ownCompleting.set(id);
    this.ownCompletionError.set('');
    this.ownTasks
      .completeCard(token, id)
      .pipe(
        takeUntil(this.productivity.accountChanged$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.ownCompleting.set(null)),
      )
      .subscribe({
        next: ({ card }) => {
          if (this.auth.getToken() !== token) return;
          this.completionNotice.set('Ukończono zadanie: ' + card.title);
        },
        error: (error) => {
          if (this.auth.getToken() !== token) return;
          this.ownCompletionError.set(
            typeof error.error?.error === 'string'
              ? error.error.error
              : 'Nie udało się ukończyć zadania.',
          );
          this.refreshOwn.next();
        },
      });
  }

  private withOverrides(task: HabiticaTask): HabiticaTask {
    return {
      ...task,
      completed: this.completionOverrides().get(task.id) ?? !!task.completed,
      priority: this.difficultyOverrides().get(task.id) ?? task.priority,
    };
  }

  todaySections = computed(() => {
    const todos = this.todayTodos().data.map((task) => this.withOverrides(task));
    const dailys = this.todayDailys().data.map((task) => this.withOverrides(task));
    const today = warsawDate()!;
    return [
      {
        key: 'daily',
        title: 'Daily na dziś',
        empty: 'Brak Daily na bieżący dzień Habitiki.',
        state: this.todayDailys(),
        tasks: dailys.filter((task) => task.isDue === true),
      },
      {
        key: 'today',
        title: 'To Do na dziś',
        empty: 'Brak To Do z dzisiejszym terminem.',
        state: this.todayTodos(),
        tasks: todos.filter((task) => warsawDate(task.date ?? '') === today),
      },
      {
        key: 'overdue',
        title: 'Zaległe To Do',
        empty: 'Brak zaległych To Do.',
        state: this.todayTodos(),
        tasks: todos.filter(
          (task) =>
            !task.completed && !!warsawDate(task.date ?? '') && warsawDate(task.date!)! < today,
        ),
      },
      {
        key: 'unknown',
        title: 'Daily z nieznanym harmonogramem',
        empty: '',
        state: this.todayDailys(),
        tasks: dailys.filter((task) => task.isDue !== true && task.isDue !== false),
      },
    ].map((section) => ({ ...section, items: section.tasks.map((task) => this.toListItem(task)) }));
  });

  availableTags = computed(() => {
    const tags = new Map<string, string>();
    for (const task of this.tasksState().data) {
      for (const tag of task.tagLabels ?? []) tags.set(tag.id, tag.name);
      // Compatibility with older API responses; the ID still identifies the filter.
      if (!task.tagLabels)
        task.tags.forEach((id, index) => tags.set(id, task.tagNames?.[index] ?? id));
    }
    const values = [...tags].map(([id, name]) => ({ id, name }));
    return values.map((tag) => ({
      ...tag,
      label:
        values.filter((other) => other.name === tag.name).length > 1
          ? `${tag.name} (${tag.id})`
          : tag.name,
    }));
  });
  selectedTagLabel = computed(
    () => this.availableTags().find((tag) => tag.id === this.tagId())?.label ?? 'wszystkie',
  );

  tasksState = toSignal(
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => {
        if (this.dayPlanPage) return of<ViewState>({ data: [], loading: false, error: null });
        const type = this.activeType();
        this.completionOverrides.set(new Map());
        this.difficultyOverrides.set(new Map());
        return this.habiticaTasksService.getTasks([], [], type).pipe(
          map((data): ViewState => {
            return { data: data ?? [], loading: false, error: null };
          }),
          catchError(() =>
            of<ViewState>({
              data: [],
              loading: false,
              error:
                type === 'dailys'
                  ? 'Nie udało się pobrać Daily z Habitica.'
                  : 'Nie udało się pobrać zadań z Habitica.',
            }),
          ),
          startWith<ViewState>({ data: [], loading: true, error: null }),
        );
      }),
    ),
    { initialValue: { data: [], loading: true, error: null } satisfies ViewState },
  );

  filteredTasks = computed(() => {
    const phrase = this.query().trim().toLowerCase();
    return this.tasksState()
      .data.map((task) => this.withOverrides(task))
      .filter((task) => {
        const matchesQuery =
          !phrase ||
          task.text.toLowerCase().includes(phrase) ||
          (task.notes ?? '').toLowerCase().includes(phrase);
        const matchesDue =
          !this.onlyDue() ||
          (task.type === 'daily'
            ? task.isDue === true
            : warsawDate(task.date ?? '') === warsawDate());
        const matchesCompleted =
          this.onlyCompleted() === 'all' ||
          (this.onlyCompleted() === 'open' ? !task.completed : task.completed);
        return (
          matchesQuery &&
          matchesDue &&
          matchesCompleted &&
          (!this.tagId() || task.tags.includes(this.tagId()!))
        );
      })
      .sort((left, right) => {
        if (this.activeType() !== 'todos') return 0;
        if (this.sort() === 'difficulty') return (right.priority ?? 0) - (left.priority ?? 0);
        if (this.sort() !== 'date') return 0;
        const a = warsawDate(left.date ?? '');
        const b = warsawDate(right.date ?? '');
        return a && b ? a.localeCompare(b) : a ? -1 : b ? 1 : 0;
      });
  });

  listItems = computed<TaskListItem[]>(() =>
    this.filteredTasks().map((task) => this.toListItem(task)),
  );

  private toListItem(task: HabiticaTask): TaskListItem {
    const pinned = this.dayPlan.isPinned('habitica', task.id);
    return {
      id: task.id,
      name: task.text,
      createdAt:
        task.createdAt && Number.isFinite(Date.parse(task.createdAt)) ? task.createdAt : null,
      date:
        task.type === 'todo' && task.date && Number.isFinite(Date.parse(task.date))
          ? task.date
          : null,
      hideDates: task.type === 'daily',
      difficultyReadonly: task.type === 'daily',
      completionDisabledReason: this.completionDisabledReason(task),
      scheduleLabel:
        task.type === 'daily'
          ? task.isDue === true
            ? 'Na dziś'
            : task.isDue === false
              ? 'Nie przypada na bieżący dzień Habitiki'
              : 'Habitica nie podała, czy zadanie przypada na dziś'
          : undefined,
      tags: task.tagNames ?? [],
      difficulty: this.getDifficulty(task.priority),
      completed: !!task.completed,
      typeLabel: task.type === 'daily' ? 'Daily' : 'To Do',
      pinned,
      pinDisabled: this.dayPlan.disabled('habitica', task.id),
      focusDisabled:
        this.productivity.hasActiveSession() ||
        this.productivity.focusPending() ||
        !this.productivity.focusConfirmed(),
    };
  }

  pinTask(id: string) {
    if (this.findTask(id)?.type === 'todo') this.dayPlan.toggle('habitica', id);
  }

  focusTask(id: string) {
    const task = this.findTask(id);
    if (
      task &&
      !task.completed &&
      !this.completionDisabledReason(task) &&
      (task.type === 'todo' || task.type === 'daily')
    ) {
      this.productivity.start({ id, type: task.type });
    }
  }

  showFocusTime(id: string) {
    const task = this.findTask(id);
    if (task && (task.type === 'todo' || task.type === 'daily')) {
      void this.router.navigate(['/statistics'], {
        queryParams: { taskId: task.id, taskType: task.type },
      });
    }
  }

  private findTask(id: string) {
    const task = (
      this.todayMode()
        ? [...this.todayTodos().data, ...this.todayDailys().data]
        : this.tasksState().data
    ).find((task) => task.id === id);
    return task ? this.withOverrides(task) : undefined;
  }

  selectToday() {
    this.completionOverrides.set(new Map());
    this.difficultyOverrides.set(new Map());
    this.todayMode.set(true);
    this.resetViewFeedback();
    this.habiticaTasksService.refreshTasks();
    if (this.dayPlanPage) this.refreshOwn.next();
    else this.refreshToday.next();
  }

  setTag(tagId: string | null) {
    this.tagId.set(tagId);
    this.productivity.patchPreferences({ [this.activeType()]: { tagId } });
  }

  setSort(sort: 'original' | 'date' | 'difficulty') {
    this.sort.set(sort);
    this.productivity.patchPreferences({ todos: { sort } });
  }

  clearFilters() {
    this.query.set('');
    this.productivity.patchPreferences({
      [this.activeType()]: {
        status: 'all',
        due: this.activeType() === 'dailys',
        tagId: null,
        ...(this.activeType() === 'todos' ? { sort: 'original' } : {}),
      },
    });
  }

  setDue(due: boolean) {
    this.onlyDue.set(due);
    this.productivity.patchPreferences({ [this.activeType()]: { due } });
  }

  emptyMessage = computed(() => {
    if (!this.tasksState().data.length) {
      return this.activeType() === 'dailys'
        ? 'Nie masz jeszcze Daily w Habitica.'
        : 'Brak zadań do wyświetlenia.';
    }
    return this.activeType() === 'dailys' &&
      this.onlyDue() &&
      !this.query() &&
      !this.tagId() &&
      this.onlyCompleted() === 'all'
      ? 'Brak Daily przypadających na bieżący dzień Habitiki.'
      : 'Brak zadań pasujących do wybranych filtrów.';
  });

  private completionDisabledReason(task: HabiticaTask): string | undefined {
    if (task.type !== 'daily') return undefined;
    if (task.unsupportedGroupTask)
      return 'Zadanie grupowe — wykonanie i cofanie obsłuż w Habitica.';
    if (task.isDue !== true)
      return 'Wykonanie i cofanie dostępne tylko dla Daily potwierdzonych na dziś.';
    return undefined;
  }

  selectType(type: HabiticaTaskQueryType) {
    if (type === this.activeType() && !this.todayMode()) return;
    this.todayMode.set(false);
    this.filters[this.activeType()] = {
      query: this.query(),
      due: this.onlyDue(),
      status: this.onlyCompleted(),
    };
    this.activeType.set(type);
    const filters = this.filters[type];
    this.query.set(filters.query);
    const preferences = this.productivity.preferences()[type];
    this.onlyDue.set(preferences.due);
    this.onlyCompleted.set(preferences.status);
    this.tagId.set(preferences.tagId);
    this.sort.set(preferences.sort ?? 'original');
    // Entering Daily always reads Habitica's current day, even after an earlier visit.
    if (type === 'dailys') this.habiticaTasksService.refreshTasks();
    this.resetViewFeedback();
    this.refresh.next();
  }

  onTabKeydown(event: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const modes = this.preview()
      ? (['todos', 'dailys', 'today'] as const)
      : (['todos', 'dailys'] as const);
    const current = this.todayMode() ? 2 : this.activeType() === 'todos' ? 0 : 1;
    const index =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? modes.length - 1
          : (current + (event.key === 'ArrowLeft' ? modes.length - 1 : 1)) % modes.length;
    const type = modes[index];
    if (type === 'today') this.selectToday();
    else this.selectType(type);
    const tabs = (event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    tabs[index]?.focus();
  }

  private resetViewFeedback() {
    this.closeTaskDetails();
    this.viewVersion++;
    this.lastCompletedTask.set(null);
    this.completionNotice.set('');
    this.completionErrors.set({});
    this.difficultyErrors.set({});
  }

  private getDifficulty(priority: number | undefined): number | null {
    return HABITICA_DIFFICULTIES.find((item) => item.priority === priority)?.level ?? null;
  }

  updateQuery(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  toggleDueFilter() {
    this.setDue(!this.onlyDue());
  }

  setCompletionFilter(filter: 'all' | 'open' | 'done') {
    this.onlyCompleted.set(filter);
    this.productivity.patchPreferences({ [this.activeType()]: { status: filter } });
  }

  retryLoad() {
    if (
      (this.todayMode()
        ? this.todayTodos().loading || this.todayDailys().loading
        : this.tasksState().loading) ||
      this.completingIds().size > 0 ||
      this.difficultyPendingIds().size > 0
    )
      return;
    this.habiticaTasksService.refreshTasks();
    this.resetViewFeedback();
    this.completionOverrides.set(new Map());
    this.difficultyOverrides.set(new Map());
    if (this.todayMode()) {
      this.dayPlan.load();
      this.refreshToday.next();
      if (this.dayPlanPage) this.refreshOwn.next();
    } else this.refresh.next();
  }

  changeDifficulty({ id, difficulty }: { id: string; difficulty: number }) {
    const task = this.findTask(id);
    if (
      !task ||
      task.type !== 'todo' ||
      this.completingIds().has(id) ||
      this.difficultyPendingIds().has(id) ||
      !Number.isInteger(difficulty) ||
      difficulty < 1 ||
      difficulty > 4
    )
      return;
    const priority = HABITICA_DIFFICULTIES[difficulty - 1].priority;
    if (task.priority === priority) return;

    const version = this.viewVersion;
    this.difficultyPendingIds.update((ids) => new Set([...ids, id]));
    this.difficultyErrors.update((errors) => {
      const next = { ...errors };
      delete next[id];
      return next;
    });
    this.habiticaTasksService
      .updateTaskDifficulty(id, priority)
      .pipe(
        takeUntil(this.productivity.accountChanged$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() =>
          this.difficultyPendingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(id);
            return next;
          }),
        ),
      )
      .subscribe({
        next: (result) => {
          if (version !== this.viewVersion) return;
          this.difficultyOverrides.update((states) => new Map(states).set(id, result.priority));
        },
        error: () => {
          if (version !== this.viewVersion) return;
          this.difficultyErrors.update((errors) => ({
            ...errors,
            [id]: 'Nie udało się zmienić trudności. Wybierz poziom ponownie, aby spróbować jeszcze raz.',
          }));
        },
      });
  }

  completeTask(taskId: string) {
    this.setTaskCompletion(taskId, true);
  }

  reopenTask(taskId: string) {
    this.setTaskCompletion(taskId, false);
  }

  private setTaskCompletion(taskId: string, completed: boolean) {
    const task =
      this.findTask(taskId) ??
      (this.lastCompletedTask()?.id === taskId ? this.lastCompletedTask() : null);
    if (
      !task ||
      (this.todayMode()
        ? task.type === 'daily'
          ? this.todayDailys().loading
          : this.todayTodos().loading
        : this.tasksState().loading) ||
      this.completionDisabledReason(task) ||
      this.completingIds().has(taskId) ||
      this.difficultyPendingIds().has(taskId)
    )
      return;
    const version = this.viewVersion;
    const currentCompletion = this.completionOverrides().get(taskId) ?? !!task.completed;
    if (currentCompletion === completed) return;

    this.completingIds.update((ids) => new Set([...ids, taskId]));
    this.completionErrors.update((errors) => {
      const next = { ...errors };
      delete next[taskId];
      return next;
    });
    this.completionNotice.set('');

    const request = completed
      ? this.habiticaTasksService.completeTask(taskId)
      : this.habiticaTasksService.reopenTask(taskId);
    request
      .pipe(
        takeUntil(this.productivity.accountChanged$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() =>
          this.completingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(taskId);
            return next;
          }),
        ),
      )
      .subscribe({
        next: (result) => {
          if (version !== this.viewVersion) return;
          this.completionOverrides.update((states) =>
            new Map(states).set(taskId, result.completed),
          );
          if (completed) {
            this.lastCompletedTask.set(task);
          } else if (this.lastCompletedTask()?.id === taskId) {
            this.lastCompletedTask.set(null);
          }
          this.completionNotice.set(
            (completed ? 'Ukończono zadanie: ' : 'Przywrócono zadanie do otwartych: ') + task.text,
          );
        },
        error: () => {
          if (version !== this.viewVersion) return;
          this.completionErrors.update((errors) => ({
            ...errors,
            [taskId]: completed
              ? 'Nie udało się ukończyć zadania. Spróbuj ponownie.'
              : 'Nie udało się cofnąć ukończenia zadania. Spróbuj ponownie.',
          }));
        },
      });
  }
}
