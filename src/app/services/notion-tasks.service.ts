import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { map, Observable, of, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { NotionObject, NotionPage, SortField } from '../models/notion-page.model';

export interface Task {
  id: string;
  name: string;
  priority: string;
  status: string;
  description: string;
}

@Injectable({
  providedIn: 'root',
})
export class NotionTasksService {
  private apiUrl = environment.apiUrl;
  private httpClient = inject(HttpClient);
  private authService = inject(AuthService);
  tasks: NotionPage[] = [];
  private cache = new Map<string, Observable<NotionPage[]>>();

  fetchTasks(statuses: string[] = [], priorities: string[] = [], sortFields: SortField[] = []) {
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

    console.log('httpOptions: ', httpOptions);
    return this.httpClient
      .get<NotionObject>(`${this.apiUrl}/api/tasks`, httpOptions)
      .pipe(map((obj) => obj.results))
      .pipe(tap((data) => (this.tasks = data)));
  }

  getTasks(
    statuses: string[] = [],
    priorities: string[] = [],
    sortFields: SortField[] = [],
  ): Observable<NotionPage[] | undefined> {
    const queryKey = this.generateQueryKey(statuses, priorities, sortFields);

    if (this.cache.has(queryKey)) {
      const cache = this.cache.get(queryKey);
      return cache ? cache : of(undefined);
    }

    return this.fetchTasks(statuses, priorities, sortFields).pipe(
      tap((data) => this.cache.set(queryKey, of(data))),
    );
  }

  private generateQueryKey(
    statuses: string[],
    priorities: string[],
    sortFields: SortField[],
  ): string {
    return JSON.stringify({
      statuses: [...statuses].sort(),
      priorities: [...priorities].sort(),
      sortFields: sortFields.map((f) => `${f.property}-${f.direction}`).sort(),
    });
  }
}
