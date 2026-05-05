import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { ProductivityGoals, UserService } from '../../services/user.service';

@Component({
  selector: 'app-settings',
  imports: [ButtonModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  private userService = inject(UserService);

  habiticaUserId = signal<string>('');
  habiticaApiKey = signal<string>('');

  dailyTarget = signal<number | null>(3);
  todoTarget = signal<number | null>(5);
  focusMinutesTarget = signal<number | null>(90);
  consistencyDaysTarget = signal<number | null>(5);

  isSaving = signal<boolean>(false);
  saveStatus = signal<'idle' | 'success' | 'error'>('idle');

  isSavingGoals = signal<boolean>(false);
  goalsStatus = signal<'idle' | 'success' | 'error'>('idle');
  isLoadingGoals = signal<boolean>(false);

  isValid = computed(() => {
    return this.habiticaUserId().length > 0 && this.habiticaApiKey().length > 0;
  });

  areGoalsValid = computed(() => {
    return [
      this.dailyTarget(),
      this.todoTarget(),
      this.focusMinutesTarget(),
      this.consistencyDaysTarget(),
    ].some((value) => typeof value === 'number' && value > 0);
  });

  ngOnInit() {
    this.loadGoals();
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
    if (!this.areGoalsValid()) return;

    this.isSavingGoals.set(true);
    this.goalsStatus.set('idle');

    this.userService.updateProductivityGoals(this.buildGoalsPayload()).subscribe({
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

  private loadGoals() {
    this.isLoadingGoals.set(true);

    this.userService.getProductivityGoals().subscribe({
      next: (response) => {
        this.applyGoals(response.goals);
        this.isLoadingGoals.set(false);
      },
      error: (err) => {
        console.warn('Could not load goals from API.', err);
        this.isLoadingGoals.set(false);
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
    if (Number.isNaN(value) || value < 0) return null;

    return value;
  }
}
