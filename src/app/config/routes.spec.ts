import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { createAppRoutes } from '../app.routes';
import { APP_MODULES, defaultAppRoute } from './app-modules.config';
import { navigationItems } from '../components/navigation/navigation-items';
import { environment } from '../../environments/environment';
import { MyTasksComponent } from '../pages/my-tasks/my-tasks.component';

describe('Application route configuration', () => {
  const notion = APP_MODULES.notion.enabled,
    habitica = APP_MODULES.habitica.enabled;
  const documents = environment.publicDocumentsEnabled;
  afterEach(() => {
    APP_MODULES.notion.enabled = notion;
    APP_MODULES.habitica.enabled = habitica;
    environment.publicDocumentsEnabled = documents;
  });

  it('enables and disables optional modules and resolves all lazy component entry points', async () => {
    APP_MODULES.notion.enabled = true;
    APP_MODULES.habitica.enabled = true;
    const routes = createAppRoutes(),
      children = routes.find((route) => route.path === '')!.children!;
    for (const route of [...routes, ...children].filter((route) => route.loadComponent)) {
      const component = await (route.loadComponent as () => Promise<unknown>)();
      expect(component).toBeDefined();
    }
    expect(children.some((route) => route.path === 'tasks')).toBeTrue();
    expect(children.some((route) => route.path === 'habitica-tasks')).toBeTrue();
    expect(defaultAppRoute()).toBe('habitica-tasks');
    expect(navigationItems().some((item) => item.link === '/tasks')).toBeTrue();
    APP_MODULES.habitica.enabled = false;
    expect(defaultAppRoute()).toBe('tasks');
    APP_MODULES.notion.enabled = false;
    APP_MODULES.habitica.enabled = false;
    expect(defaultAppRoute()).toBe('settings');
    expect(navigationItems().some((item) => item.link === '/habitica-tasks')).toBeFalse();
    const disabled = createAppRoutes().find((route) => route.path === '')!.children!;
    expect(disabled.some((route) => route.path === 'tasks')).toBeFalse();
    expect(disabled.some((route) => route.path === 'habitica-tasks')).toBeFalse();
  });

  it('gates public documents and asks the card editor to save before navigation', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const routes = createAppRoutes(),
      router = TestBed.inject(Router);
    const guard = routes.find((route) => route.path === 'terms')!.canMatch![0] as () => unknown;
    environment.publicDocumentsEnabled = false;
    expect(router.serializeUrl(TestBed.runInInjectionContext(guard) as any)).toBe('/auth/login');
    environment.publicDocumentsEnabled = true;
    expect(TestBed.runInInjectionContext(guard)).toBeTrue();
    const children = routes.find((route) => route.path === '')!.children!;
    const leave = children.find((route) => route.path === 'my-tasks')!.canDeactivate![0] as (
      page: MyTasksComponent,
    ) => unknown;
    const save = jasmine.createSpy('saveBeforeLeaving').and.returnValue(false);
    expect(leave({ saveBeforeLeaving: save } as unknown as MyTasksComponent)).toBeFalse();
    expect(save).toHaveBeenCalledTimes(1);
    const legacy = children.find((route) => route.path === 'habitica-stats')!.redirectTo as (
      request: any,
    ) => any;
    expect(
      router.serializeUrl(
        TestBed.runInInjectionContext(() =>
          legacy({ queryParams: { week: '2026-11-23' }, fragment: null }),
        ),
      ),
    ).toBe('/statistics?week=2026-11-23');
  });
});
