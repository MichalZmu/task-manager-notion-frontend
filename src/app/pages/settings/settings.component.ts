import { Component, computed, inject, signal } from '@angular/core';
import { MatGridListModule } from '@angular/material/grid-list';
import { ButtonModule } from 'primeng/button';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-settings',
  imports: [MatGridListModule, ButtonModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private userService = inject(UserService);

  // 1. Definicja Stanu (Sygnały)
  habiticaUserId = signal<string>('');
  habiticaApiKey = signal<string>('');

  isSaving = signal<boolean>(false);
  saveStatus = signal<'idle' | 'success' | 'error'>('idle');

  isValid = computed(() => {
    return this.habiticaUserId().length > 0 && this.habiticaApiKey().length > 0;
  });

  // Metody pomocnicze do aktualizacji sygnałów z poziomu template'u
  // (Potrzebne, bo event.target.value w HTML bywa problematyczny z typami)
  updateUserId(event: Event) {
    this.habiticaUserId.set((event.target as HTMLInputElement).value);
  }

  updateApiKey(event: Event) {
    this.habiticaApiKey.set((event.target as HTMLInputElement).value);
  }

  saveSettings() {
    // Odczytujemy wartości sygnałów nawiasami ()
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
