import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { By } from '@angular/platform-browser';
import { AuthService } from '../services/auth.service';
import { FocusPanelComponent } from '../components/focus-panel/focus-panel.component';
import { MainLayoutComponent } from '../layouts/main-layout/main-layout.component';
import { DemoShellComponent } from './demo-shell.component';
import { DemoAuthService } from './demo-auth.service';

@Component({ selector: 'app-focus-panel', template: '' })
class FocusPanelStubComponent {}

@Component({ template: 'Target page' })
class TargetPageComponent {}

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class RouterHostComponent {}

describe('DemoShellComponent', () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [DemoShellComponent],
      providers: [
        provideRouter([
          {
            path: 'demo',
            component: DemoShellComponent,
            providers: [{ provide: AuthService, useClass: DemoAuthService }],
            children: [
              { path: 'my-tasks', pathMatch: 'full', component: TargetPageComponent },
              { path: 'habitica-tasks', pathMatch: 'full', component: TargetPageComponent },
              { path: 'routines', pathMatch: 'full', component: TargetPageComponent },
              {
                path: 'habitica-tasks/:taskId/progress',
                pathMatch: 'full',
                component: TargetPageComponent,
              },
              { path: 'statistics', pathMatch: 'full', component: TargetPageComponent },
              { path: '**', redirectTo: 'my-tasks' },
            ],
          },
          { path: 'auth/login', component: TargetPageComponent },
        ]),
        provideHttpClient(),
      ],
    })
      .overrideComponent(MainLayoutComponent, {
        remove: { imports: [FocusPanelComponent] },
        add: { imports: [FocusPanelStubComponent] },
      })
      .compileComponents();
  });

  it('shows the shared toolbar with only supported demo navigation and the status notice', async () => {
    const fixture = TestBed.createComponent(RouterHostComponent);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/demo/my-tasks');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/demo/my-tasks');
    const toolbarLinks = [...root.querySelectorAll('app-toolbar nav a')];
    expect(toolbarLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/demo/my-tasks',
      '/demo/habitica-tasks',
      '/demo/routines',
      '/demo/statistics',
    ]);
    expect(toolbarLinks.map((link) => link.textContent?.trim())).toEqual([
      'Moje zadania',
      'Zadania Habitica',
      'Rutyny',
      'Statystyki',
    ]);
    expect(root.querySelector('app-toolbar nav a[href="/demo/my-tasks"]')?.classList).toContain(
      'active',
    );
    const notice = root.querySelector('.notice');
    expect(notice?.getAttribute('role')).toBe('status');
    expect(notice?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Dane są przykładowe i resetują się po odświeżeniu. Habitica jest symulowana.',
    );
    expect(notice?.textContent).not.toMatch(/notion/i);
    expect(root.querySelector('app-toolbar .logout')?.textContent?.trim()).toBe('Wyjdź');
  });

  it('marks nested Habitica progress routes active and closes the drawer with focus returned', async () => {
    const fixture = TestBed.createComponent(RouterHostComponent);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/demo/habitica-tasks/sample/progress');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/demo/habitica-tasks/sample/progress');

    expect(
      root.querySelector('app-toolbar nav a[href="/demo/habitica-tasks"]')?.getAttribute('aria-current'),
    ).toBe('page');

    const menuButton = root.querySelector<HTMLButtonElement>(
      'button[aria-controls="main-navigation"]',
    )!;
    menuButton.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(menuButton.getAttribute('aria-expanded')).toBe('true');

    const progressLink = root.querySelector<HTMLAnchorElement>(
      'app-side-navigation a[href="/demo/habitica-tasks"]',
    )!;
    expect(progressLink.getAttribute('aria-current')).toBe('page');
    root.querySelector<HTMLButtonElement>('button[aria-label="Zamknij nawigację"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuButton);
  });

  it('exits to login without clearing the existing account session', async () => {
    const storageValue = JSON.stringify({ token: 'existing-account' });
    localStorage.setItem('auth_token', storageValue);
    sessionStorage.setItem('auth_token', storageValue);
    const fixture = TestBed.createComponent(RouterHostComponent);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/demo/my-tasks');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const shell = fixture.debugElement.query(By.directive(DemoShellComponent));
    const demoAuth = shell.injector.get(AuthService);
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('app-toolbar .logout')!
      .click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/auth/login');
    expect(demoAuth).toBeInstanceOf(DemoAuthService);
    expect(localStorage.getItem('auth_token')).toBe(storageValue);
    expect(sessionStorage.getItem('auth_token')).toBe(storageValue);
    localStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_token');
  });
});
