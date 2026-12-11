import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Subject, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AiReadResponse, AiSettings } from '../models/ai-resumption.model';
import { ProgressEntry } from '../models/task-progress.model';

@Injectable({ providedIn: 'root' })
export class AiApiService {
  private readonly http = inject(HttpClient);
  readonly settingsChanged$ = new Subject<void>();
  private readonly settingsUrl = `${environment.apiUrl}/api/user/openai`;
  private options(token: string) {
    return { headers: { Authorization: `Bearer ${token}` } };
  }
  private url(taskId: string) {
    return `${environment.apiUrl}/api/habitica/tasks/${encodeURIComponent(taskId)}/resumption`;
  }
  settings(token: string) {
    return this.http.get<AiSettings>(this.settingsUrl, this.options(token));
  }
  saveKey(token: string, apiKey: string) {
    return this.http
      .put<AiSettings>(this.settingsUrl, { apiKey }, this.options(token))
      .pipe(tap(() => this.settingsChanged$.next()));
  }
  deleteKey(token: string) {
    return this.http
      .delete<void>(this.settingsUrl, this.options(token))
      .pipe(tap(() => this.settingsChanged$.next()));
  }
  read(token: string, taskId: string) {
    return this.http.get<AiReadResponse>(this.url(taskId), this.options(token));
  }
  generate(token: string, taskId: string, operationId: string) {
    return this.http.post<AiReadResponse>(this.url(taskId), { operationId }, this.options(token));
  }
  remove(token: string, taskId: string) {
    return this.http.delete<void>(this.url(taskId), this.options(token));
  }
  entrySource(token: string, taskId: string, entryId: string) {
    return this.http.get<{ entry: ProgressEntry }>(
      `${environment.apiUrl}/api/habitica/tasks/${encodeURIComponent(taskId)}/progress/${encodeURIComponent(entryId)}`,
      this.options(token),
    );
  }
  taskSource(token: string, taskId: string) {
    return this.http.get<{ task: { name: string; notes: string } }>(
      this.url(taskId) + '/task',
      this.options(token),
    );
  }
}

export function aiErrorMessage(error: unknown, fallback: string): string {
  return error instanceof HttpErrorResponse && typeof error.error?.error === 'string'
    ? error.error.error
    : fallback;
}
