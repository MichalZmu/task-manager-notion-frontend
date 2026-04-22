import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, of, startWith } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TableColumn } from '../../interfaces/table-clumn.interface';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { TableComponent } from '../../components/table/table.component';
import { HabiticaTask } from '../../models/habitica.model';

interface ViewState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-habitica-tasks',
  imports: [TableComponent],
  templateUrl: './habitica-tasks.component.html',
  styleUrl: './habitica-tasks.component.scss',
})
export class HabiticaTasksComponent {
  private habticiaTasksService = inject(HabticiaTasksService);

  query = signal('');
  onlyDue = signal(false);
  onlyCompleted = signal<'all' | 'open' | 'done'>('all');

  tasksState = toSignal(
    this.habticiaTasksService.getTasks([], []).pipe(
      map((data) => ({ data: data ?? [], loading: false, error: null })),
      catchError(() =>
        of({
          data: [] as HabiticaTask[],
          loading: false,
          error: 'Failed to load tasks',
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
      } satisfies ViewState<HabiticaTask[]>,
    },
  );

  filteredTasks = computed(() => {
    const phrase = this.query().trim().toLowerCase();

    return this.tasksState().data.filter((task) => {
      const matchesQuery =
        !phrase ||
        task.text.toLowerCase().includes(phrase) ||
        (task.notes ?? '').toLowerCase().includes(phrase);

      const matchesDue = !this.onlyDue() || !!task.isDue;
      const matchesCompleted =
        this.onlyCompleted() === 'all' ||
        (this.onlyCompleted() === 'open' ? !task.completed : !!task.completed);

      return matchesQuery && matchesDue && matchesCompleted;
    });
  });

  readonly tableColumns: TableColumn<HabiticaTask>[] = [
    {
      field: 'text',
      header: 'Task',
      type: 'text',
    },
    {
      field: 'type',
      header: 'Type',
      type: 'text',
    },
    {
      field: 'value',
      header: 'Value',
      type: 'text',
    },
    {
      field: 'status',
      header: 'Status',
      type: 'text',
      resolve: (task) => (task.completed ? 'Done' : task.isDue ? 'Due' : 'Open'),
    },
  ];

  updateQuery(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  toggleDueFilter() {
    this.onlyDue.update((value) => !value);
  }

  setCompletionFilter(filter: 'all' | 'open' | 'done') {
    this.onlyCompleted.set(filter);
  }

  openDialog(task: HabiticaTask) {
    console.log('Habitica task selected:', task);
  }
}
