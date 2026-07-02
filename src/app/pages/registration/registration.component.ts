import { Component, OnInit, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NgClass } from '@angular/common';
import { ApiError } from '../../interfaces/error.interface';
import { DEFAULT_APP_ROUTE } from '../../config/app-modules.config';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-registration',
  templateUrl: './registration.component.html',
  styleUrls: ['./registration.component.scss'],
  standalone: true,
  imports: [ReactiveFormsModule, NgClass, RouterLink],
})
export class RegistrationComponent implements OnInit {
  registerForm: FormGroup;
  isSubmitting = false;
  errorMessage: string | null = null;
  modeChangeToLogin = output();

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    this.registerForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required, Validators.minLength(6)]],
      acceptTerms: [false, [Validators.requiredTrue]],
    });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate([DEFAULT_APP_ROUTE]);
    } else {
      this.router.navigate(['/auth/login']);
    }
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      return;
    }
    this.isSubmitting = true;
    this.errorMessage = null;

    const { email, password, acceptTerms } = this.registerForm.value;

    this.authService
      .register(email, password, acceptTerms)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: () => {
          this.router.navigate([DEFAULT_APP_ROUTE]);
        },
        error: (error: ApiError) => {
          console.log('error: ', error);
          if (error.status === 401) {
            this.errorMessage = 'Nieprawidłowy email lub hasło';
          } else {
            this.errorMessage = error.message;
          }
        },
      });
  }

  get email() {
    return this.registerForm.get('email');
  }
  get password() {
    return this.registerForm.get('password');
  }

  get confirmPassword() {
    return this.registerForm.get('confirmPassword');
  }

  get acceptTerms() {
    return this.registerForm.get('acceptTerms');
  }
}
