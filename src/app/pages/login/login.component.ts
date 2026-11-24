import { ButtonComponent } from '../../components/button/button.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import { formatFormFieldError } from '../../components/form-field/format-form-field-error';
import { GoogleSignInComponent } from '../../components/google-sign-in/google-sign-in.component';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NgClass } from '@angular/common';
import { ApiError } from '../../interfaces/error.interface';
import { RegistrationComponent } from '../registration/registration.component';
import { DEFAULT_APP_ROUTE } from '../../config/app-modules.config';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: true,
  imports: [
    ButtonComponent,
    FormFieldComponent,
    GoogleSignInComponent,
    ReactiveFormsModule,
    NgClass,
    RouterLink,
    RegistrationComponent,
  ],
})
export class LoginComponent implements OnInit {
  readonly formatFieldError = formatFormFieldError;
  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
    rememberMe: new FormControl(false),
  });
  isSubmitting = signal<boolean>(false);
  errorMessage = signal<string | undefined>(undefined);
  mode = signal<'login' | 'register'>('login');

  authService = inject(AuthService);
  router = inject(Router);
  private route = inject(ActivatedRoute);

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('mode') === 'register') this.mode.set('register');
    if (this.authService.isAuthenticated()) {
      this.router.navigate([DEFAULT_APP_ROUTE]);
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(undefined);

    const { email, password, rememberMe } = this.loginForm.value;

    this.authService
      .login(email!, password!, rememberMe!)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.router.navigate([DEFAULT_APP_ROUTE]);
        },
        error: (error: ApiError) => {
          if (error.status === 401) {
            this.errorMessage.set('Nieprawidłowy email lub hasło');
          } else {
            this.errorMessage.set(error.message);
          }
        },
      });
  }

  get email() {
    return this.loginForm.get('email');
  }
  get password() {
    return this.loginForm.get('password');
  }
}
