import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, of, startWith, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  ApexAxisChartSeries,
  ApexNonAxisChartSeries,
  ApexOptions,
  ChartComponent,
} from 'ng-apexcharts';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { NotionPage } from '../../models/notion-page.model';
import { HabiticaTask } from '../../models/habitica.model';
import { HabiticaHistoryItemDto } from '../../interfaces/habitica-history.interface';
import { isAppModuleEnabled } from '../../config/app-modules.config';
import { FocusStatisticsComponent } from '../../components/focus-statistics/focus-statistics.component';

interface ResourceState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-statistics-page',
  imports: [ChartComponent, FocusStatisticsComponent],
  templateUrl: './statistics-page.component.html',
  styleUrl: './statistics-page.component.scss',
})
export class StatisticsPageComponent {
  private notionTasksService = inject(NotionTasksService);
  private habiticaTasksService = inject(HabticiaTasksService);
  private habiticaHistoryService = inject(HabiticaHistoryService);
  readonly isNotionEnabled = isAppModuleEnabled('notion');

  notionState = toSignal(
    this.isNotionEnabled
      ? this.notionTasksService.getTasks([], [], []).pipe(
          map((data) => ({ data: data ?? [], loading: false, error: null })),
          catchError(() =>
            of({
              data: [] as NotionPage[],
              loading: false,
              error: 'Nie udalo sie pobrac danych z Notion.',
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
    this.habiticaHistoryService.updates$.pipe(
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
              error: 'Nie udalo sie pobrac dziennych statystyk Habitica.',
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
    this.habiticaHistoryService
      .watchSummary()
      .pipe(map((state) => ({ ...state, data: state.data?.days ?? [] }))),
    {
      initialValue: {
        data: [] as import('../../interfaces/habitica-history.interface').HistorySummary['days'],
        loading: true,
        error: null,
        unauthorized: false,
      },
    },
  );
  refreshHistory() {
    this.habiticaHistoryService.refresh();
  }

  summary = computed(() => {
    const notion = this.notionState().data;
    const habiticaTasks = this.habiticaTasksState().data;
    const habiticaDaily = this.habiticaDailyState().data;
    const history = this.historyState().data;

    const completedNotion = notion.filter((task) => this.getNotionStatus(task) === 'Done').length;
    const activeNotion = notion.filter((task) =>
      ['To Do', 'In progress'].includes(this.getNotionStatus(task)),
    ).length;

    return {
      completedNotion,
      activeNotion,
      notionTotal: notion.length,
      habiticaTodosLeft: habiticaDaily?.todos.remaining ?? 0,
      habiticaDailyDone: habiticaDaily?.daily.done ?? 0,
      habiticaTaskCount: habiticaTasks.length,
      historyCount:
        this.historyState().loading || this.historyState().error
          ? null
          : history.reduce((n, day) => n + day.up + day.down, 0),
    };
  });

  notionStatusChart = computed<ApexOptions>(() => {
    const tasks = this.notionState().data;
    const statusCounts = new Map<string, number>();

    for (const task of tasks) {
      const status = this.getNotionStatus(task);
      statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
    }

    return {
      chart: {
        type: 'donut',
        toolbar: { show: false },
      },
      labels: [...statusCounts.keys()],
      series: [...statusCounts.values()] as ApexNonAxisChartSeries,
      legend: {
        position: 'bottom',
      },
      colors: ['#f59e0b', '#3b82f6', '#10b981', '#94a3b8'],
      dataLabels: {
        enabled: true,
      },
      stroke: {
        colors: ['#ffffff'],
      },
    };
  });

  notionPriorityChart = computed<ApexOptions>(() => {
    const tasks = this.notionState().data;
    const priorityCounts = new Map<string, number>();

    for (const task of tasks) {
      const priority = this.getNotionPriority(task);
      priorityCounts.set(priority, (priorityCounts.get(priority) ?? 0) + 1);
    }

    return {
      chart: {
        type: 'bar',
        height: 320,
        toolbar: { show: false },
      },
      series: [
        {
          name: 'Tasks',
          data: [...priorityCounts.values()],
        },
      ] as ApexAxisChartSeries,
      xaxis: {
        categories: [...priorityCounts.keys()],
      },
      colors: ['#0f172a'],
      plotOptions: {
        bar: {
          borderRadius: 8,
          distributed: true,
        },
      },
    };
  });

  activityTrendChart = computed<ApexOptions>(() => {
    const history = this.historyState().data;
    const grouped = new Map<string, { up: number; down: number }>();

    for (const item of history) grouped.set(item.date, { up: item.up, down: item.down });

    const days = [...grouped.keys()].sort();

    return {
      chart: {
        type: 'line',
        height: 320,
        toolbar: { show: false },
      },
      series: [
        {
          name: 'Akcje up',
          data: days.map((day) => grouped.get(day)?.up ?? 0),
        },
        {
          name: 'Akcje down',
          data: days.map((day) => grouped.get(day)?.down ?? 0),
        },
      ] as ApexAxisChartSeries,
      xaxis: {
        categories: days,
      },
      colors: ['#16a34a', '#dc2626'],
      stroke: {
        curve: 'smooth',
        width: 3,
      },
      markers: {
        size: 4,
      },
    };
  });

  habiticaTypeChart = computed<ApexOptions>(() => {
    const history = this.historyState().data;
    const typeCounts = new Map<string, number>();

    for (const item of history) {
      for (const [type, count] of Object.entries(item.byType))
        typeCounts.set(type, (typeCounts.get(type) ?? 0) + count);
    }

    return {
      chart: {
        type: 'bar',
        height: 320,
        stacked: false,
        toolbar: { show: false },
      },
      series: [
        {
          name: 'Actions',
          data: [...typeCounts.values()],
        },
      ] as ApexAxisChartSeries,
      xaxis: {
        categories: [...typeCounts.keys()],
      },
      colors: ['#8b5cf6', '#f97316', '#0ea5e9'],
      plotOptions: {
        bar: {
          borderRadius: 10,
          distributed: true,
        },
      },
    };
  });

  loading = computed(
    () =>
      this.notionState().loading ||
      this.habiticaTasksState().loading ||
      this.habiticaDailyState().loading ||
      this.historyState().loading,
  );

  errors = computed(() =>
    [
      this.notionState().error,
      this.habiticaTasksState().error,
      this.habiticaDailyState().error,
      this.historyState().error,
    ].filter(Boolean),
  );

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
}
