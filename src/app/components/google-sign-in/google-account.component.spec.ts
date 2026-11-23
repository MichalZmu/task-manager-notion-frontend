import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { GoogleAccountComponent } from './google-account.component';
import { GoogleAuthService } from '../../services/google-auth.service';
import { AuthService } from '../../services/auth.service';

describe('Google account status', () => {
  it('clears stale status on account change and supports retry after both error formats', () => {
    const authChanges$ = new BehaviorSubject<unknown>(null);
    const pending = new Subject<any>();
    const status = jasmine.createSpy().and.returnValue(pending);
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { authChanges$ } },
        { provide: GoogleAuthService, useValue: { status } },
      ],
    }).overrideComponent(GoogleAccountComponent, { set: { template: '' } });
    const fixture = TestBed.createComponent(GoogleAccountComponent);
    fixture.detectChanges();
    status.and.returnValue(throwError(() => ({})));
    authChanges$.next({});
    pending.next({ connected: true });
    expect(fixture.componentInstance.status()).toBeNull();
    expect(fixture.componentInstance.error()).toContain('Nie udało');
    status.and.returnValue(throwError(() => ({ error: { error: 'Sesja wygasła' } })));
    fixture.componentInstance.load();
    expect(fixture.componentInstance.error()).toBe('Sesja wygasła');
    status.and.returnValue(of({ connected: true, hasPassword: false }));
    fixture.componentInstance.load();
    expect(fixture.componentInstance.status()).toEqual({ connected: true, hasPassword: false });
    expect(fixture.componentInstance.loading()).toBeFalse();
  });
});
