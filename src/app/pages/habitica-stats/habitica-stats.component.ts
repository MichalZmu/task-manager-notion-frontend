import { Component, computed, inject, linkedSignal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { StatCategory } from '../../models/habitica.model';
import { ApexChart, ApexOptions, ChartComponent, ChartType } from 'ng-apexcharts';
import { HabiticaHistoryService } from '../../services/habitica-history.service';

@Component({
  selector: 'app-habitica-stats',
  templateUrl: './habitica-stats.component.html',
  styleUrl: './habitica-stats.component.scss',
  imports: [ChartComponent],
})
export class HabiticaStatsComponent {
  habticiaTasksService = inject(HabticiaTasksService);
  habiticaHistoryService = inject(HabiticaHistoryService);
  history = linkedSignal({
    source: toSignal(this.habiticaHistoryService.getHistory()),
    computation: (data) => {
      return data;
    },
  });

  dailyPercentage = computed(() => this.calculatePercentage(this.stats()?.daily));

  activityChartOptions = computed<ApexOptions>(() => {
    const items = this.history()?.data ?? [];

    const uniqueDates = [...new Set(items.map((item) => item.createdAt.split('T')[0]))].sort();

    const types = ['daily', 'todo', 'habit'];

    const series = types.map((type) => {
      return {
        name: type, // np. 'daily'
        data: uniqueDates.map((date) => {
          return items.filter((item) => item.createdAt.startsWith(date) && item.type === type)
            .length;
        }),
      };
    });

    return {
      series: series,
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
      title: { text: 'Dzienna aktywność wg kategorii' },
      xaxis: {
        categories: uniqueDates,
        type: 'datetime',
      },
      colors: ['#ffbe5d', '#ff944c', '#2995cd'],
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

  todoPercentage = computed(() => this.calculatePercentage(this.stats()?.todos));

  statsResource = rxResource({
    stream: ({ params }) => this.habticiaTasksService.getDailys(),
  });

  stats = computed(() => {
    const data = this.statsResource.value();
    if (!data) return undefined;
    return data;
  });

  private calculatePercentage(category?: StatCategory): number {
    if (!category || category.total === 0) return 0;
    return Math.round((category.done / category.total) * 100);
  }
}
