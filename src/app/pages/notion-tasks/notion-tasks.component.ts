import { Component, inject, viewChild } from '@angular/core';
import { TableComponent } from '../../components/table/table.component';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { NotionPage, NotionProperties } from '../../models/notion-page.model';
import { TableColumn } from '../../interfaces/table-clumn.interface';
import { map, of, startWith } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { TaskPreviewComponent } from '../../components/task-preview/task-preview.component';

@Component({
  selector: 'app-notion-tasks',
  imports: [TableComponent],
  templateUrl: './notion-tasks.component.html',
  styleUrl: './notion-tasks.component.scss',
})
export class NotionTasksComponent {
  private notionService = inject(NotionTasksService);

  columns: TableColumn<NotionProperties>[] = [
    {
      field: 'properties.Name.title.0.plain_text', // Przykładowa głęboka ścieżka Notion
      header: 'Nazwa zadania',
      type: 'text',
    },
    {
      field: 'properties.Status.status.name', // Tu wchodzimy w Status -> status -> name
      header: 'Status',
      type: 'text',
    },
  ];

  private importantTasks$ = this.notionService
    .getTasks(['To Do', 'In progress'], ['Ważne/pilne'], [])
    .pipe(
      map((data) => ({ data, loading: false, error: null })),
      catchError((err) => of({ data: [], loading: false, error: 'Błąd pobierania' })),
      startWith({ data: [], loading: true, error: null }),
    );

  importantTasks = toSignal(this.importantTasks$, {
    initialValue: { data: [], loading: true, error: null },
  });

  private regularTasks$ = this.notionService
    .getTasks(['To Do', 'In progress'], [], [{ property: 'Status', direction: 'asc' }])
    .pipe(
      map((data) => ({ data, loading: false, error: null })),
      catchError((err) => of({ data: [], loading: false, error: 'Błąd pobierania' })),
      startWith({ data: [], loading: true, error: null }),
    );

  regularTasks = toSignal(this.regularTasks$, {
    initialValue: { data: [], loading: true, error: null },
  });

  dialog = viewChild.required<TaskPreviewComponent>('taskPreview');

  openDialog(task: NotionPage) {
    this.dialog().showDialog(task);
  }

  protected openTask($event: any) {}
}
