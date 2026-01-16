import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map, of, switchMap, tap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TableColumn } from '../../interfaces/table-clumn.interface';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';

export interface HabiticaTask {
  id: string;
  status: string;
  lastEdited: Date;
  link?: string;
  name: string;
}

@Component({
  selector: 'app-habitica-tasks',
  imports: [],
  templateUrl: './habitica-tasks.component.html',
  styleUrl: './habitica-tasks.component.scss',
})
export class HabiticaTasksComponent {
  private habticiaTasksService = inject(HabticiaTasksService);

  // 1. Sygnały sterujące (Twoje filtry)
  statuses = signal<string[]>([]);
  priorities = signal<string[]>([]);
  sortFields = signal<string[]>([]);

  // Sygnały stanu UI
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  // 2. Łączymy filtry w jeden strumień zmian
  // Kiedy którykolwiek z tych sygnałów się zmieni, ten Observable wyemituje nową wartość
  private filters$ = toObservable(
    computed(() => ({
      statuses: this.statuses(),
      priorities: this.priorities(),
      sortFields: this.sortFields(),
    })),
  );

  // 3. Główna logika (The Pipeline)
  private tasksSource$ = this.filters$.pipe(
    // A. Resetujemy stan przed nowym zapytaniem
    tap(() => {
      this.isLoading.set(true);
      this.errorMessage.set(null);
    }),

    // B. switchMap anuluje poprzednie zapytanie, jeśli filtry zmienią się szybko
    // i strzela do serwisu z nowymi parametrami
    switchMap((filters) =>
      this.habticiaTasksService.getTasks([], [], []).pipe(
        // Obsługa błędów per zapytanie (żeby nie ubić głównego strumienia)
        catchError((err) => {
          this.errorMessage.set('Failed to load tasks');
          return of([]); // Zwracamy pustą tablicę w razie błędu
        }),
      ),
    ),

    // C. ADAPTER: Tutaj mapujemy dane z Notion na nasz TaskViewModel
    map((rawTasks) => {
      // Jeśli rawTasks jest null/undefined (np. po błędzie), zwróć pustą tablicę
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
      field: 'name', // Musi pasować do klucza w TaskViewModel
      header: 'Nazwa zadania',
      type: 'text',
    },
    {
      field: 'status',
      header: 'Status',
      type: 'text',
    },
    {
      field: 'lastEdited',
      header: 'Ostatnia aktualizacja',
      type: 'date', // To uruchomi Twój pipe `timeUntilLastEdit`
    },
  ];
  openDialog(task: any) {}
}
