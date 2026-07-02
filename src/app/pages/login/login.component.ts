import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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
  imports: [ReactiveFormsModule, NgClass, RouterLink, RegistrationComponent],
})
export class LoginComponent implements OnInit {
  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    rememberMe: new FormControl(false),
  });
  isSubmitting = signal<boolean>(false);
  errorMessage = signal<string | undefined>(undefined);
  mode = signal<'login' | 'register'>('login');

  authService = inject(AuthService);
  router = inject(Router);

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate([DEFAULT_APP_ROUTE]);
    } else {
      this.router.navigate(['/auth/login']);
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
          console.log('error: ', error);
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
