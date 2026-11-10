import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, concatMap, finalize, of, takeUntil } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import {
  defaultPreferences,
  FocusSession,
  FocusState,
  FocusSummary,
  FocusTaskType,
  HabiticaPreferences,
  PreferencesPatch,
} from '../models/productivity.model';
import { warsawDate } from '../utils/habitica-date';

function mergePatch(base: PreferencesPatch, patch: PreferencesPatch): PreferencesPatch {
  return {
    ...base,
    ...patch,
    ...(patch.todos ? { todos: { ...base.todos, ...patch.todos } } : {}),
    ...(patch.dailys ? { dailys: { ...base.dailys, ...patch.dailys } } : {}),
    ...(patch.pomodoro ? { pomodoro: { ...base.pomodoro, ...patch.pomodoro } } : {}),
  };
}

@Injectable({ providedIn: 'root' })
export class ProductivityService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private document = inject(DOCUMENT);
  private destroyRef = inject(DestroyRef);
  private token: string | null | undefined;
  private epoch = 0;
  private reset$ = new Subject<void>();
  private writes$ = new Subject<{ patch: PreferencesPatch; epoch: number }>();
  private dirty: PreferencesPatch = {};
  private readVersion = 0;
  private focusVersion = 0;
  private summaryVersion = 0;
  private monotonicAnchor = 0;
  private serverAnchor = 0;
  private expiryRequested = '';
  readonly accountChanged$ = new Subject<void>();
  readonly focusSaved$ = new Subject<void>();
  readonly preferences = signal<HabiticaPreferences>(defaultPreferences());
  readonly preferencesLoading = signal(false);
  readonly preferencesSaving = signal(0);
  readonly preferencesError = signal('');
  readonly session = signal<FocusSession | null>(null);
  readonly focusLoading = signal(false);
  readonly focusPending = signal(false);
  readonly focusError = signal('');
  readonly focusConfirmed = signal(false);
  readonly remainingSeconds = signal(0);
  readonly summary = signal<FocusSummary | null>(null);
  readonly summaryLoading = signal(false);
  readonly summaryError = signal('');
  readonly summaryDate = signal(warsawDate()!);
  readonly hasActiveSession = computed(() =>
    ['running', 'paused'].includes(this.session()?.state ?? ''),
  );

  constructor() {
    this.writes$
      .pipe(
        concatMap(({ patch, epoch }) => {
          if (epoch !== this.epoch || !this.token) return of(null);
          return this.http
            .put<{ preferences: HabiticaPreferences }>(
              `${environment.apiUrl}/api/user/habitica-preferences`,
              patch,
              { headers: this.headers() },
            )
            .pipe(
              takeUntil(this.reset$),
              catchError(() => {
                if (epoch === this.epoch)
                  this.preferencesError.set(
                    'Ustawienia działają lokalnie. Nie udało się zapisać ich na koncie.',
                  );
                return of(null);
              }),
              finalize(() => {
                if (epoch === this.epoch) this.preferencesSaving.update((n) => n - 1);
              }),
            )
            .pipe(
              concatMap((result) => {
                if (result && epoch === this.epoch) {
                  // Remove only fields that have not been changed again while this request ran.
                  for (const key of Object.keys(patch) as (keyof PreferencesPatch)[]) {
                    if (key === 'pinnedTaskIds') {
                      if (JSON.stringify(this.dirty[key]) === JSON.stringify(patch[key]))
                        delete this.dirty[key];
                    } else {
                      const dirtyFields = this.dirty[key] as Record<string, unknown> | undefined;
                      for (const [field, value] of Object.entries(patch[key] ?? {})) {
                        if (dirtyFields && dirtyFields[field] === value) delete dirtyFields[field];
                      }
                      if (dirtyFields && !Object.keys(dirtyFields).length) delete this.dirty[key];
                    }
                  }
                  if (!Object.keys(this.dirty).length) this.preferencesError.set('');
                }
                return of(result);
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
    this.auth.authChanges$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.syncAccount());
    const win = this.document.defaultView;
    const resume = () => {
      if (this.document.hidden || this.syncAccount()) return;
      this.loadFocus();
      this.loadSummary();
    };
    const storage = () => this.syncAccount();
    this.document.addEventListener('visibilitychange', resume);
    win?.addEventListener('focus', resume);
    win?.addEventListener('storage', storage);
    const interval = win?.setInterval(() => {
      if (!this.syncAccount()) this.tick();
    }, 1000);
    this.destroyRef.onDestroy(() => {
      this.document.removeEventListener('visibilitychange', resume);
      win?.removeEventListener('focus', resume);
      win?.removeEventListener('storage', storage);
      win?.clearInterval(interval);
    });
  }

  private headers() {
    return { Authorization: `Bearer ${this.token}` };
  }
  private syncAccount() {
    const token = this.document.defaultView ? this.auth.getToken() : null;
    if (token === this.token) return false;
    this.epoch++;
    this.reset$.next();
    this.token = token;
    this.dirty = {};
    this.preferences.set(defaultPreferences());
    this.preferencesSaving.set(0);
    this.preferencesError.set('');
    this.session.set(null);
    this.summary.set(null);
    this.focusConfirmed.set(false);
    this.focusPending.set(false);
    this.focusError.set('');
    this.summaryError.set('');
    this.preferencesLoading.set(false);
    this.focusLoading.set(false);
    this.summaryLoading.set(false);
    this.remainingSeconds.set(0);
    this.accountChanged$.next();
    if (token) this.refresh();
    return true;
  }

  refresh() {
    if (this.syncAccount()) return;
    if (!this.token) return;
    this.loadPreferences();
    this.loadFocus();
    this.loadSummary();
  }

  loadPreferences() {
    if (!this.token || this.preferencesSaving() || Object.keys(this.dirty).length) return;
    const epoch = this.epoch;
    const version = ++this.readVersion;
    this.preferencesLoading.set(true);
    this.http
      .get<{ preferences: HabiticaPreferences }>(
        `${environment.apiUrl}/api/user/habitica-preferences`,
        { headers: this.headers() },
      )
      .pipe(takeUntil(this.reset$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (epoch !== this.epoch || version !== this.readVersion) return;
          this.preferences.set(result.preferences);
          this.preferencesLoading.set(false);
          this.preferencesError.set('');
        },
        error: () => {
          if (epoch !== this.epoch || version !== this.readVersion) return;
          this.preferencesLoading.set(false);
          this.preferencesError.set(
            'Nie udało się odczytać ustawień konta. Widoczne są ustawienia lokalne.',
          );
        },
      });
  }

  patchPreferences(patch: PreferencesPatch) {
    if (this.syncAccount()) return;
    this.readVersion++;
    this.preferencesLoading.set(false);
    this.preferences.update((value) => mergePatch(value, patch) as HabiticaPreferences);
    this.dirty = mergePatch(this.dirty, patch);
    if (!this.token) {
      this.preferencesError.set('Zaloguj się, aby zapisać ustawienia na koncie.');
      return;
    }
    this.preferencesSaving.update((n) => n + 1);
    this.writes$.next({ patch, epoch: this.epoch });
  }

  retryPreferences() {
    if (Object.keys(this.dirty).length) this.patchPreferences(this.dirty);
    else this.loadPreferences();
  }

  loadFocus(preserveError = false) {
    if (!this.token || this.focusPending()) return;
    const epoch = this.epoch;
    const version = ++this.focusVersion;
    this.focusLoading.set(true);
    this.http
      .get<FocusState>(`${environment.apiUrl}/api/focus`, { headers: this.headers() })
      .pipe(takeUntil(this.reset$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (epoch !== this.epoch || version !== this.focusVersion) return;
          this.applyFocus(result);
          if (!preserveError) this.focusError.set('');
          this.focusLoading.set(false);
        },
        error: () => {
          if (epoch !== this.epoch || version !== this.focusVersion) return;
          this.focusLoading.set(false);
          this.focusConfirmed.set(false);
          this.focusError.set('Brak potwierdzenia stanu Pomodoro. Odtwórz stan z serwera.');
        },
      });
  }

  private applyFocus(result: FocusState) {
    const previous = this.session();
    this.serverAnchor = Date.parse(result.serverNow);
    this.monotonicAnchor = performance.now();
    this.session.set(result.session);
    if (
      result.session?.phase === 'work' &&
      result.session.state === 'finished' &&
      (previous?.id !== result.session.id || previous?.version !== result.session.version)
    ) {
      this.focusSaved$.next();
    }
    this.focusConfirmed.set(true);
    this.expiryRequested = '';
    this.tick();
  }

  private tick() {
    const session = this.session();
    if (!session) return;
    const now = this.serverAnchor + performance.now() - this.monotonicAnchor;
    const elapsed =
      session.elapsedMs +
      (session.state === 'running' && session.runningSince
        ? Math.max(0, now - Date.parse(session.runningSince))
        : 0);
    this.remainingSeconds.set(Math.max(0, Math.ceil(session.plannedSeconds - elapsed / 1000)));
    if (
      session.state === 'running' &&
      elapsed >= session.plannedSeconds * 1000 &&
      !this.focusLoading() &&
      !this.focusPending() &&
      this.expiryRequested !== session.id
    ) {
      this.expiryRequested = session.id;
      this.loadFocus();
      this.loadSummary();
    }
  }

  start(task: { id: string; type: FocusTaskType }, phase: 'work' | 'break' = 'work') {
    if (
      this.syncAccount() ||
      !this.token ||
      this.focusPending() ||
      !this.focusConfirmed() ||
      this.hasActiveSession()
    )
      return;
    this.mutate('/api/focus', {
      taskId: task.id,
      taskType: task.type,
      phase,
      operationId: crypto.randomUUID(),
      ...(phase === 'break' ? { previousSessionId: this.session()?.id } : {}),
    });
  }

  action(action: 'pause' | 'resume' | 'finish' | 'cancel') {
    if (this.syncAccount()) return;
    const session = this.session();
    if (!session || !this.hasActiveSession() || this.focusPending() || !this.focusConfirmed())
      return;
    this.mutate(`/api/focus/${session.id}/action`, {
      action,
      version: session.version,
      operationId: crypto.randomUUID(),
    });
  }

  private mutate(path: string, body: unknown) {
    const epoch = this.epoch;
    this.focusVersion++;
    this.focusLoading.set(false);
    this.focusPending.set(true);
    this.focusError.set('');
    this.http
      .post<FocusState>(`${environment.apiUrl}${path}`, body, { headers: this.headers() })
      .pipe(takeUntil(this.reset$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (epoch !== this.epoch) return;
          this.focusPending.set(false);
          this.applyFocus(result);
          this.loadSummary();
        },
        error: (error) => {
          if (epoch !== this.epoch) return;
          this.focusPending.set(false);
          this.focusConfirmed.set(false);
          this.focusError.set(
            error.error?.error ?? 'Nie potwierdzono operacji. Odtwarzanie stanu z serwera…',
          );
          this.loadFocus(true);
          this.loadSummary();
        },
      });
  }

  loadSummary(date = warsawDate()!) {
    if (!this.token) return;
    const epoch = this.epoch;
    const version = ++this.summaryVersion;
    this.summaryDate.set(date);
    this.summaryLoading.set(true);
    this.http
      .get<FocusSummary>(`${environment.apiUrl}/api/focus/summary`, {
        headers: this.headers(),
        params: { date },
      })
      .pipe(takeUntil(this.reset$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (epoch !== this.epoch || version !== this.summaryVersion) return;
          this.summary.set(result);
          this.summaryLoading.set(false);
          this.summaryError.set('');
        },
        error: () => {
          if (epoch !== this.epoch || version !== this.summaryVersion) return;
          this.summary.set(null);
          this.summaryLoading.set(false);
          this.summaryError.set('Nie udało się pobrać zapisanego czasu.');
        },
      });
  }
}
