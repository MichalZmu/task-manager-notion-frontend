import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { PasswordRecoveryComponent } from './password-recovery.component';
import { environment } from '../../../environments/environment';

describe('Password recovery', () => {
  function setup(reset = false, token: string | null = null) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: { reset }, queryParamMap: convertToParamMap(token ? { token } : {}) },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(PasswordRecoveryComponent);
    const http = TestBed.inject(HttpTestingController);
    return { component: fixture.componentInstance, http, fixture };
  }

  it('validates email before requesting a link and blocks repeated submission while pending', () => {
    const { component, http } = setup();
    component.submit();
    expect(component.form.controls.email.touched).toBeTrue();
    http.expectNone(() => true);
    component.form.controls.email.setValue('owner@example.test');
    component.submit();
    component.submit();
    const req = http.expectOne(environment.apiUrl + '/api/forgot-password');
    expect(req.request.body).toEqual({ email: 'owner@example.test' });
    expect(component.pending()).toBeTrue();
    req.flush({ message: 'Check your email' });
    expect(component.message()).toBe('Check your email');
    expect(component.pending()).toBeFalse();
    expect(component.form.controls.email.value).toBeNull();
    http.verify();
  });

  it('validates matching passwords and rejects missing or malformed reset tokens locally', () => {
    const { component, http } = setup(true);
    component.form.patchValue({ password: 'password', confirmPassword: 'different' });
    expect(component.form.hasError('matching')).toBeTrue();
    component.submit();
    http.expectNone(() => true);
    component.form.controls.confirmPassword.setValue('password');
    component.submit();
    expect(component.error()).toBe('Link jest niepoprawny. Poproś o nowy.');
    expect(component.pending()).toBeFalse();
    http.verify();
  });

  it('consumes a valid reset token and removes it from browser history after success', () => {
    const token = 'a'.repeat(64);
    const { component, http } = setup(true, token);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    component.form.patchValue({ password: 'new-password', confirmPassword: 'new-password' });
    component.submit();
    const req = http.expectOne(environment.apiUrl + '/api/reset-password');
    expect(req.request.body).toEqual({ token, password: 'new-password' });
    req.flush({ message: 'Password changed' });
    expect(component.message()).toBe('Password changed');
    expect(navigate).toHaveBeenCalledOnceWith([], { queryParams: {}, replaceUrl: true });
    component.form.patchValue({ password: 'new-password', confirmPassword: 'new-password' });
    component.submit();
    expect(component.error()).toContain('Link jest niepoprawny');
    http.verify();
  });

  it('shows provider errors and a fallback for network failures, permitting retry', () => {
    const { component, http } = setup();
    component.form.controls.email.setValue('owner@example.test');
    for (const [body, expected] of [
      [{ error: 'Reset unavailable' }, 'Reset unavailable'],
      [{}, 'Nie udało się połączyć. Spróbuj ponownie.'],
    ] as const) {
      component.submit();
      http
        .expectOne(environment.apiUrl + '/api/forgot-password')
        .flush(body, { status: 503, statusText: 'Offline' });
      expect(component.error()).toBe(expected);
      expect(component.pending()).toBeFalse();
    }
    http.verify();
  });
});
