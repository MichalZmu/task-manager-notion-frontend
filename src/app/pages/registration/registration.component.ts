import { ButtonComponent } from '../../components/button/button.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import { formatFormFieldError } from '../../components/form-field/format-form-field-error';
import { GoogleSignInComponent } from '../../components/google-sign-in/google-sign-in.component';
import { Component, OnInit, output } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NgClass } from '@angular/common';
import { ApiError } from '../../interfaces/error.interface';
import { DEFAULT_APP_ROUTE } from '../../config/app-modules.config';
import { finalize } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-registration',
  templateUrl: './registration.component.html',
  styleUrls: ['./registration.component.scss'],
  standalone: true,
  imports: [
    ButtonComponent,
    FormFieldComponent,
    GoogleSignInComponent,
    ReactiveFormsModule,
    NgClass,
    RouterLink,
  ],
})
export class RegistrationComponent implements OnInit {
  readonly formatFieldError = formatFormFieldError;
  readonly publicDocumentsEnabled = environment.publicDocumentsEnabled;
  registerForm: FormGroup;
  isSubmitting = false;
  errorMessage: string | null = null;
  modeChangeToLogin = output();

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    this.registerForm = this.formBuilder.group(
      {
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
        confirmPassword: [
          '',
          [Validators.required, Validators.minLength(6), Validators.maxLength(72)],
        ],
        acceptTerms: [false, this.publicDocumentsEnabled ? [Validators.requiredTrue] : []],
      },
      {
        validators: (group: AbstractControl) =>
          group.get('password')?.value === group.get('confirmPassword')?.value
            ? null
            : { matching: true },
      },
    );
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate([DEFAULT_APP_ROUTE]);
    }
  }

  onSubmit(): void {
    this.registerForm.markAllAsTouched();
    if (this.isSubmitting || this.registerForm.invalid) {
      return;
    }
    this.isSubmitting = true;
    this.errorMessage = null;

    const { email, password } = this.registerForm.value;

    this.authService
      .register(email, password)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: () => {
          this.router.navigate([DEFAULT_APP_ROUTE]);
        },
        error: (error: ApiError) => {
          if (error.status === 409) {
            this.errorMessage = 'Konto z tym adresem email już istnieje.';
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
