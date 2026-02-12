import { Component, computed, inject, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-settings',
  imports: [ButtonModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private userService = inject(UserService);

  habiticaUserId = signal<string>('');
  habiticaApiKey = signal<string>('');

  isSaving = signal<boolean>(false);
  saveStatus = signal<'idle' | 'success' | 'error'>('idle');

  isValid = computed(() => {
    return this.habiticaUserId().length > 0 && this.habiticaApiKey().length > 0;
  });

  updateUserId(event: Event) {
    this.habiticaUserId.set((event.target as HTMLInputElement).value);
  }

  updateApiKey(event: Event) {
    this.habiticaApiKey.set((event.target as HTMLInputElement).value);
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
}
