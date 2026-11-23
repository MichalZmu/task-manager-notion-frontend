import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UserService } from './user.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

describe('Account settings API', () => {
  it('authenticates every operation and announces confirmed integration changes only', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => 'owner' } },
      ],
    });
    const service = TestBed.inject(UserService);
    const http = TestBed.inject(HttpTestingController);
    const goals = {
      dailyTarget: 1,
      todoTarget: null,
      focusMinutesTarget: 25,
      consistencyDaysTarget: 3,
    };
    const layout = { version: 1 as const, tiles: [] };
    const cases: {
      call: () => Observable<unknown>;
      path: string;
      method: string;
      body: unknown;
    }[] = [
      { call: () => service.getHabiticaSettings(), path: '/habitica', method: 'GET', body: null },
      {
        call: () => service.updateHabiticaSettings('user', 'key'),
        path: '/habitica',
        method: 'PUT',
        body: { habiticaUserId: 'user', habiticaApiKey: 'key' },
      },
      { call: () => service.getProductivityGoals(), path: '/goals', method: 'GET', body: null },
      {
        call: () => service.updateProductivityGoals(goals),
        path: '/goals',
        method: 'PUT',
        body: goals,
      },
      {
        call: () => service.getStatisticsLayout(),
        path: '/statistics-layout',
        method: 'GET',
        body: null,
      },
      {
        call: () => service.updateStatisticsLayout(layout),
        path: '/statistics-layout',
        method: 'PUT',
        body: layout,
      },
    ];
    let changes = 0;
    service.integrationChanges$.subscribe(() => changes++);
    for (const entry of cases) {
      entry.call().subscribe();
      const req = http.expectOne(environment.apiUrl + '/api/user' + entry.path);
      expect(req.request.headers.get('Authorization')).toBe('Bearer owner');
      expect(req.request.method).toBe(entry.method);
      expect(req.request.body).toEqual(entry.body);
      req.flush({});
    }
    expect(changes).toBe(1);
    service.updateHabiticaSettings('invalid', 'invalid').subscribe({ error: () => {} });
    http
      .expectOne(environment.apiUrl + '/api/user/habitica')
      .flush({}, { status: 400, statusText: 'Invalid' });
    expect(changes).toBe(1);
    http.verify();
  });
});
