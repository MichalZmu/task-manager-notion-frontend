import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, takeUntil } from 'rxjs';
import { AuthService } from './auth.service';
import { ProductivityService } from './productivity.service';
import { FocusTaskStatistics, FocusTaskType, FocusWeekSummary } from '../models/productivity.model';
import { focusWeekStart } from '../utils/focus-statistics';
import { environment } from '../../environments/environment';

// Scoped to the statistics section; never writes the dashboard's daily summary.
@Injectable()
export class FocusStatisticsService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private productivity = inject(ProductivityService);
  private document = inject(DOCUMENT);
  private destroyRef = inject(DestroyRef);
  private reset$ = new Subject<void>();
  private token: string | null | undefined;
  private epoch = 0;
  private weekVersion = 0;
  private taskVersion = 0;
  readonly currentWeek = signal(focusWeekStart());
  readonly week = signal(this.currentWeek());
  readonly selectedTask = signal<{ taskId: string; taskType: FocusTaskType } | null>(null);
  readonly report = signal<FocusWeekSummary | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly details = signal<FocusTaskStatistics | null>(null);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal('');
  readonly moreLoading = signal(false);
  readonly moreError = signal('');

  constructor() {
    this.auth.authChanges$.pipe(takeUntilDestroyed()).subscribe(() => this.syncAccount());
    this.productivity.accountChanged$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.syncAccount());
    this.productivity.focusSaved$.pipe(takeUntilDestroyed()).subscribe(() => this.refresh());
    const win = this.document.defaultView;
    const resume = () => {
      if (!this.document.hidden) this.refresh();
    };
    const storage = () => this.syncAccount();
    this.document.addEventListener('visibilitychange', resume);
    win?.addEventListener('focus', resume);
    win?.addEventListener('storage', storage);
    const timer = win?.setInterval(() => {
      if (this.syncAccount()) return;
      if (this.updateCalendar()) this.refresh();
    }, 30000);
    this.destroyRef.onDestroy(() => {
      this.document.removeEventListener('visibilitychange', resume);
      win?.removeEventListener('focus', resume);
      win?.removeEventListener('storage', storage);
      win?.clearInterval(timer);
    });
  }

  select(week: string, task: ReturnType<typeof this.selectedTask>) {
    const changed =
      this.week() !== week || JSON.stringify(this.selectedTask()) !== JSON.stringify(task);
    this.week.set(week);
    this.selectedTask.set(task);
    if (changed) this.refresh();
  }

  private updateCalendar() {
    const current = focusWeekStart();
    if (current === this.currentWeek()) return false;
    if (this.week() === this.currentWeek()) this.week.set(current);
    this.currentWeek.set(current);
    return true;
  }

  private syncAccount() {
    const token = this.document.defaultView ? this.auth.getToken() : null;
    if (token === this.token) return false;
    this.token = token;
    this.epoch++;
    this.reset$.next();
    this.report.set(null);
    this.details.set(null);
    this.loading.set(false);
    this.detailsLoading.set(false);
    this.moreLoading.set(false);
    this.error.set('');
    this.detailsError.set('');
    this.moreError.set('');
    if (token) this.refresh();
    return true;
  }

  refresh() {
    if (this.syncAccount()) return;
    this.updateCalendar();
    this.loadWeek();
    this.loadDetails();
  }

  private options(params: Record<string, string>) {
    return { headers: { Authorization: `Bearer ${this.token}` }, params };
  }

  private loadWeek() {
    const version = ++this.weekVersion;
    const epoch = this.epoch;
    this.report.set(null);
    this.error.set('');
    this.loading.set(!!this.token);
    if (!this.token) return;
    this.http
      .get<FocusWeekSummary>(
        `${environment.apiUrl}/api/focus/week`,
        this.options({ date: this.week() }),
      )
      .pipe(takeUntil(this.reset$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (report) => {
          if (epoch !== this.epoch || version !== this.weekVersion) return;
          this.report.set(report);
          this.loading.set(false);
        },
        error: () => {
          if (epoch !== this.epoch || version !== this.weekVersion) return;
          this.error.set('Nie udało się pobrać raportu skupienia.');
          this.loading.set(false);
        },
      });
  }

  loadDetails(append = false) {
    if (this.syncAccount()) return;
    if (append && this.moreLoading()) return;
    const task = this.selectedTask();
    const cursor = append ? this.details()?.nextCursor : null;
    if (append && !cursor) return;
    const version = ++this.taskVersion;
    const epoch = this.epoch;
    if (!append) {
      this.details.set(null);
      this.detailsError.set('');
      this.moreLoading.set(false);
    }
    this.moreError.set('');
    this.detailsLoading.set(!append && !!task && !!this.token);
    if (!task || !this.token) return;
    this.moreLoading.set(append);
    this.http
      .get<FocusTaskStatistics>(
        `${environment.apiUrl}/api/focus/task`,
        this.options({
          ...task,
          date: this.week(),
          ...(cursor ? { cursor } : {}),
        }),
      )
      .pipe(takeUntil(this.reset$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (epoch !== this.epoch || version !== this.taskVersion) return;
          this.details.update((previous) =>
            append && previous
              ? {
                  ...result,
                  sessions: [
                    ...previous.sessions,
                    ...result.sessions.filter(
                      (row) => !previous.sessions.some((old) => old.id === row.id),
                    ),
                  ],
                }
              : result,
          );
          this.detailsLoading.set(false);
          this.moreLoading.set(false);
        },
        error: () => {
          if (epoch !== this.epoch || version !== this.taskVersion) return;
          if (append) this.moreError.set('Nie udało się pobrać kolejnych sesji. Spróbuj ponownie.');
          else this.detailsError.set('Nie udało się pobrać czasu zadania.');
          this.detailsLoading.set(false);
          this.moreLoading.set(false);
        },
      });
  }
}
