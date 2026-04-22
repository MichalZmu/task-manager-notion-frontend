import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { map, of, startWith } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { TableComponent } from '../../components/table/table.component';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { NotionPage } from '../../models/notion-page.model';
import { TableColumn } from '../../interfaces/table-clumn.interface';
import { TaskPreviewComponent } from '../../components/task-preview/task-preview.component';

interface ViewState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-notion-tasks',
  imports: [TableComponent, TaskPreviewComponent],
  templateUrl: './notion-tasks.component.html',
  styleUrl: './notion-tasks.component.scss',
})
export class NotionTasksComponent {
  private notionService = inject(NotionTasksService);

  query = signal('');
  selectedStatus = signal<'all' | 'To Do' | 'In progress' | 'Done'>('In progress');
  selectedPriority = signal<'all' | 'important' | 'other'>('all');

  readonly columns: TableColumn<NotionPage>[] = [
    {
      field: 'title',
      header: 'Task',
      type: 'text',
      resolve: (item) => this.getTaskTitle(item),
    },
    {
      field: 'status',
      header: 'Status',
      type: 'text',
      resolve: (item) => this.getTaskStatus(item),
    },
    {
      field: 'priority',
      header: 'Priority',
      type: 'text',
      resolve: (item) => this.getTaskPriority(item),
    },
    {
      field: 'last_edited_time',
      header: 'Updated',
      type: 'date',
    },
  ];

  private tasksState$ = this.notionService.getTasks([], [], []).pipe(
    map((data) => ({ data: data ?? [], loading: false, error: null })),
    catchError(() =>
      of({
        data: [] as NotionPage[],
        loading: false,
        error: 'Blad pobierania taskow.',
      }),
    ),
    startWith({
      data: [] as NotionPage[],
      loading: true,
      error: null,
    }),
  );

  tasksState = toSignal(this.tasksState$, {
    initialValue: {
      data: [] as NotionPage[],
      loading: true,
      error: null,
    } satisfies ViewState<NotionPage[]>,
  });

  filteredTasks = computed(() => {
    const phrase = this.query().trim().toLowerCase();

    return this.tasksState().data.filter((task) => {
      const title = this.getTaskTitle(task).toLowerCase();
      const status = this.getTaskStatus(task);
      const priority = this.getTaskPriority(task).toLowerCase();

      const matchesQuery =
        !phrase || title.includes(phrase) || status.toLowerCase().includes(phrase);
      const matchesStatus = this.selectedStatus() === 'all' || status === this.selectedStatus();
      const matchesPriority =
        this.selectedPriority() === 'all' ||
        (this.selectedPriority() === 'important'
          ? this.isImportant(priority)
          : !this.isImportant(priority));

      return matchesQuery && matchesStatus && matchesPriority;
    });
  });

  spotlightTasks = computed(() => {
    return this.filteredTasks()
      .filter((task) => this.isImportant(this.getTaskPriority(task).toLowerCase()))
      .filter((task) => ['To Do', 'In progress'].includes(this.getTaskStatus(task)))
      .slice(0, 5);
  });

  dialog = viewChild.required<TaskPreviewComponent>('taskPreview');

  updateQuery(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  setStatusFilter(status: 'all' | 'To Do' | 'In progress' | 'Done') {
    this.selectedStatus.set(status);
  }

  setPriorityFilter(priority: 'all' | 'important' | 'other') {
    this.selectedPriority.set(priority);
  }

  openTask(task: NotionPage) {
    this.dialog().showDialog(task);
  }

  private getTaskTitle(task: NotionPage): string {
    return task.properties?.['Name']?.title?.[0]?.plain_text ?? 'Untitled task';
  }

  private getTaskStatus(task: NotionPage): string {
    return task.properties?.['Status']?.status?.name ?? 'Unknown';
  }

  private getTaskPriority(task: NotionPage): string {
    return (
      task.properties?.['Priority']?.select?.name ??
      task.properties?.['Priorytet']?.select?.name ??
      'No priority'
    );
  }

  private isImportant(priority: string): boolean {
    return (
      priority.includes('important') ||
      priority.includes('wazne') ||
      priority.includes('high') ||
      priority.includes('pilne')
    );
  }
}
