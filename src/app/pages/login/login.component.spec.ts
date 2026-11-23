import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { GoogleAuthService } from '../../services/google-auth.service';
import { LoginComponent } from './login.component';
import { DEFAULT_APP_ROUTE } from '../../config/app-modules.config';

describe('Password login form', () => {
  function setup(mode: string | null = null, authenticated = false) {
    const login = jasmine.createSpy('login').and.returnValue(of({}));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(mode ? { mode } : {}) } },
        },
        { provide: AuthService, useValue: { login, isAuthenticated: () => authenticated } },
        { provide: GoogleAuthService, useValue: { configured: false } },
      ],
    });
    const fixture = TestBed.createComponent(LoginComponent);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    return { component: fixture.componentInstance, login, navigate };
  }
  it('opens the requested form mode and redirects an authenticated account', () => {
    const { component, navigate } = setup('register', true);
    component.ngOnInit();
    expect(component.mode()).toBe('register');
    expect(navigate).toHaveBeenCalledOnceWith([DEFAULT_APP_ROUTE]);
  });
  it('validates credentials and passes the storage choice to authentication', () => {
    const { component, login, navigate } = setup();
    component.ngOnInit();
    expect(component.mode()).toBe('login');
    expect(navigate).not.toHaveBeenCalled();
    expect(component.email).toBe(component.loginForm.controls.email);
    expect(component.password).toBe(component.loginForm.controls.password);
    component.onSubmit();
    expect(login).not.toHaveBeenCalled();
    component.loginForm.setValue({
      email: 'owner@example.test',
      password: 'password',
      rememberMe: true,
    });
    component.onSubmit();
    expect(login).toHaveBeenCalledOnceWith('owner@example.test', 'password', true);
    expect(component.isSubmitting()).toBeFalse();
    expect(navigate).toHaveBeenCalledOnceWith([DEFAULT_APP_ROUTE]);
  });
  it('shows invalid-credential and general failures and permits another attempt', () => {
    const { component, login } = setup();
    component.loginForm.patchValue({ email: 'owner@example.test', password: 'password' });
    for (const [status, message, expected] of [
      [401, 'server', 'Nieprawidłowy email lub hasło'],
      [503, 'Offline', 'Offline'],
    ] as const) {
      login.and.returnValue(throwError(() => ({ status, message })));
      component.onSubmit();
      expect(component.errorMessage()).toBe(expected);
      expect(component.isSubmitting()).toBeFalse();
    }
  });
});
