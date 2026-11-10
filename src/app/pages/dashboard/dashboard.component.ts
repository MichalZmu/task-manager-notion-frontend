import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  NgZone,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { map, of, startWith, Subject, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ButtonComponent } from '../../components/button/button.component';
import { NotionPage } from '../../models/notion-page.model';
import { HabiticaDaily, HabiticaTask } from '../../models/habitica.model';
import { HabiticaHistoryItemDto } from '../../interfaces/habitica-history.interface';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { ProductivityGoals, UserService } from '../../services/user.service';
import { isAppModuleEnabled } from '../../config/app-modules.config';
import { focusTaskLabel } from '../../models/productivity.model';
import { ProductivityService } from '../../services/productivity.service';
import { RouterLink } from '@angular/router';
import { formatWarsawDateTime, warsawDate } from '../../utils/habitica-date';

interface ResourceState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

interface DashboardMetric {
  label: string;
  value: string;
  hint: string;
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
  imports: [RouterLink, ButtonComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private notionTasksService = inject(NotionTasksService);
  private habiticaTasksService = inject(HabticiaTasksService);
  private habiticaHistoryService = inject(HabiticaHistoryService);
  private userService = inject(UserService);
  readonly focusTaskLabel = focusTaskLabel;
  readonly productivity = inject(ProductivityService);
  private destroyRef = inject(DestroyRef);
  private zone = inject(NgZone);
  private refresh$ = new Subject<void>();
  private today = signal(warsawDate()!);
  readonly isNotionEnabled = isAppModuleEnabled('notion');

  constructor() {
    this.productivity.refresh();
    this.habiticaTasksService.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh$.next());
    this.productivity.accountChanged$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh$.next());

    afterNextRender(() => {
      const interval = this.zone.runOutsideAngular(() =>
        window.setInterval(() => {
          if (warsawDate() !== this.today()) this.zone.run(() => this.refreshHistory());
        }, 60_000),
      );
      this.destroyRef.onDestroy(() => window.clearInterval(interval));
    });
  }

  retryGoals() {
    this.refresh$.next();
  }

  readonly formatDateTime = formatWarsawDateTime;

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
    this.habiticaHistoryService.updates$.pipe(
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
      } satisfies ResourceState<HabiticaDaily | undefined>,
    },
  );

  historyState = toSignal(
    this.habiticaHistoryService
      .watchHistory([], 50)
      .pipe(map((state) => ({ ...state, data: state.data?.data ?? [] }))),
    {
      initialValue: {
        data: [] as HabiticaHistoryItemDto[],
        loading: true,
        error: null,
        unauthorized: false,
      },
    },
  );
  weekState = toSignal(this.habiticaHistoryService.watchSummary(), {
    initialValue: { data: undefined, loading: true, error: null, unauthorized: false },
  });
  historyCoverage = computed(() => this.weekState().data?.coverage);
  private todayDailyDone = computed(() => {
    const today = this.today();
    const { data, loading, error } = this.weekState();
    if (loading || error || !data || today < data.period.start || today >= data.period.end) {
      return null;
    }
    return data.days.find((day) => day.date === today)?.completedDailies.length ?? 0;
  });

  refreshHistory() {
    this.today.set(warsawDate()!);
    this.habiticaHistoryService.refresh();
  }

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
      this.weekState().loading ||
      this.goalsState().loading
    );
  });

  errors = computed(() =>
    [
      this.notionState().error,
      this.habiticaTasksState().error,
      this.habiticaDailyState().error,
      this.historyState().error,
      this.weekState().error,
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
    const todayDailyDone = this.todayDailyDone();
    const habiticaTasks = this.habiticaTasksState().data;
    const history = this.historyState().data;
    const focus = this.productivity.summary();
    const notionMetrics: DashboardMetric[] = this.isNotionEnabled
      ? [
          {
            label: 'Aktywne zadania Notion',
            value: String(notionCounts.todo + notionCounts.inProgress),
            hint: `${notionCounts.done} zamkniętych`,
          },
          {
            label: 'Ukończone zadania Notion',
            value: String(notionCounts.done),
            hint: `${notionCounts.total} wszystkich`,
          },
        ]
      : [];

    return [
      ...notionMetrics,
      {
        label: 'Daily ukończone dziś',
        value: todayDailyDone === null ? '—' : String(todayDailyDone),
        hint: 'Według zapisów aplikacji',
      },
      {
        label: 'To Do w Habitice',
        value: habiticaDaily ? String(habiticaDaily.todos.remaining) : '—',
        hint: 'Zadania pozostałe do wykonania',
      },
      {
        label: 'Czas skupienia',
        value: focus ? `${focus.minutes} min` : '—',
        hint: 'Zapisana praca dzisiaj',
      },
      {
        label: 'Ostatnie zapisy (do 50)',
        value:
          this.historyState().loading || this.historyState().error ? '—' : String(history.length),
        hint: `${habiticaTasks.length} zadań w Habitice`,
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

  activeDaysThisWeek = computed(() => this.weekState().data?.activeDays ?? null);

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
        'Aktywne dni tygodnia (pon.–niedz.)',
        activeDays,
        goals.consistencyDaysTarget,
        'dni',
        !!this.weekState().data && !this.weekState().loading && !this.weekState().error,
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

    return date.toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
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
        deltaText: 'Wynik niedostępny — ponów odczyt danych.',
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
}
