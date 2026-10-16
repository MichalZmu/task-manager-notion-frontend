import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { SortField } from '../models/notion-page.model';
import {
  CompleteHabiticaTaskResponse,
  HabiticaDaily,
  HabiticaTask,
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

  getTasks(
    priorities: string[] = [],
    sortFields: SortField[] = [],
  ): Observable<HabiticaTask[] | undefined> {
    const types = ['todos'];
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

    return this.httpClient
      .get<HabiticaTask[]>(`${this.apiUrl}/api/habitica/tasks`, httpOptions)
      .pipe(
        tap((data) => (this.tasks = data)),
        tap((data) => this.cacheTasks.set(queryKey, of(data))),
      );
  }

  completeTask(taskId: string): Observable<TaskCompletionResponse> {
    return this.setTaskCompletion(taskId, true);
  }

  reopenTask(taskId: string): Observable<TaskCompletionResponse> {
    return this.setTaskCompletion(taskId, false);
  }

  private setTaskCompletion(
    taskId: string,
    completed: boolean,
  ): Observable<TaskCompletionResponse> {
    const action = completed ? 'complete' : 'uncomplete';
    return this.httpClient
      .post<TaskCompletionResponse>(
        `${this.apiUrl}/api/habitica/tasks/${encodeURIComponent(taskId)}/${action}`,
        {},
        { headers: { Authorization: `Bearer ${this.authService.getToken()}` } },
      )
      .pipe(
        tap(() => {
          this.tasks = this.tasks.map((task) =>
            task.id === taskId ? { ...task, completed } : task,
          );
          this.cacheTasks.clear();
          this.cacheDailys.clear();
        }),
      );
  }

  updateTaskDifficulty(taskId: string, priority: number): Observable<TaskDifficultyResponse> {
    return this.httpClient
      .put<TaskDifficultyResponse>(
        `${this.apiUrl}/api/habitica/tasks/${encodeURIComponent(taskId)}/difficulty`,
        { priority },
        { headers: { Authorization: `Bearer ${this.authService.getToken()}` } },
      )
      .pipe(
        tap((result) => {
          this.tasks = this.tasks.map((task) =>
            task.id === taskId ? { ...task, priority: result.priority } : task,
          );
          this.cacheTasks.clear();
          this.cacheDailys.clear();
        }),
      );
  }

  refreshTasks() {
    this.cacheTasks.clear();
  }

  getDailys(
    statuses: string[] = [],
    priorities: string[] = [],
    sortFields: SortField[] = [],
  ): Observable<HabiticaDaily | undefined> {
    const queryKey = this.generateQueryKey(statuses, priorities, sortFields);

    if (this.cacheDailys.has(queryKey)) {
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

    return this.httpClient
      .get<HabiticaDaily>(`${this.apiUrl}/api/habitica/daily`, httpOptions)
      .pipe(
        tap((data) => (this.dailys = data)),
        tap((data) => this.cacheDailys.set(queryKey, of(data))),
      );
  }

  completeTask(taskId: string): Observable<CompleteHabiticaTaskResponse> {
    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.authService.getToken()}`,
      }),
    };

    return this.httpClient
      .post<CompleteHabiticaTaskResponse>(
        `${this.apiUrl}/api/habitica/tasks/${encodeURIComponent(taskId)}/complete`,
        {},
        httpOptions,
      )
      .pipe(tap(({ task }) => this.updateCachedTask(task)));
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

  private updateCachedTask(updatedTask: HabiticaTask) {
    this.tasks = this.tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task));
    this.cacheTasks.clear();
    this.cacheDailys.clear();
  }
}
