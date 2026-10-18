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
      http
        .expectOne(environment.apiUrl + '/api/login')
        .flush({
          token: 'account-one',
          user: { id: 'one', email: 'one@example.test', name: 'One' },
        });
      expect(service.getToken()).toBe('account-one');
      service.login('two@example.test', 'test', false).subscribe();
      http
        .expectOne(environment.apiUrl + '/api/login')
        .flush({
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
