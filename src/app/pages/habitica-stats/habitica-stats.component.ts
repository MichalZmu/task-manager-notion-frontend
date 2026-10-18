import { AuthService } from '../../services/auth.service';
import { catchError, map, merge, of, startWith, Subject, switchMap } from 'rxjs';
import { RouterLink } from '@angular/router';
import { warsawDate } from '../../utils/habitica-date';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { StatCategory } from '../../models/habitica.model';
import { ApexChart, ApexOptions, ChartComponent, ChartType } from 'ng-apexcharts';
import { HabiticaHistoryService } from '../../services/habitica-history.service';

interface DailyCalendarDay {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  completedDailies: { id: string; text: string }[];
}

@Component({
  selector: 'app-habitica-stats',
  templateUrl: './habitica-stats.component.html',
  styleUrl: './habitica-stats.component.scss',
  imports: [ChartComponent, RouterLink],
})
export class HabiticaStatsComponent {
  private auth = inject(AuthService);
  habticiaTasksService = inject(HabticiaTasksService);
  habiticaHistoryService = inject(HabiticaHistoryService);

  calendarMonth = signal(new Date(`${warsawDate()!.slice(0, 7)}-01T12:00:00`));
  historyState = toSignal(
    toObservable(this.calendarMonth).pipe(
      switchMap((month) => {
        const start = new Date(month);
        start.setDate(1 - ((start.getDay() + 6) % 7));
        const end = new Date(start);
        end.setDate(end.getDate() + 42);
        return this.habiticaHistoryService.watchSummary(this.toIsoDate(start), this.toIsoDate(end));
      }),
    ),
    { initialValue: { data: undefined, loading: true, error: null, unauthorized: false } },
  );
  history = computed(() => this.historyState().data);
  private statsRetry = new Subject<void>();
  statsState = toSignal(
    merge(this.statsRetry, this.habiticaHistoryService.updates$).pipe(
      switchMap(() =>
        this.habticiaTasksService.getDailys([], [], [], true).pipe(
          map((data) => ({
            data,
            loading: false,
            error: null as string | null,
            unauthorized: false,
          })),
          catchError((error) => {
            if (error.status === 401 && this.auth.getToken()) this.auth.logout();
            return of({
              data: undefined,
              loading: false,
              unauthorized: error.status === 401,
              error:
                error.status === 401
                  ? 'Sesja wygasła. Zaloguj się ponownie.'
                  : 'Nie udało się pobrać bieżącego podsumowania.',
            });
          }),
          startWith({ data: undefined, loading: true, error: null, unauthorized: false }),
        ),
      ),
    ),
    { initialValue: { data: undefined, loading: true, error: null, unauthorized: false } },
  );
  stats = computed(() => this.statsState().data);
  retryStats() {
    if (!this.statsState().loading) this.statsRetry.next();
  }
  retryHistory() {
    if (!this.historyState().loading) this.habiticaHistoryService.refresh();
  }
  selectedDate = signal<string | null>(null);
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  dailyPercentage = computed(() => this.calculatePercentage(this.stats()?.daily));
  todoPercentage = computed(() => this.calculatePercentage(this.stats()?.todos));

  activityChartOptions = computed<ApexOptions>(() => {
    const days = this.history()?.days ?? [];
    const uniqueDates = days.map((day) => day.date);
    const series = ['daily', 'todo', 'habit'].map((type) => ({
      name: `Akcje ${type} (up i down)`,
      data: days.map((day) => day.byType[type] ?? 0),
    }));

    return {
      series,
      chart: {
        type: 'bar' as ChartType,
        height: 350,
        stacked: true,
        toolbar: {
          show: true,
        },
        zoom: {
          enabled: true,
        },
      } as ApexChart,
      title: { text: 'Liczba akcji (up i down) według zapisów' },
      xaxis: {
        categories: uniqueDates,
        type: 'category',
      },
      colors: [
        this.getCssColor('--color-chart-daily', '#ffbe5d'),
        this.getCssColor('--color-chart-todo', '#ff944c'),
        this.getCssColor('--color-chart-habit', '#2995cd'),
      ],
      plotOptions: {
        bar: {
          borderRadius: 4,
          horizontal: false,
          dataLabels: {
            total: {
              enabled: true,
              style: {
                fontSize: '13px',
                fontWeight: 900,
              },
            },
          },
        },
      },
      legend: {
        position: 'top',
        horizontalAlign: 'left',
      },
      fill: {
        opacity: 1,
      },
    };
  });

  calendarMonthLabel = computed(() =>
    this.calendarMonth().toLocaleDateString('pl-PL', {
      month: 'long',
      year: 'numeric',
    }),
  );

  dailyHistoryByDate = computed(
    () => new Map((this.history()?.days ?? []).map((day) => [day.date, day.completedDailies])),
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

  hasCompletedDailies(day: DailyCalendarDay): boolean {
    return day.completedDailies.length > 0;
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

  private getCssColor(variableName: string, fallback: string): string {
    if (typeof document === 'undefined') return fallback;

    const value = getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
    return value || fallback;
  }
}
