import {
  AfterViewChecked,
  Component,
  ElementRef,
  ViewChild,
  computed,
  inject,
  input,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApexOptions, ChartComponent } from 'ng-apexcharts';
import { focusTaskLabel, isFocusTaskType } from '../../models/productivity.model';
import { FocusStatisticsService } from '../../services/focus-statistics.service';
import {
  calendarDay,
  focusDuration,
  focusWeekStart,
  validFocusDate,
} from '../../utils/focus-statistics';

@Component({
  selector: 'app-focus-statistics',
  host: { '[class.embedded]': 'embedded()' },
  imports: [ChartComponent, RouterLink],
  providers: [FocusStatisticsService],
  templateUrl: './focus-statistics.component.html',
  styleUrl: './focus-statistics.component.scss',
})
export class FocusStatisticsComponent implements AfterViewChecked {
  readonly embedded = input(false);
  readonly state = inject(FocusStatisticsService);
  private route = inject(ActivatedRoute);
  @ViewChild('viewHeading') private heading?: ElementRef<HTMLElement>;
  private focusHeading = false;
  readonly duration = focusDuration;
  readonly focusTaskLabel = focusTaskLabel;
  readonly calendarDay = calendarDay;
  readonly weekLabel = computed(
    () =>
      `${this.dateLabel(this.state.week())} – ${this.dateLabel(calendarDay(this.state.week(), 6))}`,
  );
  readonly chart = computed<ApexOptions>(() => ({
    chart: {
      type: 'bar',
      height: 250,
      toolbar: { show: false },
      animations: { enabled: false },
      fontFamily: 'inherit',
    },
    series: [
      {
        name: 'Minuty skupienia',
        data: this.state.report()?.days.map((day) => day.seconds / 60) ?? [],
      },
    ],
    xaxis: { categories: ['Pon.', 'Wt.', 'Śr.', 'Czw.', 'Pt.', 'Sob.', 'Niedz.'] },
    yaxis: {
      title: { text: 'Minuty' },
      labels: { formatter: (value) => `${Math.round(value * 10) / 10}` },
    },
    colors: ['var(--color-highlight)'],
    plotOptions: { bar: { borderRadius: 5, columnWidth: '45%' } },
    dataLabels: { enabled: false },
    tooltip: {
      y: { formatter: (minutes) => (minutes === null ? '' : focusDuration(minutes * 60)) },
    },
  }));

  constructor() {
    let initial = true;
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const date = params.get('week');
      const requested = validFocusDate(date) ? focusWeekStart(date) : this.state.currentWeek();
      const week = requested > this.state.currentWeek() ? this.state.currentWeek() : requested;
      const taskId = params.get('taskId');
      const taskType = params.get('taskType');
      const task =
        taskId &&
        /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(taskId) &&
        isFocusTaskType(taskType)
          ? { taskId, taskType }
          : null;
      this.state.select(week, task);
      // Deep links and subsequent in-place navigation announce the new view to keyboard users.
      this.focusHeading = !initial || !!task;
      initial = false;
    });
  }

  ngAfterViewChecked() {
    if (this.focusHeading && this.heading) {
      this.focusHeading = false;
      this.heading.nativeElement.focus();
    }
  }

  dateLabel(day: string) {
    return new Intl.DateTimeFormat('pl-PL', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${day}T00:00:00Z`));
  }

  sessionDate(value: string | null) {
    return value
      ? new Intl.DateTimeFormat('pl-PL', {
          timeZone: 'Europe/Warsaw',
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(value))
      : '';
  }

  weekParams(offset: number) {
    return { week: calendarDay(this.state.week(), offset), ...this.state.selectedTask() };
  }
}
