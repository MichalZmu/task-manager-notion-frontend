import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, of, shareReplay, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { SortField } from '../models/notion-page.model';
import {
  HabiticaHistoryDto,
  HabiticaHistoryItemDto,
} from '../interfaces/habitica-history.interface';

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
export class HabiticaHistoryService {
  private apiUrl = environment.apiUrl;
  private httpClient = inject(HttpClient);
  private authService = inject(AuthService);
  history: HabiticaHistoryItemDto[] = [];
  private cacheHistory = new Map<string, Observable<HabiticaHistoryDto>>();

  getHistory(types: string[] = [], limit: number = 50): Observable<HabiticaHistoryDto> {
    const queryKey = this.generateQueryKey([], [], [], types, limit);

    if (!this.cacheHistory.has(queryKey)) {
      const httpOptions = {
        headers: new HttpHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.authService.getToken()}`,
        }),
        params: new HttpParams().set('type', types.join(',')).set('limit', limit),
      };

      const request$ = this.httpClient
        .get<HabiticaHistoryDto>(`${this.apiUrl}/api/habitica/history`, httpOptions)
        .pipe(
          tap((data) => (this.history = data.data)),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
      this.cacheHistory.set(queryKey, request$);
    }
    return this.cacheHistory.get(queryKey) ?? of();
  }

  private generateQueryKey(
    statuses: string[],
    priorities: string[],
    sortFields: SortField[],
    types: string[] = [],
    limit: number = 50,
  ): string {
    return JSON.stringify({
      statuses: [...statuses].sort(),
      priorities: [...priorities].sort(),
      types: [...types].sort(),
      limit,
      sortFields: sortFields.map((f) => `${f.property}-${f.direction}`).sort(),
    });
  }
}
