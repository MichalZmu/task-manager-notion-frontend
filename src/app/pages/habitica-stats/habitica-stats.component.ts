import { Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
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
  completedDailies: string[];
}

@Component({
  selector: 'app-habitica-stats',
  templateUrl: './habitica-stats.component.html',
  styleUrl: './habitica-stats.component.scss',
  imports: [ChartComponent],
})
export class HabiticaStatsComponent {
  habticiaTasksService = inject(HabticiaTasksService);
  habiticaHistoryService = inject(HabiticaHistoryService);

  history = toSignal(this.habiticaHistoryService.getHistory([], 365));
  calendarMonth = signal(this.startOfMonth(this.getLatestHistoryDate() ?? new Date()));
  selectedDate = signal<string | null>(null);
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  dailyPercentage = computed(() => this.calculatePercentage(this.stats()?.daily));
  todoPercentage = computed(() => this.calculatePercentage(this.stats()?.todos));

  activityChartOptions = computed<ApexOptions>(() => {
    const items = this.history()?.data ?? [];

    const uniqueDates = [...new Set(items.map((item) => item.createdAt.split('T')[0]))].sort();

    const types = ['daily', 'todo', 'habit'];

    const series = types.map((type) => {
      return {
        name: type,
        data: uniqueDates.map((date) => {
          return items.filter((item) => item.createdAt.startsWith(date) && item.type === type)
            .length;
        }),
      };
    });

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
      title: { text: 'Dzienna aktywnosc wg kategorii' },
      xaxis: {
        categories: uniqueDates,
        type: 'datetime',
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

  completedDailyHistory = computed(() => {
    const items = this.history()?.data ?? [];
    return items.filter((item) => item.type === 'daily' && item.direction === 'up');
  });

  calendarMonthLabel = computed(() =>
    this.calendarMonth().toLocaleDateString('pl-PL', {
      month: 'long',
      year: 'numeric',
    }),
  );

  dailyHistoryByDate = computed(() => {
    const grouped = new Map<string, string[]>();

    for (const item of this.completedDailyHistory()) {
      const isoDate = this.toIsoDate(item.createdAt);
      const existing = grouped.get(isoDate) ?? [];

      if (!existing.includes(item.text)) {
        existing.push(item.text);
      }

      grouped.set(isoDate, existing);
    }

    return grouped;
  });

  calendarDays = computed<DailyCalendarDay[]>(() => {
    const monthStart = this.calendarMonth();
    const calendarStart = new Date(monthStart);
    const weekDay = calendarStart.getDay();
    const mondayOffset = (weekDay + 6) % 7;
    calendarStart.setDate(calendarStart.getDate() - mondayOffset);

    const todayIso = this.toIsoDate(new Date());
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

  statsResource = rxResource({
    stream: () => this.habticiaTasksService.getDailys(),
  });

  stats = computed(() => {
    const data = this.statsResource.value();
    if (!data) return undefined;
    return data;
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

  private getLatestHistoryDate(): Date | null {
    const items = this.history()?.data ?? [];
    if (!items.length) return null;

    const sorted = items
      .slice()
      .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());

    return new Date(sorted[0].createdAt);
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
