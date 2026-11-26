import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { GoogleSignInComponent } from './google-sign-in.component';
import { GoogleAuthService, GoogleResult } from '../../services/google-auth.service';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

describe('Google sign in and explicit consent', () => {
  let google: jasmine.SpyObj<GoogleAuthService>;
  let receive: (credential: string) => void;
  const attempt = {
    attemptId: 'a'.repeat(24),
    nonce: 'nonce',
    expiresAt: new Date(Date.now() + 300000).toISOString(),
  };
  const session = {
    token: 'google-session',
    user: { id: 'g', email: 'g@example.test', name: 'G' },
  };
  const originalDocumentsEnabled = environment.publicDocumentsEnabled;
  beforeEach(() => {
    environment.publicDocumentsEnabled = true;
    google = jasmine.createSpyObj(
      'GoogleAuthService',
      ['loadSdk', 'render', 'begin', 'verify', 'complete'],
      { configured: true },
    );
    google.loadSdk.and.resolveTo({ cancel: () => {}, disableAutoSelect: () => {} } as any);
    google.begin.and.returnValue(of(attempt));
    google.verify.and.returnValue(of({ status: 'consent_required', email: 'g@example.test' }));
    google.complete.and.returnValue(of(session));
    google.render.and.callFake((_api, _element, _attempt, callback) => {
      receive = callback;
    });
    TestBed.configureTestingModule({
      imports: [GoogleSignInComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: GoogleAuthService, useValue: google },
      ],
    });
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    TestBed.inject(AuthService).logout();
  });
  afterEach(() => {
    TestBed.inject(AuthService).logout();
    environment.publicDocumentsEnabled = originalDocumentsEnabled;
  });
  async function ready() {
    const fixture = TestBed.createComponent(GoogleSignInComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }
  it('drops a pending SDK load when cancelled before initialization', async () => {
    let resolve!: (sdk: any) => void;
    google.loadSdk.and.returnValue(new Promise((done) => (resolve = done)));
    const fixture = TestBed.createComponent(GoogleSignInComponent);
    fixture.detectChanges();
    fixture.componentInstance.cancel();
    resolve({ cancel: () => {}, disableAutoSelect: () => {} });
    await fixture.whenStable();
    expect(google.begin).not.toHaveBeenCalled();
  });
  it('validates attempt generation at each backend callback boundary', async () => {
    const fixture = await ready(),
      c = fixture.componentInstance;
    const active = spyOn(c as any, 'active').and.returnValues(true, false);
    google.render.calls.reset();
    await c.start();
    expect(google.render).not.toHaveBeenCalled();
    active.and.callThrough();
    await c.start();
    active.and.returnValues(true, false);
    receive('credential');
    expect(c.email()).toBe('');
    active.and.callThrough();
    await c.start();
    receive('credential');
    c.acceptTerms = true;
    active.and.returnValue(false);
    c.complete();
    expect(TestBed.inject(AuthService).getToken()).toBeNull();
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
  });
  it('waits for the Google popup, expires attempts, and displays server and fallback errors', async () => {
    const fixture = await ready();
    const waiting = google.render.calls.mostRecent().args[4]!;
    waiting();
    expect(fixture.componentInstance.state()).toBe('waiting');
    waiting();
    receive('credential');
    google.complete.and.returnValue(throwError(() => ({})));
    fixture.componentInstance.acceptTerms = true;
    fixture.componentInstance.complete();
    expect(fixture.componentInstance.message()).toContain('serwerem');
    google.begin.and.returnValue(throwError(() => ({ error: { error: 'Próba odrzucona' } })));
    await fixture.componentInstance.start();
    expect(fixture.componentInstance.message()).toBe('Próba odrzucona');
    google.begin.and.returnValue(of({ ...attempt, expiresAt: new Date(0).toISOString() }));
    await fixture.componentInstance.start();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(fixture.componentInstance.message()).toContain('wygasła');
    waiting();
    expect(fixture.componentInstance.state()).toBe('error');
  });
  it('accepts an existing Google session directly and blocks callbacks while disabled', async () => {
    const fixture = await ready();
    fixture.componentRef.setInput('disabled', true);
    receive('credential');
    expect(google.verify).not.toHaveBeenCalled();
    await fixture.componentInstance.start();
    fixture.componentRef.setInput('disabled', false);
    google.verify.and.returnValue(of(session));
    receive('credential');
    expect(TestBed.inject(AuthService).getToken()).toBe('google-session');
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledOnceWith(['my-tasks']);
  });
  it('creates no session until explicit document acceptance; remembers the selected storage', async () => {
    const fixture = await ready();
    fixture.componentRef.setInput('rememberMe', true);
    receive('credential');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('regulamin');
    expect(TestBed.inject(AuthService).getToken()).toBeNull();
    fixture.componentInstance.complete();
    expect(google.complete).not.toHaveBeenCalled();
    fixture.componentInstance.acceptTerms = true;
    fixture.componentInstance.complete();
    expect(google.complete).toHaveBeenCalledWith(jasmine.anything(), false, '', true);
    expect(localStorage.getItem('auth_token')).toContain('google-session');
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledOnceWith(['my-tasks']);
  });
  it('requires account confirmation without document acceptance in portfolio mode', async () => {
    environment.publicDocumentsEnabled = false;
    const fixture = await ready();
    receive('credential');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input[name="googleTerms"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/terms"], a[href="/privacy"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Zaakceptuj dokumenty');
    expect(google.complete).not.toHaveBeenCalled();
    expect(TestBed.inject(AuthService).getToken()).toBeNull();
    const submit = fixture.nativeElement.querySelector('button[type="submit"]');
    expect(submit.disabled).toBeFalse();
    submit.click();
    expect(google.complete).toHaveBeenCalledWith(jasmine.anything(), false, '', false);
    expect(TestBed.inject(AuthService).getToken()).toBe('google-session');
  });
  it('ignores SDK callbacks after cancel, leaving the view or logout', async () => {
    const fixture = await ready();
    const stale = receive;
    fixture.componentInstance.cancel();
    stale('credential');
    expect(google.verify).not.toHaveBeenCalled();
    await fixture.componentInstance.start();
    const loggedOut = receive;
    TestBed.inject(AuthService).logout();
    loggedOut('credential');
    expect(google.verify).not.toHaveBeenCalled();
    await fixture.componentInstance.start();
    const destroyed = receive;
    fixture.destroy();
    destroyed('credential');
    expect(google.verify).not.toHaveBeenCalled();
  });
  it('cancels an in-flight backend response when the user logs out', async () => {
    const fixture = await ready();
    const pending = new Subject<GoogleResult>();
    google.verify.and.returnValue(pending);
    receive('credential');
    TestBed.inject(AuthService).logout();
    pending.next(session);
    expect(TestBed.inject(AuthService).getToken()).toBeNull();
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
    fixture.destroy();
  });
  it('shows a collision error, keeps password login usable and permits retry', async () => {
    const fixture = await ready();
    google.verify.and.returnValue(
      throwError(() => ({
        error: { error: 'Zaloguj się hasłem i połącz Google w ustawieniach.' },
      })),
    );
    receive('credential');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Zaloguj się hasłem');
    expect(fixture.nativeElement.textContent).toContain('Rozpocznij ponownie');
    expect(TestBed.inject(AuthService).getToken()).toBeNull();
  });
  it('invalidates an outstanding Google attempt as soon as password login starts', async () => {
    const fixture = await ready();
    const stale = receive;
    TestBed.inject(AuthService).login('local@example.test', 'password', false);
    stale('credential');
    expect(google.verify).not.toHaveBeenCalled();
    fixture.destroy();
  });
  it('recovers from an unavailable SDK without creating a session', async () => {
    google.loadSdk.and.rejectWith(new Error('offline'));
    const fixture = await ready();
    expect(fixture.componentInstance.state()).toBe('error');
    expect(google.begin).not.toHaveBeenCalled();
    expect(TestBed.inject(AuthService).getToken()).toBeNull();
  });
  it('requires password before link and confirms separately without replacing the session', async () => {
    const fixture = TestBed.createComponent(GoogleSignInComponent);
    fixture.componentRef.setInput('linking', true);
    fixture.detectChanges();
    expect(google.begin).not.toHaveBeenCalled();
    await fixture.componentInstance.start();
    expect(google.begin).not.toHaveBeenCalled();
    fixture.componentInstance.password = 'old';
    await fixture.componentInstance.start();
    google.verify.and.returnValue(of({ status: 'confirmation_required', email: 'g@example.test' }));
    google.complete.and.returnValue(of({ connected: true, hasPassword: true }));
    receive('credential');
    expect(google.complete).not.toHaveBeenCalled();
    const connected = spyOn(fixture.componentInstance.connected, 'emit');
    fixture.componentInstance.complete();
    expect(connected).toHaveBeenCalled();
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
    expect(fixture.componentInstance.password).toBe('');
  });
});
