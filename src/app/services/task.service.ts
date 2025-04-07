import { inject, Injectable, Pipe } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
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
export class TaskService {
  private apiUrl = environment.apiUrl;

  private httpClient = inject(HttpClient);
  private authService = inject(AuthService)
 

  getTasks(statuses: string[] = [], priorities: string[] = [], sortFields: SortField[] = []): Observable<NotionPage[]> {
    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${(this.authService.getToken())}`
      }),
      params: new HttpParams().set('statuses', statuses.join(',')).set('priorities', priorities.join(','))
    };


    if (sortFields?.length) {
      const sortParam = sortFields.map(s => `${s.property}:${s.direction}`).join(',');
      httpOptions.params = httpOptions.params.set('sort', sortParam);
    }

    console.log('httpOptions: ', httpOptions)
    return this.httpClient.get<NotionObject>(`${this.apiUrl}/api/tasks`, httpOptions).pipe(map(obj => obj.results));
  }
}
