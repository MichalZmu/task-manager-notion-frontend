import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { defer, map, Observable, of, Subject, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { SortField } from '../models/notion-page.model';
import {
  HabiticaDaily,
  HabiticaTask,
  HabiticaTaskQueryType,
  HabiticaTodoInput,
  HabiticaTodoOptions,
} from '../models/habitica.model';

export interface Task {
  id: string;
  name: string;
  priority: string;
  status: string;
  description: string;
}

export interface TaskCompletionResponse {
  id: string;
  completed: boolean;
}

export interface TaskDifficultyResponse {
  id: string;
  priority: number;
}

@Injectable({
  providedIn: 'root',
})
export class HabticiaTasksService {
  private apiUrl = environment.apiUrl;
  private httpClient = inject(HttpClient);
  private authService = inject(AuthService);
  tasks: HabiticaTask[] = [];
  dailys: HabiticaDaily | undefined = undefined;
  private cacheDailys = new Map<string, Observable<HabiticaDaily>>();
  private cacheTasks = new Map<string, Observable<HabiticaTask[]>>();
  private cacheVersion = 0;
  private accountToken: string | null | undefined;
  private completionOperations = new Map<string, string>();
  readonly changes$ = new Subject<TaskCompletionResponse | TaskDifficultyResponse>();

  private ensureAccount() {
    const token = this.authService.getToken();
    if (token !== this.accountToken) {
      this.accountToken = token;
      this.completionOperations.clear();
      this.tasks = [];
      this.dailys = undefined;
      this.refreshTasks();
    }
    return token;
  }

  getTasks(
    priorities: string[] = [],
    sortFields: SortField[] = [],
    type: HabiticaTaskQueryType = 'todos',
  ): Observable<HabiticaTask[] | undefined> {
    const account = this.ensureAccount();
    const types = [type];
    const queryKey = this.generateQueryKey([], priorities, sortFields, types);

    if (this.cacheTasks.has(queryKey)) {
      const cache = this.cacheTasks.get(queryKey);
      return cache ? cache : of([]);
    }

    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.authService.getToken()}`,
      }),
      params: new HttpParams().set('priorities', priorities.join(',')).set('type', types.join(',')),
    };

    if (sortFields?.length) {
      const sortParam = sortFields.map((s) => `${s.property}:${s.direction}`).join(',');
      httpOptions.params = httpOptions.params.set('sort', sortParam);
    }

    return defer(() => {
      const version = this.cacheVersion;
      return this.httpClient
        .get<HabiticaTask[]>(`${this.apiUrl}/api/habitica/tasks`, httpOptions)
        .pipe(
          tap((data) => {
            if (version !== this.cacheVersion || account !== this.authService.getToken()) return;
            if (type === 'todos') this.tasks = data;
            this.cacheTasks.set(queryKey, of(data));
          }),
        );
    });
  }

  completeTask(taskId: string): Observable<TaskCompletionResponse> {
    return this.setTaskCompletion(taskId, true);
  }

  getTodoOptions() {
    const account = this.ensureAccount();
    return this.httpClient.get<HabiticaTodoOptions>(
      `${this.apiUrl}/api/habitica/tasks/todo-options`,
      {
        headers: { Authorization: `Bearer ${account}` },
      },
    );
  }

  createTodo(input: HabiticaTodoInput) {
    const account = this.ensureAccount();
    return this.httpClient
      .post<{ id: string }>(`${this.apiUrl}/api/habitica/tasks`, input, {
        headers: { Authorization: `Bearer ${account}` },
      })
      .pipe(
        map((result) => {
          if (!result?.id) throw new Error('Brak potwierdzenia zapisu To Do.');
          return result;
        }),
        tap(() => {
          if (account === this.authService.getToken()) this.refreshTasks();
        }),
      );
  }

  reopenTask(taskId: string): Observable<TaskCompletionResponse> {
    return this.setTaskCompletion(taskId, false);
  }

  private setTaskCompletion(
    taskId: string,
    completed: boolean,
  ): Observable<TaskCompletionResponse> {
    const account = this.ensureAccount();
    const action = completed ? 'complete' : 'uncomplete';
    const key = `${taskId}:${completed}`;
    const operationId = this.completionOperations.get(key) ?? crypto.randomUUID();
    this.completionOperations.set(key, operationId);
    return this.httpClient
      .post<TaskCompletionResponse>(
        `${this.apiUrl}/api/habitica/tasks/${encodeURIComponent(taskId)}/${action}`,
        { operationId },
        { headers: { Authorization: `Bearer ${this.authService.getToken()}` } },
      )
      .pipe(
        map((result) => {
          if (result.id !== taskId || result.completed !== completed) {
            throw new Error('Habitica nie potwierdziła zmiany ukończenia.');
          }
          return result;
        }),
        tap((result) => {
          if (account !== this.authService.getToken()) return;
          this.completionOperations.delete(key);
          this.tasks = this.tasks.map((task) =>
            task.id === taskId ? { ...task, completed: result.completed } : task,
          );
          this.refreshTasks();
          this.changes$.next(result);
        }),
      );
  }

  updateTaskDifficulty(taskId: string, priority: number): Observable<TaskDifficultyResponse> {
    const account = this.ensureAccount();
    return this.httpClient
      .put<TaskDifficultyResponse>(
        `${this.apiUrl}/api/habitica/tasks/${encodeURIComponent(taskId)}/difficulty`,
        { priority },
        { headers: { Authorization: `Bearer ${this.authService.getToken()}` } },
      )
      .pipe(
        tap((result) => {
          if (account !== this.authService.getToken()) return;
          this.tasks = this.tasks.map((task) =>
            task.id === taskId ? { ...task, priority: result.priority } : task,
          );
          this.refreshTasks();
          this.changes$.next(result);
        }),
      );
  }

  refreshTasks() {
    this.cacheVersion++;
    this.cacheTasks.clear();
    this.cacheDailys.clear();
  }

  getDailys(
    statuses: string[] = [],
    priorities: string[] = [],
    sortFields: SortField[] = [],
    fresh = false,
  ): Observable<HabiticaDaily | undefined> {
    const account = this.ensureAccount();
    const queryKey = this.generateQueryKey(statuses, priorities, sortFields);

    if (!fresh && this.cacheDailys.has(queryKey)) {
      const cache = this.cacheDailys.get(queryKey);
      return cache ? cache : of(undefined);
    }

    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.authService.getToken()}`,
      }),
      params: new HttpParams()
        .set('statuses', statuses.join(','))
        .set('priorities', priorities.join(',')),
    };

    if (sortFields?.length) {
      const sortParam = sortFields.map((s) => `${s.property}:${s.direction}`).join(',');
      httpOptions.params = httpOptions.params.set('sort', sortParam);
    }

    return defer(() => {
      const version = this.cacheVersion;
      return this.httpClient
        .get<HabiticaDaily>(`${this.apiUrl}/api/habitica/daily`, httpOptions)
        .pipe(
          tap((data) => {
            if (version !== this.cacheVersion || account !== this.authService.getToken()) return;
            this.dailys = data;
            this.cacheDailys.set(queryKey, of(data));
          }),
        );
    });
  }

  private generateQueryKey(
    statuses: string[],
    priorities: string[],
    sortFields: SortField[],
    types: string[] = [],
  ): string {
    return JSON.stringify({
      statuses: [...statuses].sort(),
      priorities: [...priorities].sort(),
      types: [...types].sort(),
      sortFields: sortFields.map((f) => `${f.property}-${f.direction}`).sort(),
    });
  }
}
