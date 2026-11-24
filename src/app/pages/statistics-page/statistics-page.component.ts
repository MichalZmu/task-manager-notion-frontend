import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CdkDrag, CdkDragHandle, CdkDropList, CdkDragDrop } from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import {
  catchError,
  map,
  merge,
  of,
  startWith,
  Subject,
  switchMap,
  Observable,
  filter,
  EMPTY,
} from 'rxjs';
import { ApexOptions, ChartComponent } from 'ng-apexcharts';
import { ButtonComponent } from '../../components/button/button.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import { FocusStatisticsComponent } from '../../components/focus-statistics/focus-statistics.component';
import { StatisticsLayoutService } from '../../services/statistics-layout.service';
import { StatisticsTileId } from '../../models/statistics-layout.model';
import { HabiticaHistoryService, HistoryRead } from '../../services/habitica-history.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { AuthService } from '../../services/auth.service';
import { HabiticaDaily, StatCategory } from '../../models/habitica.model';
import { HistorySummary } from '../../interfaces/habitica-history.interface';
import { NotionPage } from '../../models/notion-page.model';
import { formatWarsawDateTime, warsawDate } from '../../utils/habitica-date';
import { focusWeekStart, calendarDay } from '../../utils/focus-statistics';

interface DailyCalendarDay {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  completedDailies: { id: string; text: string }[];
}
const idle = <T>(): HistoryRead<T> => ({
  data: undefined,
  loading: false,
  error: null,
  unauthorized: false,
});

@Component({
  selector: 'app-statistics-page',
  imports: [
    NgTemplateOutlet,
    ChartComponent,
    FocusStatisticsComponent,
    ButtonComponent,
    FormFieldComponent,
    RouterLink,
    FormsModule,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
  ],
  providers: [StatisticsLayoutService],
  templateUrl: './statistics-page.component.html',
  styleUrl: './statistics-page.component.scss',
})
export class StatisticsPageComponent {
  readonly layout = inject(StatisticsLayoutService);
  private tasks = inject(HabticiaTasksService);
  private historyService = inject(HabiticaHistoryService);
  private notion = inject(NotionTasksService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  readonly temporaryFocus = signal(false);
  readonly calendarMonth = signal(new Date(`${warsawDate()!.slice(0, 7)}-01T12:00:00`));
  readonly selectedDate = signal<string | null>(null);
  readonly weekDays = ['Pon.', 'Wt.', 'Śr.', 'Czw.', 'Pt.', 'Sob.', 'Niedz.'];
  readonly activityRange = signal<'week' | 'month'>('week');
  readonly activityMode = signal<'total' | 'days'>('total');
  protected readonly activityRangeOptions = [
    { value: 'week', label: 'Bieżący tydzień' },
    { value: 'month', label: 'Miesiąc kalendarza' },
  ];
  protected readonly activityModeOptions = [
    { value: 'total', label: 'Suma w okresie' },
    { value: 'days', label: 'Według dni' },
  ];
  readonly formatDateTime = formatWarsawDateTime;
  private summaryRetry = new Subject<void>();
  private notionRetry = new Subject<void>();
  private weekRetry = new Subject<void>();
  private monthRetry = new Subject<void>();
  private ready = computed(
    () =>
      this.layout.hasSession() &&
      !this.layout.loading() &&
      (this.layout.loaded() || !!this.layout.error()),
  );
  readonly tiles = computed(() => {
    const visible = this.ready() ? this.layout.visible() : [];
    const tiles =
      this.layout.hasSession() &&
      this.temporaryFocus() &&
      !visible.some((tile) => tile.id === 'focus-report')
        ? [...visible, { id: 'focus-report' as const, visible: true }]
        : visible;
    return tiles.map((tile) => ({
      ...this.layout.catalog.find((item) => item.id === tile.id)!,
      temporary: tile.id === 'focus-report' && !visible.some((item) => item.id === tile.id),
    }));
  });
  private needsSummary = computed(
    () =>
      this.ready() &&
      this.tiles().some((tile) => tile.id === 'daily-summary' || tile.id === 'todo-summary'),
  );
  private needsWeek = computed(
    () =>
      this.ready() &&
      this.tiles().some(
        (tile) =>
          tile.id === 'activity-count' ||
          tile.id === 'activity-trend' ||
          (tile.id === 'activity-types' && this.activityRange() === 'week'),
      ),
  );
  private needsMonth = computed(
    () =>
      this.ready() &&
      this.tiles().some(
        (tile) =>
          tile.id === 'daily-calendar' ||
          (tile.id === 'activity-types' && this.activityRange() === 'month'),
      ),
  );
  private needsNotion = computed(
    () => this.ready() && this.tiles().some((tile) => tile.module === 'notion'),
  );
  readonly statsState = toSignal(
    toObservable(computed(() => (this.needsSummary() ? this.layout.accountEpoch() : null))).pipe(
      switchMap((enabled) =>
        enabled !== null
          ? merge(this.summaryRetry, this.historyService.updates$).pipe(
              switchMap(() =>
                this.read(
                  this.tasks.getDailys([], [], [], true),
                  'Nie udało się pobrać bieżącego podsumowania.',
                ),
              ),
            )
          : of(idle<HabiticaDaily>()),
      ),
    ),
    { initialValue: idle<HabiticaDaily>() },
  );
  readonly weekState = toSignal(
    toObservable(computed(() => (this.needsWeek() ? this.layout.accountEpoch() : null))).pipe(
      switchMap((enabled) =>
        enabled !== null
          ? this.weekRetry.pipe(
              startWith(undefined),
              switchMap(() => this.historyService.watchSummary()),
            )
          : of(idle<HistorySummary>()),
      ),
    ),
    { initialValue: idle<HistorySummary>() },
  );
  readonly monthState = toSignal(
    toObservable(
      computed(() =>
        this.needsMonth()
          ? { month: this.calendarMonth(), account: this.layout.accountEpoch() }
          : null,
      ),
    ).pipe(
      switchMap((key) => {
        if (!key) return of(idle<HistorySummary>());
        const start = new Date(key.month);
        start.setDate(1 - ((start.getDay() + 6) % 7));
        const end = new Date(start);
        end.setDate(end.getDate() + 42);
        return this.monthRetry.pipe(
          startWith(undefined),
          switchMap(() =>
            this.historyService.watchSummary(this.toIsoDate(start), this.toIsoDate(end)),
          ),
        );
      }),
    ),
    { initialValue: idle<HistorySummary>() },
  );
  readonly notionState = toSignal(
    toObservable(computed(() => (this.needsNotion() ? this.layout.accountEpoch() : null))).pipe(
      switchMap((enabled) =>
        enabled !== null
          ? this.notionRetry.pipe(
              startWith(undefined),
              switchMap(() =>
                this.read(
                  this.notion.getTasks([], [], []),
                  'Nie udało się pobrać danych z Notion.',
                ),
              ),
            )
          : of(idle<NotionPage[]>()),
      ),
    ),
    { initialValue: idle<NotionPage[]>() },
  );
  readonly stats = computed(() => this.statsState().data);
  readonly dailyPercentage = computed(() => this.calculatePercentage(this.stats()?.daily));
  readonly todoPercentage = computed(() => this.calculatePercentage(this.stats()?.todos));
  readonly activityState = computed(() =>
    this.activityRange() === 'week' ? this.weekState() : this.monthState(),
  );
  readonly activityDays = computed(() => {
    const days = this.activityState().data?.days ?? [];
    const prefix = this.toIsoDate(this.calendarMonth()).slice(0, 7);
    return this.activityRange() === 'month'
      ? days.filter((day) => day.date.startsWith(prefix))
      : days;
  });
  readonly activityCount = computed(() =>
    (this.weekState().data?.days ?? []).reduce((sum, day) => sum + day.up + day.down, 0),
  );
  readonly weekLabel = computed(() => {
    const start = this.weekState().data?.period?.start ?? focusWeekStart();
    return `${start.slice(0, 10)} – ${calendarDay(start.slice(0, 10), 6)} (pon.–niedz.)`;
  });
  readonly activityChart = computed<ApexOptions>(() => {
    const days = this.activityDays();
    const types = [
      ...new Set(['daily', 'todo', 'habit', ...days.flatMap((day) => Object.keys(day.byType))]),
    ];
    const total = this.activityMode() === 'total';
    return {
      chart: {
        type: 'bar',
        height: 310,
        stacked: !total,
        toolbar: { show: false },
        fontFamily: 'inherit',
        animations: { enabled: false },
      },
      series: total
        ? [
            {
              name: 'Akcje',
              data: types.map((type) =>
                days.reduce((sum, day) => sum + (day.byType[type] ?? 0), 0),
              ),
            },
          ]
        : types.map((type) => ({ name: type, data: days.map((day) => day.byType[type] ?? 0) })),
      xaxis: { categories: total ? types : days.map((day) => day.date) },
      colors: ['var(--color-chart-daily)', 'var(--color-chart-todo)', 'var(--color-chart-habit)'],
      plotOptions: { bar: { borderRadius: 4, distributed: total } },
      dataLabels: { enabled: false },
      legend: { show: !total },
    };
  });
  readonly trendChart = computed<ApexOptions>(() => ({
    chart: {
      type: 'line',
      height: 300,
      toolbar: { show: false },
      fontFamily: 'inherit',
      animations: { enabled: false },
    },
    series: ['up', 'down'].map((direction) => ({
      name: `Akcje ${direction}`,
      data: (this.weekState().data?.days ?? []).map((day) =>
        direction === 'up' ? day.up : day.down,
      ),
    })),
    xaxis: { categories: (this.weekState().data?.days ?? []).map((day) => day.date) },
    colors: ['var(--color-success)', 'var(--color-error)'],
    stroke: { curve: 'smooth', width: 3 },
  }));
  readonly notionSummary = computed(() => {
    const tasks = this.notionState().data ?? [];
    const status = (task: (typeof tasks)[number]) => task.properties?.['Status']?.status?.name;
    return {
      total: tasks.length,
      done: tasks.filter((task) => status(task) === 'Done').length,
      active: tasks.filter((task) => ['To Do', 'In progress'].includes(status(task))).length,
    };
  });
  notionChart(id: StatisticsTileId): ApexOptions {
    const counts = new Map<string, number>();
    for (const task of this.notionState().data ?? []) {
      const value =
        id === 'notion-status'
          ? (task.properties?.['Status']?.status?.name ?? 'Nieznany')
          : (task.properties?.['Priority']?.select?.name ??
            task.properties?.['Priorytet']?.select?.name ??
            'Brak');
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return {
      chart: { type: 'bar', height: 280, toolbar: { show: false }, animations: { enabled: false } },
      series: [{ name: 'Zadania', data: [...counts.values()] }],
      xaxis: { categories: [...counts.keys()] },
      colors: ['var(--color-highlight)'],
    };
  }

  constructor() {
    this.auth.authChanges$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.temporaryFocus.set(false));
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('taskId');
      const type = params.get('taskType');
      if (
        id &&
        /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id) &&
        (type === 'daily' || type === 'todo')
      )
        this.temporaryFocus.set(true);
    });
  }
  private read<T>(source: Observable<T | undefined>, message: string): Observable<HistoryRead<T>> {
    const epoch = this.layout.accountEpoch();
    return source.pipe(
      filter(() => epoch === this.layout.accountEpoch()),
      map((data) => {
        if (data === undefined || data === null) throw new Error(message);
        return { data, loading: false, error: null, unauthorized: false };
      }),
      catchError((error) => {
        if (epoch !== this.layout.accountEpoch()) return EMPTY;
        if (error.status === 401 && this.auth.getToken()) this.auth.logout();
        return of({
          data: undefined,
          loading: false,
          error: error.status === 401 ? 'Sesja wygasła. Zaloguj się ponownie.' : message,
          unauthorized: error.status === 401,
        });
      }),
      startWith({ data: undefined, loading: true, error: null, unauthorized: false }),
    );
  }
  retryStats() {
    this.summaryRetry.next();
  }
  retryHistory() {
    this.weekRetry.next();
    this.monthRetry.next();
  }
  retryNotion() {
    this.notionRetry.next();
  }
  drop(event: CdkDragDrop<unknown>) {
    this.layout.reorder(event.previousIndex, event.currentIndex);
  }
  resourceFor(id: StatisticsTileId) {
    if (id === 'daily-summary' || id === 'todo-summary') return this.statsState();
    if (id === 'daily-calendar') return this.monthState();
    if (id === 'activity-types') return this.activityState();
    if (id.startsWith('notion-')) return this.notionState();
    return this.weekState();
  }
  retryTile(id: StatisticsTileId) {
    if (id === 'daily-summary' || id === 'todo-summary') this.retryStats();
    else if (id.startsWith('notion-')) this.retryNotion();
    else if (
      id === 'daily-calendar' ||
      (id === 'activity-types' && this.activityRange() === 'month')
    )
      this.monthRetry.next();
    else this.weekRetry.next();
  }
  isHistory(id: StatisticsTileId) {
    return id.startsWith('activity-') || id === 'daily-calendar';
  }
  coverageFor(id: StatisticsTileId) {
    const state =
      id === 'daily-calendar'
        ? this.monthState()
        : id === 'activity-types'
          ? this.activityState()
          : this.weekState();
    return state.data?.coverage;
  }
  category(id: StatisticsTileId) {
    return id === 'daily-summary' ? this.stats()?.daily : this.stats()?.todos;
  }
  percentage(id: StatisticsTileId) {
    return this.calculatePercentage(this.category(id));
  }
  calendarMonthLabel = computed(() =>
    this.calendarMonth().toLocaleDateString('pl-PL', {
      month: 'long',
      year: 'numeric',
    }),
  );

  dailyHistoryByDate = computed(
    () =>
      new Map((this.monthState().data?.days ?? []).map((day) => [day.date, day.completedDailies])),
  );

  calendarDays = computed<DailyCalendarDay[]>(() => {
    const monthStart = this.calendarMonth();
    const calendarStart = new Date(monthStart);
    const weekDay = calendarStart.getDay();
    const mondayOffset = (weekDay + 6) % 7;
    calendarStart.setDate(calendarStart.getDate() - mondayOffset);

    const todayIso = warsawDate()!;
    const selectedIso = this.getSelectedIsoDate();

    return Array.from({ length: 42 }, (_, index) => {
      const day = new Date(calendarStart);
      day.setDate(calendarStart.getDate() + index);

      const isoDate = this.toIsoDate(day);
      const completedDailies = this.dailyHistoryByDate().get(isoDate) ?? [];

      return {
        isoDate,
        dayNumber: day.getDate(),
        inCurrentMonth: day.getMonth() === monthStart.getMonth(),
        isToday: isoDate === todayIso,
        isSelected: isoDate === selectedIso,
        completedDailies,
      };
    });
  });

  selectedDayDetails = computed(() => {
    const selectedIso = this.getSelectedIsoDate();
    const days = this.calendarDays();
    return days.find((day) => day.isoDate === selectedIso) ?? days[0];
  });

  selectedDayLabel = computed(() => {
    const day = this.selectedDayDetails();
    if (!day) return '';

    const [year, month, date] = day.isoDate.split('-').map(Number);
    return new Date(year, month - 1, date).toLocaleDateString('pl-PL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  });

  previousMonth() {
    const nextValue = new Date(this.calendarMonth());
    nextValue.setMonth(nextValue.getMonth() - 1, 1);
    this.calendarMonth.set(this.startOfMonth(nextValue));
    this.selectedDate.set(null);
  }

  nextMonth() {
    const nextValue = new Date(this.calendarMonth());
    nextValue.setMonth(nextValue.getMonth() + 1, 1);
    this.calendarMonth.set(this.startOfMonth(nextValue));
    this.selectedDate.set(null);
  }

  selectDay(isoDate: string) {
    this.selectedDate.set(isoDate);
  }

  private calculatePercentage(category?: StatCategory): number {
    if (!category || category.total === 0) return 0;
    return Math.round((category.done / category.total) * 100);
  }

  private getSelectedIsoDate(): string {
    const explicitSelection = this.selectedDate();
    if (explicitSelection) return explicitSelection;

    const monthPrefix = this.toIsoDate(this.calendarMonth()).slice(0, 7);
    const monthEntries = [...this.dailyHistoryByDate().keys()]
      .filter((key) => key.startsWith(monthPrefix))
      .sort((left, right) => right.localeCompare(left));

    if (monthEntries.length) return monthEntries[0];

    return `${monthPrefix}-01`;
  }

  private startOfMonth(value: Date): Date {
    return new Date(value.getFullYear(), value.getMonth(), 1);
  }

  private toIsoDate(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
