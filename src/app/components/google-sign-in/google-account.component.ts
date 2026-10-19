import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { skip, takeUntil } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { GoogleAuthService, GoogleStatus } from '../../services/google-auth.service';
import { GoogleSignInComponent } from './google-sign-in.component';

@Component({
  selector: 'app-google-account',
  imports: [GoogleSignInComponent],
  styleUrl: './google-sign-in.component.scss',
  template: ` <div aria-live="polite">
    @if (loading()) {
      <p>Sprawdzanie metod logowania…</p>
    }
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
      <button type="button" (click)="load()">Sprawdź ponownie</button>
    }
    @if (status(); as account) {
      @if (account.connected) {
        <p>
          Google połączone. Możesz logować się kontem Google{{
            account.hasPassword ? ' lub dotychczasowym hasłem' : ''
          }}.
        </p>
      } @else if (account.hasPassword) {
        <p>Google niepołączone. Potwierdź hasło i wybierz Google z tym samym adresem email.</p>
        <app-google-sign-in [linking]="true" (connected)="load()" />
      }
    }
  </div>`,
})
export class GoogleAccountComponent implements OnInit {
  private google = inject(GoogleAuthService);
  private auth = inject(AuthService);
  private destroy = inject(DestroyRef);
  readonly status = signal<GoogleStatus | null>(null);
  readonly error = signal('');
  readonly loading = signal(false);
  ngOnInit() {
    this.auth.authChanges$.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => {
      this.status.set(null);
      this.error.set('');
      this.load();
    });
  }
  load() {
    this.loading.set(true);
    this.error.set('');
    this.google
      .status()
      .pipe(takeUntil(this.auth.authChanges$.pipe(skip(1))), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (status) => {
          this.status.set(status);
          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.error.set(error.error?.error ?? 'Nie udało się sprawdzić połączenia Google.');
        },
      });
  }
}
