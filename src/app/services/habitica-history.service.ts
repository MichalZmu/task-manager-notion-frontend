import { UserService } from './user.service';
import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  BehaviorSubject,
  catchError,
  defer,
  filter,
  map,
  Observable,
  of,
  startWith,
  switchMap,
  takeUntil,
  tap,
  throwError,
} from 'rxjs';
import { AuthService } from './auth.service';
import { HabticiaTasksService } from './habitica-tasks.service';
import { environment } from '../../environments/environment';
import {
  HabiticaHistoryDto,
  HabiticaHistoryItemDto,
  HistorySummary,
} from '../interfaces/habitica-history.interface';

export interface HistoryRead<T> {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  unauthorized: boolean;
}
@Injectable({ providedIn: 'root' })
export class HabiticaHistoryService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private user = inject(UserService);
  private tasks = inject(HabticiaTasksService);
  private document = inject(DOCUMENT);
  private destroy = inject(DestroyRef);
  private revision = new BehaviorSubject(0);
  readonly updates$ = this.revision.asObservable();
  history: HabiticaHistoryItemDto[] = [];

  constructor() {
    this.auth.authChanges$.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => this.refresh());
    this.user.integrationChanges$.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => {
      this.tasks.refreshTasks();
      this.refresh();
    });
    this.tasks.changes$.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => this.refresh());
    const resume = () => {
      if (!this.document.hidden) this.refresh();
    };
    const win = this.document.defaultView;
    this.document.addEventListener('visibilitychange', resume);
    win?.addEventListener('focus', resume);
    win?.addEventListener('storage', resume);
    this.destroy.onDestroy(() => {
      this.document.removeEventListener('visibilitychange', resume);
      win?.removeEventListener('focus', resume);
      win?.removeEventListener('storage', resume);
    });
  }
  refresh() {
    this.auth.getToken();
    this.tasks.refreshTasks();
    this.history = [];
    this.revision.next(this.revision.value + 1);
  }
  private read<T>(path: string, params: Record<string, string | number>) {
    return defer(() => {
      const token = this.auth.getToken();
      if (!token) return throwError(() => new HttpErrorResponse({ status: 401 }));
      const revision = this.revision.value;
      return this.http
        .get<T>(`${environment.apiUrl}/api/habitica/${path}`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        })
        .pipe(
          takeUntil(this.revision.pipe(filter((v) => v !== revision))),
          filter(() => token === this.auth.getToken()),
        );
    });
  }
  getHistory(
    types: string[] = [],
    limit = 50,
    start?: string,
    end?: string,
  ): Observable<HabiticaHistoryDto> {
    return this.read<HabiticaHistoryDto>('history', {
      type: types.join(','),
      limit,
      ...(start && end ? { start, end } : {}),
    }).pipe(tap((data) => (this.history = data.data)));
  }
  getSummary(start?: string, end?: string) {
    return this.read<HistorySummary>('history/summary', start && end ? { start, end } : {});
  }
  private watch<T>(request: () => Observable<T>): Observable<HistoryRead<T>> {
    return this.revision.pipe(
      switchMap(() =>
        request().pipe(
          map((data) => ({ data, loading: false, error: null, unauthorized: false })),
          catchError((error: HttpErrorResponse) => {
            if (error.status === 401 && this.auth.getToken()) this.auth.logout();
            return of({
              data: undefined,
              loading: false,
              error:
                error.status === 401
                  ? 'Sesja wygasła. Zaloguj się ponownie.'
                  : 'Nie udało się pobrać historii. Spróbuj ponownie.',
              unauthorized: error.status === 401,
            });
          }),
          startWith({ data: undefined, loading: true, error: null, unauthorized: false }),
        ),
      ),
    );
  }
  watchHistory(types: string[] = [], limit = 50) {
    return this.watch(() => this.getHistory(types, limit));
  }
  watchSummary(start?: string, end?: string) {
    return this.watch(() => this.getSummary(start, end));
  }
}
