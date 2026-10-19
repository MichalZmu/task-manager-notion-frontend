import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';
import { DEFAULT_APP_ROUTE } from './config/app-modules.config';

describe('Application entry routing', () => {
  let authenticated: boolean;
  beforeEach(() => {
    authenticated = false;
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            authChanges$: of(null),
            pendingAuthCancelled$: new Subject<void>(),
            isAuthenticated: () => authenticated,
            getToken: () => (authenticated ? 'test-session' : null),
          },
        },
      ],
    });
  });
  it('redirects an anonymous visit to a protected view to the login form', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/dashboard');
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(router.url).toBe('/auth/login');
    expect(fixture.nativeElement.querySelector('app-login form')).toBeTruthy();
  });
  it('renders the default application view for an authenticated account', async () => {
    authenticated = true;
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/');
    fixture.detectChanges();
    expect(router.url).toBe('/' + DEFAULT_APP_ROUTE);
    expect(fixture.nativeElement.querySelector('app-main-layout app-habitica-tasks')).toBeTruthy();
  });
});
