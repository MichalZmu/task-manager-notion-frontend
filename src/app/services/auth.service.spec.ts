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

describe('Stored authentication validation', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    auth.logout();
    http.verify();
  });

  it('rejects malformed, empty and expired records and clears both storage choices', () => {
    expect(auth.isAuthenticated()).toBeFalse();
    for (const value of [
      'invalid',
      '{}',
      'null',
      JSON.stringify({ token: 1, expirationTime: 'future' }),
      JSON.stringify({ token: '', expirationTime: 'future' }),
      JSON.stringify({ token: 'token', expirationTime: 1 }),
      JSON.stringify({ token: 'token', expirationTime: '' }),
      JSON.stringify({ token: 'token', expirationTime: 'invalid' }),
      JSON.stringify({ token: 'token', expirationTime: '2000-01-01T00:00:00Z' }),
    ]) {
      localStorage.setItem('auth_token', value);
      sessionStorage.setItem('auth_token', value);
      localStorage.setItem('user_data', 'private');
      sessionStorage.setItem('user_data', 'private');
      expect(auth.getToken()).toBeNull();
      expect(localStorage.getItem('auth_token')).toBeNull();
      expect(sessionStorage.getItem('user_data')).toBeNull();
      expect(auth.getCurrentUser()).toBeNull();
    }
  });

  it('handles legacy JWT expiries, absent expiries and malformed base64 without crashing', () => {
    const token = (payload: unknown) =>
      `header.${btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_')}.signature`;
    for (const value of [
      token({ exp: Math.floor(Date.now() / 1000) + 3600 }),
      token({}),
      'header.%%%invalid.signature',
    ]) {
      sessionStorage.setItem('auth_token', value);
      expect(auth.getToken()).toBe(value);
      expect(auth.isAuthenticated()).toBeTrue();
      sessionStorage.clear();
    }
    sessionStorage.setItem('auth_token', token({ exp: 1 }));
    expect(auth.getToken()).toBeNull();
    localStorage.setItem(
      'auth_token',
      JSON.stringify({
        token: 'valid',
        expirationTime: new Date(Date.now() + 10000).toISOString(),
      }),
    );
    expect(auth.getToken()).toBe('valid');
  });

  it('registers with either storage choice and propagates login and registration failures', () => {
    const user = { id: 'new', email: 'new@example.test', name: 'New' };
    let cancellations = 0;
    auth.pendingAuthCancelled$.subscribe(() => cancellations++);
    auth.register(user.email, 'password').subscribe();
    const first = http.expectOne(environment.apiUrl + '/api/register');
    expect(first.request.body).toEqual({ email: user.email, password: 'password' });
    first.flush({ token: 'session', user });
    expect(sessionStorage.getItem('auth_token')).toContain('session');
    auth.register(user.email, 'password', true).subscribe();
    http.expectOne(environment.apiUrl + '/api/register').flush({ token: 'remembered', user });
    expect(localStorage.getItem('auth_token')).toContain('remembered');
    for (const method of ['login', 'register'] as const) {
      let failed = 0;
      auth[method](user.email, 'wrong', false).subscribe({
        error: (error) => (failed = error.status),
      });
      http
        .expectOne(environment.apiUrl + '/api/' + method)
        .flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(failed).toBe(401);
    }
    expect(cancellations).toBe(4);
  });
});
