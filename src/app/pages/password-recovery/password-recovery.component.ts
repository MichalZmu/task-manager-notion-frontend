import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-password-recovery',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  styleUrls: ['../login/login.component.scss'],
  template: ` <div class="login-container">
    <section class="login-card">
      <div class="login-header">
        <h2>{{ reset ? 'Ustaw nowe hasło' : 'Odzyskaj dostęp' }}</h2>
      </div>
      @if (message()) {
        <p role="status">{{ message() }}</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()">
          @if (!reset) {
            <div class="form-group">
              <label for="reset-email">Email</label>
              <input
                id="reset-email"
                type="email"
                autocomplete="email"
                formControlName="email"
                required
              />
            </div>
          } @else {
            <div class="form-group">
              <label for="new-password">Nowe hasło (6–72 znaków)</label>
              <input
                id="new-password"
                type="password"
                autocomplete="new-password"
                formControlName="password"
                required
                minlength="6"
                maxlength="72"
              />
            </div>
            <div class="form-group">
              <label for="repeat-password">Powtórz hasło</label>
              <input
                id="repeat-password"
                type="password"
                autocomplete="new-password"
                formControlName="confirmPassword"
                required
                aria-describedby="password-match"
              />
              @if (form.hasError('matching') && form.controls.confirmPassword.touched) {
                <p id="password-match" class="validation-message" role="alert">
                  Hasła muszą być identyczne.
                </p>
              }
            </div>
          }
          @if (error()) {
            <p class="error-message" role="alert">{{ error() }}</p>
          }
          <button class="login-button" type="submit" [disabled]="pending() || form.invalid">
            {{ pending() ? 'Przetwarzanie…' : reset ? 'Zmień hasło' : 'Wyślij link' }}
          </button>
        </form>
      }
      <p><a routerLink="/auth/login">Wróć do logowania i rejestracji</a></p>
      @if (reset) {
        <a routerLink="/forgot-password">Poproś o nowy link</a>
      }
    </section>
  </div>`,
})
export class PasswordRecoveryComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  readonly reset = this.route.snapshot.data['reset'] === true;
  private token = this.route.snapshot.queryParamMap.get('token') ?? '';
  pending = signal(false);
  error = signal('');
  message = signal('');
  form = new FormGroup(
    {
      email: new FormControl('', this.reset ? [] : [Validators.required, Validators.email]),
      password: new FormControl(
        '',
        this.reset ? [Validators.required, Validators.minLength(6), Validators.maxLength(72)] : [],
      ),
      confirmPassword: new FormControl('', this.reset ? [Validators.required] : []),
    },
    {
      validators: (group: AbstractControl) =>
        !this.reset || group.get('password')?.value === group.get('confirmPassword')?.value
          ? null
          : { matching: true },
    },
  );
  submit() {
    this.form.markAllAsTouched();
    if (this.pending() || this.form.invalid) return;
    if (this.reset && !/^[a-f0-9]{64}$/.test(this.token)) {
      this.error.set('Link jest niepoprawny. Poproś o nowy.');
      return;
    }
    this.pending.set(true);
    this.error.set('');
    this.http
      .post<{ message: string }>(
        `${environment.apiUrl}/api/${this.reset ? 'reset-password' : 'forgot-password'}`,
        this.reset
          ? { token: this.token, password: this.form.value.password }
          : { email: this.form.value.email },
      )
      .pipe(finalize(() => this.pending.set(false)))
      .subscribe({
        next: (response) => {
          this.message.set(response.message);
          this.form.reset();
          if (this.reset) {
            this.token = '';
            void this.router.navigate([], { queryParams: {}, replaceUrl: true });
          }
        },
        error: (error) =>
          this.error.set(error.error?.error ?? 'Nie udało się połączyć. Spróbuj ponownie.'),
      });
  }
}
