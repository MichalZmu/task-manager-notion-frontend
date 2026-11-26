import { Component } from '@angular/core';
import { StatisticsPageComponent } from './pages/statistics-page/statistics-page.component';
import { FocusStatisticsComponent } from './components/focus-statistics/focus-statistics.component';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';
import { DEFAULT_APP_ROUTE } from './config/app-modules.config';

@Component({ selector: 'app-focus-statistics', inputs: ['embedded'], template: '' })
class FocusStub {}

describe('Application entry routing', () => {
  it('toggles the side navigation state in both directions', () => {
    const component = TestBed.createComponent(AppComponent).componentInstance;
    expect(component.isSidenavOpened).toBeTrue();
    component.toggleSidenav();
    expect(component.isSidenavOpened).toBeFalse();
    component.toggleSidenav();
    expect(component.isSidenavOpened).toBeTrue();
  });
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
    }).overrideComponent(StatisticsPageComponent, {
      remove: { imports: [FocusStatisticsComponent] },
      add: { imports: [FocusStub] },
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
    expect(router.url).toBe('/my-tasks');
    expect(fixture.nativeElement.querySelector('app-main-layout app-my-tasks')).toBeTruthy();
    expect(DEFAULT_APP_ROUTE).toBe('my-tasks');
    await router.navigateByUrl('/unknown-page');
    fixture.detectChanges();
    expect(router.url).toBe('/my-tasks');
  });

  it('closes the navigation after choosing a page, including the current page', async () => {
    authenticated = true;
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/dashboard');
    fixture.detectChanges();

    const menuButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-controls="main-navigation"]',
    );
    expect(menuButton.getAttribute('aria-label')).toBe('Menu nawigacji');

    for (let selection = 0; selection < 2; selection++) {
      menuButton.click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(menuButton.getAttribute('aria-expanded')).toBe('true');

      const settingsLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
        'app-side-navigation a[href="/settings"]',
      );
      settingsLink.click();
      await fixture.whenStable();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(router.url).toBe('/settings');
      expect(menuButton.getAttribute('aria-expanded')).toBe('false');
      expect(fixture.nativeElement.querySelector('.layout-content.content-shifted')).toBeNull();
    }
  });
  it('keeps the legacy statistics route protected', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/habitica-stats?week=2026-10-19#focus-title');
    fixture.detectChanges();
    expect(router.url).toBe('/auth/login');
  });

  it('redirects legacy statistics preserving query and fragment and marks a single active menu item', async () => {
    authenticated = true;
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl(
      '/habitica-stats?week=2026-10-19&taskId=00000000-0000-4000-8000-000000000001&taskType=daily#focus-title',
    );
    fixture.detectChanges();
    expect(router.url).toBe(
      '/statistics?week=2026-10-19&taskId=00000000-0000-4000-8000-000000000001&taskType=daily#focus-title',
    );
    const menuButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-controls="main-navigation"]',
    );
    menuButton.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll(
      'app-side-navigation a[aria-current="page"]',
    );
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toBe('/statistics');
    expect(
      fixture.nativeElement.querySelector('app-side-navigation a[href="/habitica-stats"]'),
    ).toBeNull();
    const close: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Zamknij nawigację"]',
    );
    close.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuButton);
  });
});
