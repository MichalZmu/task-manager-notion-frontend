import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, takeUntil } from 'rxjs';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { environment } from '../../environments/environment';
import { ProgressEntry, ProgressInput, ProgressPage } from '../models/task-progress.model';

// One instance per open panel: drafts and delayed responses never cross task contexts.
@Injectable()
export class TaskProgressService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private user = inject(UserService);
  private document = inject(DOCUMENT);
  private destroy = inject(DestroyRef);
  private reset$ = new Subject<void>();
  private readReset$ = new Subject<void>();
  private epoch = 0;
  private readVersion = 0;
  private taskId = '';
  private limit = 3;
  readonly contextRevision = signal(0);
  readonly entriesRevision = signal(0);
  readonly task = signal<ProgressPage['task'] | null>(null);
  readonly entries = signal<ProgressEntry[]>([]);
  readonly nextCursor = signal<string | null>(null);
  readonly loading = signal(false);
  readonly moreLoading = signal(false);
  readonly pending = signal(false);
  readonly error = signal('');
  readonly actionError = signal('');
  readonly unavailable = signal(false);
  readonly notice = signal('');

  constructor() {
    this.auth.authChanges$.pipe(takeUntilDestroyed()).subscribe(() => this.resetAndReload());
    this.user.integrationChanges$.pipe(takeUntilDestroyed()).subscribe(() => this.resetAndReload());
    const resume = (event: Event) => {
      if (event.type === 'focus' && event.target !== this.document.defaultView) return;
      if (!this.document.hidden) this.refresh();
    };
    this.document.addEventListener('visibilitychange', resume);
    this.document.defaultView?.addEventListener('focus', resume);
    const storage = () => this.resetAndReload();
    this.document.defaultView?.addEventListener('storage', storage);
    this.destroy.onDestroy(() => {
      this.document.removeEventListener('visibilitychange', resume);
      this.document.defaultView?.removeEventListener('focus', resume);
      this.document.defaultView?.removeEventListener('storage', storage);
    });
  }

  select(taskId: string, full: boolean) {
    const limit = full ? 20 : 3;
    if (taskId === this.taskId && limit === this.limit) return;
    this.taskId = taskId;
    this.limit = limit;
    this.resetAndReload();
  }

  private resetAndReload() {
    this.epoch++;
    this.reset$.next();
    this.readReset$.next();
    this.contextRevision.update((value) => value + 1);
    this.task.set(null);
    this.entries.set([]);
    this.nextCursor.set(null);
    this.pending.set(false);
    this.loading.set(false);
    this.moreLoading.set(false);
    this.unavailable.set(false);
    this.error.set('');
    this.actionError.set('');
    this.notice.set('');
    this.refresh();
  }

  private url() {
    return `${environment.apiUrl}/api/habitica/tasks/${encodeURIComponent(this.taskId)}/progress`;
  }

  refresh() {
    if (!this.loading() && !this.moreLoading()) this.load(false);
  }
  loadMore() {
    this.load(true);
  }

  private load(append: boolean, confirmedEntry?: ProgressEntry) {
    if (!this.document.defaultView) return;
    if (!this.taskId || this.pending() || (append && (this.moreLoading() || !this.nextCursor())))
      return;
    const token = this.auth.getToken();
    if (!token) {
      this.task.set(null);
      this.entries.set([]);
      this.error.set('Zaloguj się, aby otworzyć dziennik.');
      return;
    }
    this.readReset$.next();
    const version = ++this.readVersion;
    const epoch = this.epoch;
    const taskId = this.taskId;
    const cursor = append ? this.nextCursor() : null;
    this.loading.set(!append);
    this.moreLoading.set(append);
    this.error.set('');
    this.http
      .get<ProgressPage>(this.url(), {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: this.limit, ...(cursor ? { cursor } : {}) },
      })
      .pipe(takeUntil(this.reset$), takeUntil(this.readReset$), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (page) => {
          if (!this.current(epoch, taskId, token) || version !== this.readVersion) return;
          this.task.set(page.task);
          this.entries.update((previous) => {
            const entries = append
              ? [
                  ...previous,
                  ...page.entries.filter((entry) => !previous.some((old) => old.id === entry.id)),
                ]
              : [...page.entries];
            // A saved backdated step stays visible even outside the newest page.
            // The server cursor continues to load all intervening entries.
            if (
              this.limit > 3 &&
              confirmedEntry &&
              !entries.some((entry) => entry.id === confirmedEntry.id)
            )
              entries.push(confirmedEntry);
            return entries.sort(
              (a, b) =>
                b.workDate.localeCompare(a.workDate) ||
                b.createdAt.localeCompare(a.createdAt) ||
                b.id.localeCompare(a.id),
            );
          });
          this.nextCursor.set(page.nextCursor);
          this.unavailable.set(false);
          this.loading.set(false);
          this.moreLoading.set(false);
        },
        error: (error) => {
          if (!this.current(epoch, taskId, token) || version !== this.readVersion) return;
          this.loading.set(false);
          this.moreLoading.set(false);
          this.error.set(this.message(error));
          this.handleUnavailable(error);
        },
      });
  }

  save(input: ProgressInput, entryId: string | null, operationId: string, done: () => void) {
    const token = this.auth.getToken();
    if (!token || this.pending() || this.unavailable() || !this.task()) return;
    const options = { headers: { Authorization: `Bearer ${token}` } };
    const request = entryId
      ? this.http.put<{ entry: ProgressEntry }>(
          `${this.url()}/${encodeURIComponent(entryId)}`,
          input,
          options,
        )
      : this.http.post<{ entry: ProgressEntry }>(this.url(), { ...input, operationId }, options);
    this.mutate(request, token, done, entryId ? 'Zmiany zapisane.' : 'Postęp zapisany.');
  }

  remove(entryId: string, done: () => void) {
    const token = this.auth.getToken();
    if (!token || this.pending() || this.unavailable() || !this.task()) return;
    this.mutate(
      this.http.delete<{ id: string }>(`${this.url()}/${encodeURIComponent(entryId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      token,
      done,
      'Wpis usunięty.',
    );
  }

  private mutate(
    request: Observable<{ entry?: ProgressEntry; id?: string }>,
    token: string,
    done: () => void,
    notice: string,
  ) {
    const epoch = this.epoch;
    const taskId = this.taskId;
    this.readReset$.next();
    this.readVersion++;
    this.loading.set(false);
    this.moreLoading.set(false);
    this.pending.set(true);
    this.actionError.set('');
    this.notice.set('');
    request.pipe(takeUntil(this.reset$), takeUntilDestroyed(this.destroy)).subscribe({
      next: (result) => {
        if (!this.current(epoch, taskId, token)) return;
        this.pending.set(false);
        this.notice.set(notice);
        this.entriesRevision.update((value) => value + 1);
        done();
        this.load(false, result.entry);
      },
      error: (error) => {
        if (!this.current(epoch, taskId, token)) return;
        this.pending.set(false);
        this.actionError.set(this.message(error));
        this.handleUnavailable(error);
      },
    });
  }

  private current(epoch: number, taskId: string, token: string) {
    return epoch === this.epoch && taskId === this.taskId && token === this.auth.getToken();
  }

  private message(error: HttpErrorResponse) {
    return typeof error.error?.error === 'string'
      ? error.error.error
      : 'Nie udało się połączyć z dziennikiem. Spróbuj ponownie.';
  }

  private handleUnavailable(error: HttpErrorResponse) {
    if (error.error?.code === 'TASK_UNAVAILABLE') {
      this.unavailable.set(true);
      this.task.set(null);
      this.entries.set([]);
      this.nextCursor.set(null);
      this.contextRevision.update((value) => value + 1);
      this.error.set(this.message(error));
    }
    if (error.status === 401) this.auth.logout();
  }
}
