import { Component, computed, inject } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { StatCategory } from '../../models/habitica.model';

@Component({
  selector: 'app-habitica-stats',
  templateUrl: './habitica-stats.component.html',
  styleUrl: './habitica-stats.component.scss',
})
export class HabiticaStatsComponent {
  habticiaTasksService = inject(HabticiaTasksService);
  tasks = computed(() => toSignal(this.habticiaTasksService.getTasks()));

  dailyPercentage = computed(() => this.calculatePercentage(this.stats()?.daily));

  todoPercentage = computed(() => this.calculatePercentage(this.stats()?.todos));

  userResource = rxResource({
    loader: ({ request }) => this.habticiaTasksService.getDailys(),
  });

  stats = computed(() => {
    const data = this.userResource.value();
    if (!data) return undefined;
    return data;
  });

  private calculatePercentage(category?: StatCategory): number {
    if (!category || category.total === 0) return 0;
    return Math.round((category.done / category.total) * 100);
  }
}
