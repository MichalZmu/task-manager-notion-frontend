import { GoogleAuthService } from '../../services/google-auth.service';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistrationComponent } from './registration.component';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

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
  const originalDocumentsEnabled = environment.publicDocumentsEnabled;
  beforeEach(() => {
    environment.publicDocumentsEnabled = true;
  });
  afterEach(() => {
    TestBed.inject(AuthService).logout();
    environment.publicDocumentsEnabled = originalDocumentsEnabled;
  });
  it('blocks unequal passwords, exposes the error and preserves session-only storage after consent', () => {
    const fixture = TestBed.createComponent(RegistrationComponent);
    const auth = TestBed.inject(AuthService);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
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
    expect(navigate).toHaveBeenCalledOnceWith(['my-tasks']);
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(sessionStorage.getItem('auth_token')).toContain('new-session');
    http.verify();
  });
  it('associates detailed password errors with the native confirmation input', () => {
    const fixture = TestBed.createComponent(RegistrationComponent);
    spyOn(TestBed.inject(AuthService), 'isAuthenticated').and.returnValue(false);
    fixture.componentInstance.registerForm.patchValue({
      email: 'test@example.test',
      password: 'abcdef',
      confirmPassword: '',
      acceptTerms: true,
    });
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('#confirmPassword') as HTMLInputElement;
    expect(input.labels?.[0]?.textContent?.trim()).toBe('Powtórz hasło');
    expect(input.getAttribute('aria-describedby')).toBe('confirmPassword-error');
    expect(fixture.nativeElement.querySelector('#confirmPassword-error').textContent).toContain(
      'Potwierdzenie hasła jest wymagane',
    );
    expect(fixture.nativeElement.querySelector('#confirmPassword-error').textContent).toContain(
      'Hasła muszą być identyczne',
    );
  });
  it('redirects an authenticated user and explains an existing email conflict', () => {
    const auth = TestBed.inject(AuthService);
    spyOn(auth, 'isAuthenticated').and.returnValue(true);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(RegistrationComponent);
    fixture.componentInstance.ngOnInit();
    expect(navigate).toHaveBeenCalledOnceWith(['my-tasks']);
    fixture.componentInstance.registerForm.setValue({
      email: 'existing@example.test',
      password: 'abcdef',
      confirmPassword: 'abcdef',
      acceptTerms: true,
    });
    fixture.componentInstance.onSubmit();
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne((r) => r.url.endsWith('/register'))
      .flush({}, { status: 409, statusText: 'Conflict' });
    expect(fixture.componentInstance.errorMessage).toContain('już istnieje');
    http.verify();
  });
  it('hides document links and permits password registration without consent in portfolio mode', () => {
    environment.publicDocumentsEnabled = false;
    const fixture = TestBed.createComponent(RegistrationComponent);
    spyOn(TestBed.inject(AuthService), 'isAuthenticated').and.returnValue(false);
    const http = TestBed.inject(HttpTestingController);
    fixture.componentInstance.registerForm.patchValue({
      email: 'portfolio@example.test',
      password: 'abcdef',
      confirmPassword: 'abcdef',
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#acceptTerms')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/terms"], a[href="/privacy"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBeFalse();
    fixture.componentInstance.onSubmit();
    const request = http.expectOne((r) => r.url.endsWith('/register'));
    expect(request.request.body).toEqual({ email: 'portfolio@example.test', password: 'abcdef' });
    request.flush({ message: 'test error' }, { status: 503, statusText: 'Unavailable' });
    http.verify();
  });
});
