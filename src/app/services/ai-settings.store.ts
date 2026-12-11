import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, filter, fromEvent, takeUntil } from 'rxjs';
import { AiSettings } from '../models/ai-resumption.model';
import { AiApiService, aiErrorMessage } from './ai-api.service';
import { AuthService } from './auth.service';

@Injectable()
export class AiSettingsStore {
  private readonly api = inject(AiApiService);
  private readonly auth = inject(AuthService);
  private readonly destroy = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly cancelled = new Subject<void>();
  private token: string | null = null;
  private epoch = 0;
  readonly settings = signal<AiSettings | null>(null);
  readonly keyDraft = signal('');
  readonly loading = signal(false);
  readonly pending = signal(false);
  readonly unavailable = signal(false);
  readonly error = signal('');
  readonly notice = signal('');

  constructor() {
    const window = inject(DOCUMENT).defaultView;
    this.auth.authChanges$.pipe(takeUntilDestroyed()).subscribe(() => {
      this.reset();
      this.load();
    });
    if (this.browser && window)
      fromEvent<StorageEvent>(window, 'storage')
        .pipe(
          filter(({ key }) => key === 'auth_token' || key === null),
          takeUntilDestroyed(),
        )
        .subscribe(() => {
          this.reset();
          this.load();
        });
    this.api.settingsChanged$.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.pending()) return;
      this.reset();
      this.load();
    });
  }
  private reset() {
    this.epoch++;
    this.cancelled.next();
    this.settings.set(null);
    this.keyDraft.set('');
    this.loading.set(false);
    this.pending.set(false);
    this.unavailable.set(false);
    this.error.set('');
    this.notice.set('');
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
  load() {
    if (!this.browser) return;
    const token = this.account();
    if (!token || this.loading() || this.pending()) return;
    const epoch = this.epoch;
    this.loading.set(true);
    this.error.set('');
    this.api
      .settings(token)
      .pipe(takeUntil(this.cancelled), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (settings) => {
          if (!this.current(epoch, token)) return;
          this.settings.set(settings);
          this.loading.set(false);
          this.unavailable.set(false);
        },
        error: (error) => {
          if (!this.current(epoch, token)) return;
          this.loading.set(false);
          this.report(error);
        },
      });
  }
  save() {
    if (!this.browser) return;
    const token = this.account();
    if (!token || this.loading() || this.pending() || this.unavailable()) return;
    const key = this.keyDraft().trim();
    if (key.length < 16 || key.length > 1024) {
      this.error.set('Podaj klucz API o długości od 16 do 1024 znaków.');
      return;
    }
    this.keyDraft.set('');
    this.mutate(token, this.api.saveKey(token, key), 'Klucz OpenAI zapisany.');
  }
  remove() {
    if (!this.browser) return;
    const token = this.account();
    if (!token || this.loading() || this.pending() || !this.settings()?.configured) return;
    this.mutate(token, this.api.deleteKey(token), 'Klucz usunięty. Zapisane analizy pozostają.');
  }
  private mutate(token: string, request: Observable<unknown>, notice: string) {
    const epoch = this.epoch;
    this.pending.set(true);
    this.error.set('');
    this.notice.set('');
    request.pipe(takeUntil(this.cancelled), takeUntilDestroyed(this.destroy)).subscribe({
      next: () => {
        if (!this.current(epoch, token)) return;
        this.pending.set(false);
        this.notice.set(notice);
        this.load();
      },
      error: (error) => {
        if (!this.current(epoch, token)) return;
        this.pending.set(false);
        this.report(error);
      },
    });
  }
  private report(error: unknown) {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.reset();
      this.auth.logout();
      return;
    }
    this.unavailable.set(error instanceof HttpErrorResponse && error.status === 404);
    this.error.set(aiErrorMessage(error, 'Nie udało się odczytać lub zapisać ustawień OpenAI.'));
  }
}
