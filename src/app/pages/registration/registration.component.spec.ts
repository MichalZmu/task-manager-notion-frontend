import { GoogleAuthService } from '../../services/google-auth.service';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistrationComponent } from './registration.component';
import { AuthService } from '../../services/auth.service';

describe('Registration password confirmation and session choice', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [RegistrationComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: GoogleAuthService, useValue: { configured: false } },
      ],
    }),
  );
  afterEach(() => TestBed.inject(AuthService).logout());
  it('blocks unequal passwords, exposes the error and preserves session-only storage after consent', () => {
    const fixture = TestBed.createComponent(RegistrationComponent);
    const auth = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    localStorage.setItem('auth_token', 'previous-account');
    const form = fixture.componentInstance.registerForm;
    form.setValue({
      email: 'test@example.test',
      password: 'abcdef',
      confirmPassword: 'different',
      acceptTerms: true,
    });
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Hasła muszą być identyczne');
    http.expectNone((r) => r.url.endsWith('/register'));
    form.patchValue({ confirmPassword: 'abcdef', acceptTerms: false });
    expect(form.hasError('matching')).toBeFalse();
    fixture.componentInstance.onSubmit();
    http.expectNone((r) => r.url.endsWith('/register'));
    form.patchValue({ acceptTerms: true });
    fixture.componentInstance.onSubmit();
    http
      .expectOne((r) => r.url.endsWith('/register'))
      .flush({
        token: 'new-session',
        user: { id: 'new', email: 'test@example.test', name: 'Test' },
      });
    expect(auth.getToken()).toBe('new-session');
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(sessionStorage.getItem('auth_token')).toContain('new-session');
    http.verify();
  });
});
