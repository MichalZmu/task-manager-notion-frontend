import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, filter, forkJoin, fromEvent, map, merge, takeUntil } from 'rxjs';
import { AiReadResponse, AiSettings, AiSourceRef } from '../models/ai-resumption.model';
import { progressDateLabel } from '../models/task-progress.model';
import { AiApiService, aiErrorMessage } from './ai-api.service';
import { AuthService } from './auth.service';
import { UserService } from './user.service';

@Injectable()
export class TaskResumptionStore {
  private readonly api = inject(AiApiService);
  private readonly auth = inject(AuthService);
  private readonly destroy = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly cancelled = new Subject<void>();
  private readonly sourceCancelled = new Subject<void>();
  private token: string | null = null;
  private epoch = 0;
  private taskId = '';
  private revision = -1;
  private reloadPending = false;
  readonly settings = signal<AiSettings | null>(null);
  readonly response = signal<AiReadResponse | null>(null);
  readonly loading = signal(false);
  readonly pending = signal(false);
  readonly unavailable = signal(false);
  readonly error = signal('');
  readonly source = signal<{ title: string; text: string } | null>(null);
  readonly sourceLoading = signal(false);
  readonly sourceError = signal('');

  constructor() {
    const users = inject(UserService);
    const window = inject(DOCUMENT).defaultView;
    merge(this.auth.authChanges$, users.integrationChanges$, this.api.settingsChanged$)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.reset();
        this.load();
      });
    if (this.browser && window) {
      fromEvent(window, 'focus')
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.load());
      fromEvent<StorageEvent>(window, 'storage')
        .pipe(
          filter(({ key }) => key === 'auth_token' || key === null),
          takeUntilDestroyed(),
        )
        .subscribe(() => {
          this.reset();
          this.load();
        });
    }
  }
  private reset() {
    this.epoch++;
    this.cancelled.next();
    this.closeSource();
    this.settings.set(null);
    this.response.set(null);
    this.loading.set(false);
    this.pending.set(false);
    this.unavailable.set(false);
    this.error.set('');
    this.reloadPending = false;
  }
  private account() {
    const token = this.auth.getToken();
    if (token !== this.token) {
      this.token = token;
      this.reset();
    }
    return token;
  }
  private current(epoch: number, token: string) {
    return this.account() === token && this.epoch === epoch;
  }
  select(taskId: string, revision: number) {
    if (taskId === this.taskId && revision === this.revision) return;
    const changed = taskId !== this.taskId;
    this.taskId = taskId;
    this.revision = revision;
    if (changed) this.reset();
    this.load();
  }
  load(preserveError = false) {
    if (!this.browser || !this.taskId) return;
    const token = this.account();
    if (!token) return;
    if (this.loading() || this.pending()) {
      this.reloadPending = true;
      return;
    }
    const epoch = this.epoch;
    this.loading.set(true);
    if (!preserveError) this.error.set('');
    this.closeSource();
    forkJoin({ settings: this.api.settings(token), response: this.api.read(token, this.taskId) })
      .pipe(takeUntil(this.cancelled), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (value) => {
          if (!this.current(epoch, token)) return;
          this.settings.set(value.settings);
          this.response.set(value.response);
          this.loading.set(false);
          this.unavailable.set(false);
          this.refreshIfPending(preserveError);
        },
        error: (error) => {
          if (!this.current(epoch, token)) return;
          this.loading.set(false);
          this.report(error);
          this.refreshIfPending(true);
        },
      });
  }
  generate() {
    if (!this.browser) return;
    const token = this.account();
    if (
      !token ||
      !this.taskId ||
      this.loading() ||
      this.pending() ||
      this.unavailable() ||
      !this.settings()?.configured ||
      !this.settings()?.generationEnabled ||
      this.response()?.generating
    )
      return;
    this.mutate(token, this.api.generate(token, this.taskId, crypto.randomUUID()));
  }
  remove() {
    if (!this.browser) return;
    const token = this.account();
    if (!token || !this.taskId || this.loading() || this.pending() || !this.response()?.result)
      return;
    this.mutate(token, this.api.remove(token, this.taskId));
  }
  private mutate(token: string, request: Observable<AiReadResponse | void>) {
    const epoch = this.epoch;
    this.pending.set(true);
    this.error.set('');
    request.pipe(takeUntil(this.cancelled), takeUntilDestroyed(this.destroy)).subscribe({
      next: (value) => {
        if (!this.current(epoch, token)) return;
        this.pending.set(false);
        if (value) this.response.set(value);
        else this.response.set(null);
        this.reloadPending = false;
        this.load();
      },
      error: (error) => {
        if (!this.current(epoch, token)) return;
        this.pending.set(false);
        this.report(error);
        if (error instanceof HttpErrorResponse && error.error?.code === 'CONTEXT_CHANGED')
          this.reloadPending = true;
        this.refreshIfPending(true);
      },
    });
  }
  private refreshIfPending(preserveError: boolean) {
    if (this.reloadPending) {
      this.reloadPending = false;
      this.load(preserveError);
    }
  }
  private report(error: unknown) {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.reset();
      this.auth.logout();
      return;
    }
    if (error instanceof HttpErrorResponse && [403, 404].includes(error.status)) {
      this.unavailable.set(true);
      this.response.set(null);
      this.closeSource();
    }
    this.error.set(
      aiErrorMessage(error, 'Nie udało się odczytać lub przygotować analizy. Spróbuj ponownie.'),
    );
  }
  openSource(ref: AiSourceRef) {
    if (!this.browser) return;
    const token = this.account();
    if (!token || !this.taskId) return;
    this.closeSource();
    this.sourceLoading.set(true);
    const epoch = this.epoch;
    const request =
      ref.type === 'task'
        ? this.api
            .taskSource(token, this.taskId)
            .pipe(map(({ task }) => ({ title: `Opis zadania: ${task.name}`, text: task.notes })))
        : this.api
            .entrySource(token, this.taskId, ref.entryId)
            .pipe(
              map(({ entry }) => ({
                title: `Wpis z ${progressDateLabel(entry.workDate)}`,
                text: entry.description,
              })),
            );
    request
      .pipe(
        takeUntil(this.cancelled),
        takeUntil(this.sourceCancelled),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (source) => {
          if (!this.current(epoch, token)) return;
          this.source.set(source);
          this.sourceLoading.set(false);
        },
        error: (error) => {
          if (!this.current(epoch, token)) return;
          this.sourceLoading.set(false);
          if (error instanceof HttpErrorResponse && error.status === 401) {
            this.reset();
            this.auth.logout();
            return;
          }
          if (error instanceof HttpErrorResponse && [403, 404].includes(error.status))
            this.response.set(null);
          this.sourceError.set(aiErrorMessage(error, 'Nie udało się odczytać źródła.'));
        },
      });
  }
  closeSource() {
    this.sourceCancelled.next();
    this.source.set(null);
    this.sourceLoading.set(false);
    this.sourceError.set('');
  }
}
