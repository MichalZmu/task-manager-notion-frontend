import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { map, of, startWith, Subject, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { NotionPage } from '../../models/notion-page.model';
import { HabiticaTask } from '../../models/habitica.model';
import { HabiticaHistoryItemDto } from '../../interfaces/habitica-history.interface';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { ProductivityGoals, UserService } from '../../services/user.service';
import { isAppModuleEnabled } from '../../config/app-modules.config';
import { ProductivityService } from '../../services/productivity.service';
import { RouterLink } from '@angular/router';

interface ResourceState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

interface DashboardMetric {
  label: string;
  value: string;
  hint: string;
  tone: 'amber' | 'blue' | 'green' | 'slate';
}

interface GoalProgressCard {
  id: string;
  label: string;
  current: number | null;
  target: number | null;
  unit: string;
  progress: number;
  deltaText: string;
  status: 'ahead' | 'behind' | 'idle' | 'untracked';
  tracked: boolean;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private notionTasksService = inject(NotionTasksService);
  private habiticaTasksService = inject(HabticiaTasksService);
  private habiticaHistoryService = inject(HabiticaHistoryService);
  private userService = inject(UserService);
  readonly productivity = inject(ProductivityService);
  private destroyRef = inject(DestroyRef);
  private refresh$ = new Subject<void>();
  readonly isNotionEnabled = isAppModuleEnabled('notion');

  constructor() {
    this.productivity.refresh();
    this.habiticaTasksService.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh$.next());
    this.productivity.accountChanged$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh$.next());
    const resume = () => {
      if (!document.hidden) this.refresh$.next();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    this.destroyRef.onDestroy(() => {
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
    });
  }

  retryGoals() {
    this.refresh$.next();
  }

  formatSessionTime(value: string) {
    return new Intl.DateTimeFormat('pl-PL', {
      timeZone: 'Europe/Warsaw',
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value));
  }
  formatDuration(seconds: number) {
    return `${Math.floor(seconds / 60)} min ${Math.floor(seconds % 60)} s`;
  }

  notionState = toSignal(
    this.isNotionEnabled
      ? this.notionTasksService.getTasks([], [], []).pipe(
          map((data) => ({ data: data ?? [], loading: false, error: null })),
          catchError(() =>
            of({
              data: [] as NotionPage[],
              loading: false,
              error: 'Nie udalo sie pobrac zadan z Notion.',
            }),
          ),
          startWith({
            data: [] as NotionPage[],
            loading: true,
            error: null,
          }),
        )
      : of({
          data: [] as NotionPage[],
          loading: false,
          error: null,
        }),
    {
      initialValue: {
        data: [] as NotionPage[],
        loading: this.isNotionEnabled,
        error: null,
      } satisfies ResourceState<NotionPage[]>,
    },
  );

  habiticaTasksState = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() =>
        this.habiticaTasksService.getTasks([], []).pipe(
          map((data) => ({ data: data ?? [], loading: false, error: null })),
          catchError(() =>
            of({
              data: [] as HabiticaTask[],
              loading: false,
              error: 'Nie udalo sie pobrac taskow z Habitica.',
            }),
          ),
          startWith({
            data: [] as HabiticaTask[],
            loading: true,
            error: null,
          }),
        ),
      ),
    ),
    {
      initialValue: {
        data: [] as HabiticaTask[],
        loading: true,
        error: null,
      } satisfies ResourceState<HabiticaTask[]>,
    },
  );

  habiticaDailyState = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() =>
        this.habiticaTasksService.getDailys([], [], [], true).pipe(
          map((data) => ({ data, loading: false, error: null })),
          catchError(() =>
            of({
              data: undefined,
              loading: false,
              error: 'Nie udalo sie pobrac statystyk Habitica.',
            }),
          ),
          startWith({
            data: undefined,
            loading: true,
            error: null,
          }),
        ),
      ),
    ),
    {
      initialValue: {
        data: undefined,
        loading: true,
        error: null,
      } satisfies ResourceState<any>,
    },
  );

  historyState = toSignal(
    this.habiticaHistoryService.getHistory([], 50).pipe(
      map((data) => ({ data: data?.data ?? [], loading: false, error: null })),
      catchError(() =>
        of({
          data: [] as HabiticaHistoryItemDto[],
          loading: false,
          error: 'Nie udalo sie pobrac historii aktywnosci.',
        }),
      ),
      startWith({
        data: [] as HabiticaHistoryItemDto[],
        loading: true,
        error: null,
      }),
    ),
    {
      initialValue: {
        data: [] as HabiticaHistoryItemDto[],
        loading: true,
        error: null,
      } satisfies ResourceState<HabiticaHistoryItemDto[]>,
    },
  );

  goalsState = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() =>
        this.userService.getProductivityGoals().pipe(
          map((response) => ({ data: response.goals, loading: false, error: null })),
          catchError(() =>
            of({
              data: {
                dailyTarget: null,
                todoTarget: null,
                focusMinutesTarget: null,
                consistencyDaysTarget: null,
              } as ProductivityGoals,
              loading: false,
              error: 'Nie udało się pobrać zapisanych celów.',
            }),
          ),
          startWith({
            data: {
              dailyTarget: null,
              todoTarget: null,
              focusMinutesTarget: null,
              consistencyDaysTarget: null,
            } as ProductivityGoals,
            loading: true,
            error: null,
          }),
        ),
      ),
    ),
    {
      initialValue: {
        data: {
          dailyTarget: null,
          todoTarget: null,
          focusMinutesTarget: null,
          consistencyDaysTarget: null,
        } as ProductivityGoals,
        loading: true,
        error: null,
      } satisfies ResourceState<ProductivityGoals>,
    },
  );

  isLoading = computed(() => {
    return (
      this.notionState().loading ||
      this.habiticaTasksState().loading ||
      this.habiticaDailyState().loading ||
      this.historyState().loading ||
      this.goalsState().loading
    );
  });

  errors = computed(() =>
    [
      this.notionState().error,
      this.habiticaTasksState().error,
      this.habiticaDailyState().error,
      this.historyState().error,
      this.goalsState().error,
    ].filter(Boolean),
  );

  notionCounts = computed(() => {
    const tasks = this.notionState().data;

    return {
      total: tasks.length,
      todo: tasks.filter((task) => this.getNotionStatus(task) === 'To Do').length,
      inProgress: tasks.filter((task) => this.getNotionStatus(task) === 'In progress').length,
      done: tasks.filter((task) => this.getNotionStatus(task) === 'Done').length,
    };
  });

  dashboardMetrics = computed<DashboardMetric[]>(() => {
    const notionCounts = this.notionCounts();
    const habiticaDaily = this.habiticaDailyState().data;
    const habiticaTasks = this.habiticaTasksState().data;
    const history = this.historyState().data;
    const notionMetrics: DashboardMetric[] = this.isNotionEnabled
      ? [
          {
            label: 'Notion open',
            value: String(notionCounts.todo + notionCounts.inProgress),
            hint: `${notionCounts.done} zamknietych`,
            tone: 'amber',
          },
          {
            label: 'Notion done',
            value: String(notionCounts.done),
            hint: `${notionCounts.total} wszystkich`,
            tone: 'green',
          },
        ]
      : [];

    return [
      ...notionMetrics,
      {
        label: 'Habitica today',
        value: `${habiticaDaily?.daily.done ?? 0}/${habiticaDaily?.daily.total ?? 0}`,
        hint: `${habiticaDaily?.todos.remaining ?? 0} todos zostalo`,
        tone: 'blue',
      },
      {
        label: 'Recent activity',
        value: String(history.length),
        hint: `${habiticaTasks.length} taskow w Habitica`,
        tone: 'slate',
      },
    ];
  });

  spotlightTasks = computed(() => {
    const tasks = this.notionState().data;

    return tasks
      .filter((task) => ['To Do', 'In progress'].includes(this.getNotionStatus(task)))
      .sort((left, right) => {
        const priorityDiff =
          this.getPriorityWeight(this.getNotionPriority(right)) -
          this.getPriorityWeight(this.getNotionPriority(left));

        if (priorityDiff !== 0) return priorityDiff;

        return (
          new Date(right.last_edited_time).getTime() - new Date(left.last_edited_time).getTime()
        );
      })
      .slice(0, 5)
      .map((task) => ({
        id: task.id,
        title: this.getNotionTitle(task),
        status: this.getNotionStatus(task),
        priority: this.getNotionPriority(task),
        updatedAt: this.formatRelativeDate(task.last_edited_time),
      }));
  });

  recentActivity = computed(() => {
    return this.historyState()
      .data.slice()
      .sort(
        (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
      )
      .slice(0, 6)
      .map((item) => ({
        id: item._id,
        label: item.text,
        meta: `${item.type} • ${this.formatRelativeDate(item.createdAt)}`,
        direction: item.direction,
      }));
  });

  completionRatio = computed(() => {
    const counts = this.notionCounts();
    if (!counts.total) return 0;
    return Math.round((counts.done / counts.total) * 100);
  });

  activeDaysThisWeek = computed(() => {
    const today = new Date();
    const validDates = new Set<string>();

    for (let offset = 0; offset < 7; offset += 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - offset);
      validDates.add(this.toIsoDate(date));
    }

    const activeDates = new Set(
      this.historyState()
        .data.filter(
          (item) => item.direction === 'up' && validDates.has(this.toIsoDate(item.createdAt)),
        )
        .map((item) => this.toIsoDate(item.createdAt)),
    );

    return activeDates.size;
  });

  goalsOverview = computed<GoalProgressCard[]>(() => {
    const goals = this.goalsState().data;
    const dailyDone = this.habiticaDailyState().data?.daily?.done ?? 0;
    const todoDone = this.habiticaDailyState().data?.todos?.done ?? 0;
    const activeDays = this.activeDaysThisWeek();

    return [
      this.createGoalCard(
        'daily',
        'Daily na bieżący dzień Habitiki',
        dailyDone,
        goals.dailyTarget,
        'daily',
        true,
      ),
      this.createGoalCard(
        'todo',
        'Ukończone To Do (stan listy)',
        todoDone,
        goals.todoTarget,
        'todo',
        true,
      ),
      this.createGoalCard(
        'consistency',
        'Active days this week',
        activeDays,
        goals.consistencyDaysTarget,
        'days',
        true,
      ),
      this.createGoalCard(
        'focus',
        'Dzisiejsze minuty skupienia',
        this.productivity.summaryLoading() || this.productivity.summaryError()
          ? null
          : (this.productivity.summary()?.minutes ?? null),
        goals.focusMinutesTarget,
        'min',
        !this.productivity.summaryLoading() &&
          !this.productivity.summaryError() &&
          !!this.productivity.summary(),
      ),
    ];
  });

  trackedGoalsSummary = computed(() => {
    const trackedGoals = this.goalsOverview().filter((goal) => goal.tracked && goal.target);
    const completedGoals = trackedGoals.filter((goal) => goal.status === 'ahead').length;

    return {
      completed: completedGoals,
      total: trackedGoals.length,
    };
  });

  private getNotionTitle(task: NotionPage): string {
    return task.properties?.['Name']?.title?.[0]?.plain_text ?? 'Untitled task';
  }

  private getNotionStatus(task: NotionPage): string {
    return task.properties?.['Status']?.status?.name ?? 'Unknown';
  }

  private getNotionPriority(task: NotionPage): string {
    return (
      task.properties?.['Priority']?.select?.name ??
      task.properties?.['Priorytet']?.select?.name ??
      'Brak'
    );
  }

  private getPriorityWeight(priority: string): number {
    const normalized = priority.toLowerCase();

    if (normalized.includes('important') || normalized.includes('wazne')) return 3;
    if (normalized.includes('high') || normalized.includes('pilne')) return 2;
    if (normalized.includes('medium') || normalized.includes('sred')) return 1;

    return 0;
  }

  private formatRelativeDate(value: string): string {
    const date = new Date(value);
    const diffMs = Date.now() - date.getTime();
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));

    if (diffHours < 1) return 'przed chwila';
    if (diffHours < 24) return `${diffHours} h temu`;

    const diffDays = Math.round(diffHours / 24);
    if (diffDays < 7) return `${diffDays} d temu`;

    return date.toLocaleDateString();
  }

  private createGoalCard(
    id: string,
    label: string,
    current: number | null,
    target: number | null,
    unit: string,
    tracked: boolean,
  ): GoalProgressCard {
    if (!tracked) {
      return {
        id,
        label,
        current,
        target,
        unit,
        progress: 0,
        deltaText: 'Wynik niedostępny — odśwież odczyt czasu.',
        status: 'untracked',
        tracked,
      };
    }

    if (!target) {
      return {
        id,
        label,
        current,
        target,
        unit,
        progress: 0,
        deltaText: 'Cel nieustawiony',
        status: 'idle',
        tracked,
      };
    }

    const safeCurrent = current ?? 0;
    const progress = Math.min(100, Math.round((safeCurrent / target) * 100));
    const remaining = target - safeCurrent;

    return {
      id,
      label,
      current: safeCurrent,
      target,
      unit,
      progress,
      deltaText:
        remaining <= 0
          ? `Plan dowieziony, +${Math.abs(remaining)} ${unit}`
          : `Zostało ${remaining} ${unit}`,
      status: remaining <= 0 ? 'ahead' : 'behind',
      tracked,
    };
  }

  private toIsoDate(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
