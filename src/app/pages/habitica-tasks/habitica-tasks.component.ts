import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, finalize, map, of, startWith, Subject, switchMap } from 'rxjs';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { TaskListComponent, TaskListItem } from '../../components/task-list/task-list.component';
import { HabiticaTask, HabiticaTaskQueryType } from '../../models/habitica.model';

interface ViewState {
  data: HabiticaTask[];
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-habitica-tasks',
  imports: [TaskListComponent],
  templateUrl: './habitica-tasks.component.html',
  styleUrl: './habitica-tasks.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HabiticaTasksComponent {
  private habiticaTasksService = inject(HabticiaTasksService);
  private destroyRef = inject(DestroyRef);
  private refresh = new Subject<void>();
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

  tasksState = toSignal(
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => {
        const type = this.activeType();
        return this.habiticaTasksService.getTasks([], [], type).pipe(
          map((data): ViewState => {
            this.completionOverrides.set(new Map());
            this.difficultyOverrides.set(new Map());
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
      .data.map((task) => ({
        ...task,
        completed: this.completionOverrides().get(task.id) ?? !!task.completed,
        priority: this.difficultyOverrides().get(task.id) ?? task.priority,
      }))
      .filter((task) => {
        const matchesQuery =
          !phrase ||
          task.text.toLowerCase().includes(phrase) ||
          (task.notes ?? '').toLowerCase().includes(phrase);
        const matchesDue = !this.onlyDue() || task.isDue === true;
        const matchesCompleted =
          this.onlyCompleted() === 'all' ||
          (this.onlyCompleted() === 'open' ? !task.completed : task.completed);
        return matchesQuery && matchesDue && matchesCompleted;
      });
  });

  listItems = computed<TaskListItem[]>(() =>
    this.filteredTasks().map((task) => ({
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
      completed: task.completed,
    })),
  );

  emptyMessage = computed(() => {
    if (!this.tasksState().data.length) {
      return this.activeType() === 'dailys'
        ? 'Nie masz jeszcze Daily w Habitica.'
        : 'Brak zadań do wyświetlenia.';
    }
    return this.activeType() === 'dailys' &&
      this.onlyDue() &&
      !this.query() &&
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
    if (type === this.activeType()) return;
    this.filters[this.activeType()] = {
      query: this.query(),
      due: this.onlyDue(),
      status: this.onlyCompleted(),
    };
    this.activeType.set(type);
    const filters = this.filters[type];
    this.query.set(filters.query);
    this.onlyDue.set(filters.due);
    this.onlyCompleted.set(filters.status);
    // Entering Daily always reads Habitica's current day, even after an earlier visit.
    if (type === 'dailys') this.habiticaTasksService.refreshTasks();
    this.resetViewFeedback();
    this.refresh.next();
  }

  onTabKeydown(event: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const type =
      event.key === 'Home'
        ? 'todos'
        : event.key === 'End'
          ? 'dailys'
          : this.activeType() === 'todos'
            ? 'dailys'
            : 'todos';
    this.selectType(type);
    const tabs = (event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    tabs[type === 'todos' ? 0 : 1]?.focus();
  }

  private resetViewFeedback() {
    this.viewVersion++;
    this.lastCompletedTask.set(null);
    this.completionNotice.set('');
    this.completionErrors.set({});
    this.difficultyErrors.set({});
  }

  private getDifficulty(priority: number | undefined): number | null {
    switch (priority) {
      case 0.1:
        return 1;
      case 1:
        return 2;
      case 1.5:
        return 3;
      case 2:
        return 4;
      default:
        return null;
    }
  }

  updateQuery(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  toggleDueFilter() {
    this.onlyDue.update((value) => !value);
  }

  setCompletionFilter(filter: 'all' | 'open' | 'done') {
    this.onlyCompleted.set(filter);
  }

  retryLoad() {
    if (
      this.tasksState().loading ||
      this.completingIds().size > 0 ||
      this.difficultyPendingIds().size > 0
    )
      return;
    this.habiticaTasksService.refreshTasks();
    this.resetViewFeedback();
    this.refresh.next();
  }

  changeDifficulty({ id, difficulty }: { id: string; difficulty: number }) {
    const task = this.filteredTasks().find((task) => task.id === id);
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
    const priority = [0.1, 1, 1.5, 2][difficulty - 1];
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
            [id]: 'Nie udało się zmienić trudności. Kliknij gwiazdkę, aby spróbować ponownie.',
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
      this.tasksState().data.find((item) => item.id === taskId) ??
      (this.lastCompletedTask()?.id === taskId ? this.lastCompletedTask() : null);
    if (
      !task ||
      this.tasksState().loading ||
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
