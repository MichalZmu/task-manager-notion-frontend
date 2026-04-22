import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, of, startWith } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { NotionPage } from '../../models/notion-page.model';
import { HabiticaTask } from '../../models/habitica.model';
import { HabiticaHistoryItemDto } from '../../interfaces/habitica-history.interface';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';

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

@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private notionTasksService = inject(NotionTasksService);
  private habiticaTasksService = inject(HabticiaTasksService);
  private habiticaHistoryService = inject(HabiticaHistoryService);

  notionState = toSignal(
    this.notionTasksService.getTasks([], [], []).pipe(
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
    ),
    {
      initialValue: {
        data: [] as NotionPage[],
        loading: true,
        error: null,
      } satisfies ResourceState<NotionPage[]>,
    },
  );

  habiticaTasksState = toSignal(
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
    {
      initialValue: {
        data: [] as HabiticaTask[],
        loading: true,
        error: null,
      } satisfies ResourceState<HabiticaTask[]>,
    },
  );

  habiticaDailyState = toSignal(
    this.habiticaTasksService.getDailys().pipe(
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

  isLoading = computed(() => {
    return (
      this.notionState().loading ||
      this.habiticaTasksState().loading ||
      this.habiticaDailyState().loading ||
      this.historyState().loading
    );
  });

  errors = computed(() =>
    [
      this.notionState().error,
      this.habiticaTasksState().error,
      this.habiticaDailyState().error,
      this.historyState().error,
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

    return [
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
        const priorityDiff = this.getPriorityWeight(this.getNotionPriority(right)) -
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
        (left, right) =>
          new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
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
}
