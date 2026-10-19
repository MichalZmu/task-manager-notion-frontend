import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('Switching application accounts', () => {
  it('replaces a remembered account when the next login uses session storage', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    try {
      service.login('one@example.test', 'test', true).subscribe();
      http.expectOne(environment.apiUrl + '/api/login').flush({
        token: 'account-one',
        user: { id: 'one', email: 'one@example.test', name: 'One' },
      });
      expect(service.getToken()).toBe('account-one');
      service.login('two@example.test', 'test', false).subscribe();
      http.expectOne(environment.apiUrl + '/api/login').flush({
        token: 'account-two',
        user: { id: 'two', email: 'two@example.test', name: 'Two' },
      });
      expect(service.getToken()).toBe('account-two');
      expect(service.getCurrentUser()!.id).toBe('two');
      expect(localStorage.getItem('auth_token')).toBeNull();
      http.verify();
    } finally {
      service.logout();
    }
  });
});

describe('Google session lifecycle', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => TestBed.inject(AuthService).logout());
  const response = {
    token: 'google-token',
    user: { id: 'google', name: 'Google', email: 'google@example.test' },
  };
  it('uses the existing storage choice and emits account changes', () => {
    const auth = TestBed.inject(AuthService);
    const users: (string | undefined)[] = [];
    auth.authChanges$.subscribe((user) => users.push(user?.id));
    expect(auth.acceptGoogleSession(response, true, auth.revision)).toBeTrue();
    expect(localStorage.getItem('auth_token')).toContain('google-token');
    expect(
      auth.acceptGoogleSession({ ...response, token: 'next' }, false, auth.revision),
    ).toBeTrue();
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(sessionStorage.getItem('auth_token')).toContain('next');
    expect(users).toEqual([undefined, 'google', 'google']);
  });
  it('does not revive a session after logout or overwrite a newly selected account', () => {
    const auth = TestBed.inject(AuthService);
    const oldRevision = auth.revision;
    auth.logout();
    expect(auth.acceptGoogleSession(response, false, oldRevision)).toBeFalse();
    expect(auth.getToken()).toBeNull();
    const revision = auth.revision;
    auth.acceptGoogleSession(response, false, revision);
    expect(auth.acceptGoogleSession({ ...response, token: 'stale' }, true, revision)).toBeFalse();
    expect(auth.getToken()).toBe('google-token');
  });
});
