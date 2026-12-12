import { AiSettingsComponent } from '../../components/ai-settings/ai-settings.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import { GoogleAccountComponent } from '../../components/google-sign-in/google-account.component';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { takeUntil } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { HabiticaIntegration, ProductivityGoals, UserService } from '../../services/user.service';
import { ProductivityService } from '../../services/productivity.service';

@Component({
  selector: 'app-settings',
  imports: [ButtonModule, GoogleAccountComponent, FormFieldComponent, AiSettingsComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  private userService = inject(UserService);
  private productivity = inject(ProductivityService);
  private destroyRef = inject(DestroyRef);

  integration = signal<HabiticaIntegration | null>(null);
  integrationLoading = signal(false);
  integrationError = signal('');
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
    return this.habiticaUserId().trim().length > 0 && this.habiticaApiKey().trim().length > 0;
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
    this.loadIntegration();
    this.productivity.accountChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.applyGoals({
        dailyTarget: null,
        todoTarget: null,
        focusMinutesTarget: null,
        consistencyDaysTarget: null,
      });
      this.habiticaUserId.set('');
      this.habiticaApiKey.set('');
      this.integration.set(null);
      this.integrationLoading.set(false);
      this.saveStatus.set('idle');
      this.isSaving.set(false);
      this.loadIntegration();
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
    if (!this.isValid() || this.isSaving() || this.integrationLoading()) return;

    this.isSaving.set(true);
    this.saveStatus.set('idle');

    this.userService
      .updateHabiticaSettings(this.habiticaUserId(), this.habiticaApiKey())
      .pipe(takeUntil(this.productivity.accountChanged$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.habiticaApiKey.set('');
          this.integration.set(response.integration);
          this.isSaving.set(false);
          this.saveStatus.set('success');
        },
        error: (err) => {
          this.integrationError.set(
            err.error?.error ??
              'Nie udało się zapisać integracji. Poprzednia konfiguracja pozostaje aktywna.',
          );
          this.isSaving.set(false);
          this.saveStatus.set('error');
        },
      });
  }

  loadIntegration() {
    if (this.integrationLoading()) return;
    this.integrationLoading.set(true);
    this.integrationError.set('');
    this.userService
      .getHabiticaSettings()
      .pipe(takeUntil(this.productivity.accountChanged$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.integration.set(response.integration);
          this.habiticaUserId.set(response.integration.habiticaUserId ?? '');
          this.habiticaApiKey.set('');
          this.integrationLoading.set(false);
        },
        error: (error) => {
          this.integrationLoading.set(false);
          this.integrationError.set(
            error.status === 401
              ? 'Sesja wygasła. Zaloguj się ponownie.'
              : 'Nie udało się sprawdzić integracji.',
          );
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

    return Number(rawValue);
  }
}
