import { InfoTooltipComponent } from '../info-tooltip/info-tooltip.component';
import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Observable,
  Subject,
  catchError,
  filter,
  map,
  merge,
  of,
  startWith,
  switchMap,
  takeUntil,
} from 'rxjs';
import { FocusSession, focusTaskLabel } from '../../models/productivity.model';
import { AuthService } from '../../services/auth.service';
import { MyTasksService } from '../../services/my-tasks.service';
import { ProductivityService } from '../../services/productivity.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';

type TaskStatus = 'loading' | 'available' | 'completed' | 'missing' | 'error';

@Component({
  selector: 'app-focus-panel',
  imports: [FormsModule, InfoTooltipComponent],
  templateUrl: './focus-panel.component.html',
  styleUrl: './focus-panel.component.scss',
})
export class FocusPanelComponent {
  readonly productivity = inject(ProductivityService);
  private tasks = inject(HabticiaTasksService);
  private ownTasks = inject(MyTasksService);
  private auth = inject(AuthService);
  private retryOwnStatus = new Subject<void>();
  readonly focusTaskLabel = focusTaskLabel;
  private destroyRef = inject(DestroyRef);
  workMinutes = 25;
  breakMinutes = 5;
  taskStatus = signal<TaskStatus>('loading');
  ownCompletionConfigured = signal(false);
  canComplete = computed(
    () =>
      !this.disabled() &&
      !this.completing() &&
      this.taskStatus() === 'available' &&
      (this.productivity.session()?.taskType !== 'own' || this.ownCompletionConfigured()),
  );
  completing = signal(false);
  completionError = signal('');
  completionNotice = signal('');
  timer = computed(() => {
    const seconds = this.productivity.remainingSeconds();
    return `${Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
  });
  status = computed(() => {
    const session = this.productivity.session();
    if (!session) return 'Wybierz „Skup się” przy zadaniu.';
    const phase = session.phase === 'work' ? 'Praca' : 'Przerwa';
    return `${phase}: ${session.state === 'paused' ? 'pauza' : session.state === 'finished' ? 'zakończona' : session.state === 'cancelled' ? 'anulowana' : 'w toku'}`;
  });
  disabled = computed(
    () =>
      this.productivity.focusPending() ||
      this.productivity.focusLoading() ||
      !this.productivity.focusConfirmed(),
  );

  constructor() {
    effect(() => {
      const settings = this.productivity.preferences().pomodoro;
      this.workMinutes = settings.workMinutes;
      this.breakMinutes = settings.breakMinutes;
    });
    let previousId: string | undefined;
    effect((onCleanup) => {
      const session = this.productivity.session();
      if (session?.id !== previousId) {
        previousId = session?.id;
        this.completionError.set('');
        this.completionNotice.set('');
        this.completing.set(false);
        this.ownCompletionConfigured.set(false);
      }
      if (!session || session.state !== 'finished') return;
      this.taskStatus.set('loading');
      const token = this.auth.getToken();
      const request =
        session.taskType === 'own'
          ? this.watchOwnStatus(session, token)
          : this.watchHabiticaStatus(session);
      const subscription = request
        .pipe(takeUntil(this.productivity.accountChanged$))
        .subscribe(({ status, completionConfigured }) => {
          if (!this.isCurrent(session, token)) return;
          this.taskStatus.set(status);
          this.ownCompletionConfigured.set(completionConfigured);
        });
      onCleanup(() => subscription.unsubscribe());
    });
    this.tasks.changes$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((change) => {
      const session = this.productivity.session();
      if ('completed' in change && session?.taskType !== 'own' && session?.taskId === change.id) {
        this.taskStatus.set(change.completed ? 'completed' : 'available');
      }
    });
  }

  private isCurrent(session: FocusSession, token: string | null) {
    return this.productivity.session()?.id === session.id && this.auth.getToken() === token;
  }

  private watchOwnStatus(session: FocusSession, token: string | null) {
    if (!token) return of({ status: 'missing' as const, completionConfigured: false });
    return merge(
      this.retryOwnStatus,
      this.ownTasks.focusChanges$.pipe(
        filter(
          (change) =>
            change.token === token && (!change.cardId || change.cardId === session.taskId),
        ),
      ),
    ).pipe(
      startWith(undefined),
      switchMap(() =>
        this.ownTasks.getFocusStatus(token, session.taskId).pipe(
          map(({ completed, completionConfigured }) => ({
            status: completed ? ('completed' as const) : ('available' as const),
            completionConfigured,
          })),
          catchError((error: HttpErrorResponse) =>
            of({
              status: error.status === 404 ? ('missing' as const) : ('error' as const),
              completionConfigured: false,
            }),
          ),
          startWith({ status: 'loading' as const, completionConfigured: false }),
        ),
      ),
    );
  }

  private watchHabiticaStatus(session: FocusSession) {
    this.tasks.refreshTasks();
    return this.tasks.getTasks([], [], session.taskType === 'daily' ? 'dailys' : 'todos').pipe(
      map((tasks) => {
        const task = tasks?.find((task) => task.id === session.taskId);
        const status: TaskStatus = !task
          ? 'missing'
          : task.completed
            ? 'completed'
            : task.type === 'daily' && (task.isDue !== true || task.unsupportedGroupTask)
              ? 'missing'
              : 'available';
        return { status, completionConfigured: true };
      }),
      catchError(() => of({ status: 'error' as const, completionConfigured: false })),
    );
  }

  retryStatus() {
    if (this.productivity.session()?.taskType === 'own') this.retryOwnStatus.next();
    else this.productivity.loadFocus();
  }

  validSettings() {
    return (
      Number.isInteger(this.workMinutes) &&
      this.workMinutes >= 1 &&
      this.workMinutes <= 120 &&
      Number.isInteger(this.breakMinutes) &&
      this.breakMinutes >= 1 &&
      this.breakMinutes <= 60
    );
  }
  saveSettings() {
    if (this.validSettings())
      this.productivity.patchPreferences({
        pomodoro: { workMinutes: this.workMinutes, breakMinutes: this.breakMinutes },
      });
  }
  next(phase: 'work' | 'break') {
    const session = this.productivity.session();
    if (session && !this.disabled() && (phase === 'break' || this.taskStatus() === 'available')) {
      this.productivity.start({ id: session.taskId, type: session.taskType }, phase);
    }
  }

  completeTask() {
    const session = this.productivity.session();
    if (!session || session.phase !== 'work' || session.state !== 'finished' || !this.canComplete())
      return;
    const token = this.auth.getToken();
    const own = session.taskType === 'own';
    if (own && !token) return;
    this.completing.set(true);
    this.completionError.set('');
    const request: Observable<unknown> =
      own && token
        ? this.ownTasks.completeCard(token, session.taskId)
        : this.tasks.completeTask(session.taskId);
    request
      .pipe(takeUntil(this.productivity.accountChanged$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (!this.isCurrent(session, token)) return;
          this.completing.set(false);
          this.taskStatus.set('completed');
          this.completionNotice.set(
            own
              ? 'Karta ukończona. Czas pracy jest zapisany osobno.'
              : 'Zadanie wykonane w Habitica. Czas pracy jest zapisany osobno.',
          );
        },
        error: () => {
          if (!this.isCurrent(session, token)) return;
          this.completing.set(false);
          this.completionError.set(
            own
              ? 'Nie udało się ukończyć karty. Zapisany czas pracy pozostaje zachowany.'
              : 'Nie udało się potwierdzić wykonania w Habitica. Zapisany czas pracy pozostaje zachowany.',
          );
          if (own) this.retryOwnStatus.next();
        },
      });
  }
}
