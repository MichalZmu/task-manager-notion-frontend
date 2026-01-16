import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map, of, switchMap, tap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TableComponent } from '../../components/table/table.component';
import { TableColumn } from '../../interfaces/table-clumn.interface';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaStats, StatCategory } from '../../models/habitica.model';


@Component({
  selector: 'app-habitica-stats',
  templateUrl: './habitica-stats.component.html',
  styleUrl: './habitica-stats.component.scss',
})
export class HabiticaStatsComponent {
  stats = input<HabiticaStats>({
    daily: { done: 3, remaining: 2, total: 5 },
    todos: { done: 8, remaining: 12, total: 20 },
  });

  dailyPercentage = computed(() => this.calculatePercentage(this.stats().daily));

  todoPercentage = computed(() => this.calculatePercentage(this.stats().todos));

  private calculatePercentage(category: StatCategory): number {
    if (!category || category.total === 0) return 0;
    return Math.round((category.done / category.total) * 100);
  }
}
