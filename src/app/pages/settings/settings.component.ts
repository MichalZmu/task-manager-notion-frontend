import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { takeUntil } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { ProductivityGoals, UserService } from '../../services/user.service';
import { ProductivityService } from '../../services/productivity.service';

@Component({
  selector: 'app-settings',
  imports: [ButtonModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  private userService = inject(UserService);
  private productivity = inject(ProductivityService);
  private destroyRef = inject(DestroyRef);

  habiticaUserId = signal<string>('');
  habiticaApiKey = signal<string>('');

  dailyTarget = signal<number | null>(null);
  todoTarget = signal<number | null>(null);
  focusMinutesTarget = signal<number | null>(null);
  consistencyDaysTarget = signal<number | null>(null);

  isSaving = signal<boolean>(false);
  saveStatus = signal<'idle' | 'success' | 'error'>('idle');

  isSavingGoals = signal<boolean>(false);
  goalsStatus = signal<'idle' | 'success' | 'error'>('idle');
  isLoadingGoals = signal<boolean>(false);
  goalsLoadError = signal(false);

  isValid = computed(() => {
    return this.habiticaUserId().length > 0 && this.habiticaApiKey().length > 0;
  });

  areGoalsValid = computed(() => {
    return [
      [this.dailyTarget(), Number.MAX_SAFE_INTEGER],
      [this.todoTarget(), Number.MAX_SAFE_INTEGER],
      [this.focusMinutesTarget(), 1440],
      [this.consistencyDaysTarget(), 7],
    ].every(
      ([value, max]) => value === null || (Number.isInteger(value) && value >= 1 && value <= max!),
    );
  });

  ngOnInit() {
    this.loadGoals();
    this.productivity.accountChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.applyGoals({
        dailyTarget: null,
        todoTarget: null,
        focusMinutesTarget: null,
        consistencyDaysTarget: null,
      });
      this.habiticaUserId.set('');
      this.habiticaApiKey.set('');
      this.goalsStatus.set('idle');
      this.isSavingGoals.set(false);
      this.loadGoals();
    });
  }

  updateUserId(event: Event) {
    this.habiticaUserId.set((event.target as HTMLInputElement).value);
  }

  updateApiKey(event: Event) {
    this.habiticaApiKey.set((event.target as HTMLInputElement).value);
  }

  updateDailyTarget(event: Event) {
    this.dailyTarget.set(this.parseNumberInput(event));
  }

  updateTodoTarget(event: Event) {
    this.todoTarget.set(this.parseNumberInput(event));
  }

  updateFocusMinutesTarget(event: Event) {
    this.focusMinutesTarget.set(this.parseNumberInput(event));
  }

  updateConsistencyDaysTarget(event: Event) {
    this.consistencyDaysTarget.set(this.parseNumberInput(event));
  }

  saveSettings() {
    if (!this.isValid()) return;

    this.isSaving.set(true);
    this.saveStatus.set('idle');

    this.userService
      .updateHabiticaSettings(this.habiticaUserId(), this.habiticaApiKey())
      .pipe(takeUntil(this.productivity.accountChanged$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.saveStatus.set('success');
        },
        error: (err) => {
          console.error(err);
          this.isSaving.set(false);
          this.saveStatus.set('error');
        },
      });
  }

  saveGoals() {
    if (
      !this.areGoalsValid() ||
      this.goalsLoadError() ||
      this.isLoadingGoals() ||
      this.isSavingGoals()
    )
      return;

    this.isSavingGoals.set(true);
    this.goalsStatus.set('idle');

    this.userService
      .updateProductivityGoals(this.buildGoalsPayload())
      .pipe(takeUntil(this.productivity.accountChanged$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.applyGoals(response.goals);
          this.isSavingGoals.set(false);
          this.goalsStatus.set('success');
        },
        error: (err) => {
          console.error(err);
          this.isSavingGoals.set(false);
          this.goalsStatus.set('error');
        },
      });
  }

  loadGoals() {
    this.isLoadingGoals.set(true);
    this.goalsLoadError.set(false);

    this.userService
      .getProductivityGoals()
      .pipe(takeUntil(this.productivity.accountChanged$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.applyGoals(response.goals);
          this.isLoadingGoals.set(false);
        },
        error: (err) => {
          console.warn('Could not load goals from API.', err);
          this.isLoadingGoals.set(false);
          this.goalsLoadError.set(true);
        },
      });
  }

  private buildGoalsPayload(): ProductivityGoals {
    return {
      dailyTarget: this.dailyTarget(),
      todoTarget: this.todoTarget(),
      focusMinutesTarget: this.focusMinutesTarget(),
      consistencyDaysTarget: this.consistencyDaysTarget(),
    };
  }

  private applyGoals(goals: ProductivityGoals | undefined) {
    if (!goals) return;

    this.dailyTarget.set(goals.dailyTarget ?? null);
    this.todoTarget.set(goals.todoTarget ?? null);
    this.focusMinutesTarget.set(goals.focusMinutesTarget ?? null);
    this.consistencyDaysTarget.set(goals.consistencyDaysTarget ?? null);
  }

  private parseNumberInput(event: Event): number | null {
    const rawValue = (event.target as HTMLInputElement).value.trim();
    if (!rawValue) return null;

    const value = Number(rawValue);
    return value;
  }
}
