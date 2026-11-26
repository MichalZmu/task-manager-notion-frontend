import { DemoAuthService } from './demo-auth.service';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

describe('DemoAuthService', () => {
  it('provides a fixed in-memory user and token without touching browser storage', () => {
    const local = spyOn(localStorage, 'removeItem').and.callThrough();
    const session = spyOn(sessionStorage, 'removeItem').and.callThrough();
    TestBed.configureTestingModule({ providers: [DemoAuthService, provideHttpClient()] });
    const auth = TestBed.inject(DemoAuthService);
    expect(auth.getToken()).toBe('demo-memory-token');
    expect(auth.isAuthenticated()).toBeTrue();
    expect(auth.getCurrentUser()?.email).toBe('demo@example.test');
    auth.logout();
    expect(local).not.toHaveBeenCalled();
    expect(session).not.toHaveBeenCalled();
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(sessionStorage.getItem('auth_token')).toBeNull();
  });
});
