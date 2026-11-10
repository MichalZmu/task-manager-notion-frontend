import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, filter, fromEvent, merge, takeUntil } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { UserService } from './user.service';

export interface DayPriority {
  source: 'habitica' | 'own';
  id: string;
}

export interface DayPlan {
  priorities: DayPriority[];
  habiticaConfigured: boolean;
}

@Injectable({ providedIn: 'root' })
export class DayPlanService {
  private readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly changed = new Subject<void>();
  private readonly url = `${environment.apiUrl}/api/day-plan`;
  private token: string | null = null;
  private refreshPending = false;
  readonly plan = signal<DayPlan | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly priorities = computed(() => this.plan()?.priorities ?? []);
  readonly habiticaConfigured = computed(() => this.plan()?.habiticaConfigured ?? null);

  constructor() {
    const window = inject(DOCUMENT).defaultView;
    const users = inject(UserService);
    if (!this.browser || !window) return;
    this.syncAccount();
    merge(
      this.auth.authChanges$,
      fromEvent<StorageEvent>(window, 'storage').pipe(
        filter(({ key }) => key === 'auth_token' || key === null),
      ),
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        const previous = this.token;
        const token = this.syncAccount();
        if (token && token !== previous) this.load();
      });
    merge(fromEvent(window, 'focus'), users.integrationChanges$)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.load());
  }

  load(preserveError = false) {
    if (!this.browser) return;
    const token = this.syncAccount();
    if (!token) return;
    if (this.saving() || this.loading()) {
      this.refreshPending = true;
      return;
    }
    if (!preserveError) this.error.set('');
    this.loading.set(true);
    this.http
      .get<DayPlan>(this.url, this.options(token))
      .pipe(takeUntil(this.changed), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (plan) => {
          if (!this.isCurrent(token)) return;
          this.plan.set(plan);
          this.loading.set(false);
          this.refreshIfPending(preserveError);
        },
        error: (error) => {
          if (!this.isCurrent(token)) return;
          this.loading.set(false);
          this.report(error, 'Nie udało się wczytać priorytetów.');
          this.refreshIfPending(true);
        },
      });
  }

  isPinned(source: DayPriority['source'], id: string) {
    return this.priorities().some((item) => item.source === source && item.id === id);
  }

  disabled(source: DayPriority['source'], id: string) {
    return (
      !this.plan() ||
      this.loading() ||
      this.saving() ||
      (!this.isPinned(source, id) && this.priorities().length >= 3)
    );
  }

  toggle(source: DayPriority['source'], id: string) {
    if (!this.browser) return;
    const token = this.syncAccount();
    if (!token || this.disabled(source, id)) return;
    this.saving.set(true);
    this.error.set('');
    this.http
      .put<DayPlan>(
        `${this.url}/priority`,
        {
          source,
          id,
          pinned: !this.isPinned(source, id),
        },
        this.options(token),
      )
      .pipe(takeUntil(this.changed), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (plan) => {
          if (!this.isCurrent(token)) return;
          this.plan.set(plan);
          this.saving.set(false);
          this.refreshIfPending(false);
        },
        error: (error) => {
          if (!this.isCurrent(token)) return;
          this.saving.set(false);
          this.report(error, 'Nie udało się zapisać priorytetu.');
          this.refreshPending = false;
          if (this.token) this.load(true);
        },
      });
  }

  private refreshIfPending(preserveError: boolean) {
    if (!this.refreshPending) return;
    this.refreshPending = false;
    this.load(preserveError);
  }

  private syncAccount() {
    const token = this.auth.getToken();
    if (token !== this.token) {
      this.token = token;
      this.changed.next();
      this.plan.set(null);
      this.loading.set(false);
      this.saving.set(false);
      this.error.set('');
      this.refreshPending = false;
    }
    return token;
  }

  private isCurrent(token: string) {
    return this.syncAccount() === token;
  }

  private options(token: string) {
    return { headers: { Authorization: `Bearer ${token}` } };
  }

  private report(error: unknown, fallback: string) {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        this.auth.logout();
        return;
      }
      if (typeof error.error?.error === 'string') {
        this.error.set(error.error.error);
        return;
      }
    }
    this.error.set(fallback);
  }
}
