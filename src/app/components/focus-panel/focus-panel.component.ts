import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProductivityService } from '../../services/productivity.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';

@Component({
  selector: 'app-focus-panel',
  imports: [FormsModule],
  templateUrl: './focus-panel.component.html',
  styleUrl: './focus-panel.component.scss',
})
export class FocusPanelComponent {
  readonly productivity = inject(ProductivityService);
  private tasks = inject(HabticiaTasksService);
  private destroyRef = inject(DestroyRef);
  workMinutes = 25;
  breakMinutes = 5;
  taskStatus = signal<'loading' | 'available' | 'completed' | 'missing' | 'error'>('loading');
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
    effect((onCleanup) => {
      const session = this.productivity.session();
      this.completionError.set('');
      this.completionNotice.set('');
      this.completing.set(false);
      if (!session || session.state !== 'finished') return;
      this.taskStatus.set('loading');
      this.tasks.refreshTasks();
      const request = this.tasks
        .getTasks([], [], session.taskType === 'daily' ? 'dailys' : 'todos')
        .subscribe({
          next: (tasks) => {
            const task = tasks?.find((task) => task.id === session.taskId);
            this.taskStatus.set(
              !task
                ? 'missing'
                : task.completed
                  ? 'completed'
                  : task.type === 'daily' && (task.isDue !== true || task.unsupportedGroupTask)
                    ? 'missing'
                    : 'available',
            );
          },
          error: () => this.taskStatus.set('error'),
        });
      onCleanup(() => request.unsubscribe());
    });
    this.tasks.changes$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((change) => {
      if ('completed' in change && this.productivity.session()?.taskId === change.id) {
        this.taskStatus.set(change.completed ? 'completed' : 'available');
      }
    });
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
    if (session) this.productivity.start({ id: session.taskId, type: session.taskType }, phase);
  }
  completeTask() {
    const session = this.productivity.session();
    if (
      !session ||
      session.phase !== 'work' ||
      session.state !== 'finished' ||
      this.taskStatus() !== 'available' ||
      this.completing()
    )
      return;
    this.completing.set(true);
    this.completionError.set('');
    this.tasks
      .completeTask(session.taskId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (this.productivity.session()?.id !== session.id) return;
          this.completing.set(false);
          this.taskStatus.set('completed');
          this.completionNotice.set(
            'Zadanie wykonane w Habitica. Czas pracy jest zapisany osobno.',
          );
        },
        error: () => {
          if (this.productivity.session()?.id !== session.id) return;
          this.completing.set(false);
          this.completionError.set(
            'Nie udało się potwierdzić wykonania w Habitica. Zapisany czas pracy pozostaje zachowany.',
          );
        },
      });
  }
}
