import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map, of, switchMap, tap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TableColumn } from '../../interfaces/table-clumn.interface';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { TableComponent } from '../../components/table/table.component';
import { HabiticaTask } from '../../models/habitica.model';

@Component({
  selector: 'app-habitica-tasks',
  imports: [TableComponent],
  templateUrl: './habitica-tasks.component.html',
  styleUrl: './habitica-tasks.component.scss',
})
export class HabiticaTasksComponent {
  private habticiaTasksService = inject(HabticiaTasksService);

  statuses = signal<string[]>([]);
  priorities = signal<string[]>([]);
  sortFields = signal<string[]>([]);

  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  private filters$ = toObservable(
    computed(() => ({
      statuses: this.statuses(),
      priorities: this.priorities(),
      sortFields: this.sortFields(),
    })),
  );


  private tasksSource$ = this.filters$.pipe(

    tap(() => {
      this.isLoading.set(true);
      this.errorMessage.set(null);
    }),



    switchMap((filters) =>
      this.habticiaTasksService.getTasks([], []).pipe(

        catchError((err) => {
          this.errorMessage.set('Failed to load tasks');
          return of([]); // Zwracamy pustą tablicę w razie błędu
        }),
      ),
    ),

    map((rawTasks) => {
      if (!rawTasks) return [];

      return rawTasks;
      // return rawTasks.map((t) => ({
      //   id: t.id,
      //   name: t.properties['Name'].title[0]?.plain_text,
      //   priority: t.properties['Priority'].select?.name,
      //   status: t.properties['Status'].status?.name,
      //   lastEdited: t.properties['Last edited time'].last_edited_time,
      // }));
    }),

    // D. Wyłączamy loading po zakończeniu (sukces lub błąd)
    tap(() => this.isLoading.set(false)),
  );

  // 4. Konwersja na Sygnał dla widoku
  // initialValue jest ważne, żeby sygnał miał co wyświetlić zanim przyjdą dane
  tableData = toSignal(this.tasksSource$, { initialValue: [] });

  // 5. Konfiguracja kolumn (bez zmian)
  readonly tableColumns: TableColumn<HabiticaTask>[] = [
    {
      field: 'id', // Musi pasować do klucza w TaskViewModel
      header: 'Nazwa zadania',
      type: 'text',
    },
    {
      field: 'text',
      header: 'Treść',
      type: 'text',
    },
  ];
  openDialog(task: any) {}
}
