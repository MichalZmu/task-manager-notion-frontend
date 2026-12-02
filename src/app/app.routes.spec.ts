import { APP_MODULES } from './config/app-modules.config';
import { createAppRoutes } from './app.routes';

describe('app routes', () => {
  it('adds the authenticated routines route only when Habitica is enabled', async () => {
    const original = APP_MODULES.habitica.enabled;
    APP_MODULES.habitica.enabled = true;
    const enabled = createAppRoutes();
    const shell = enabled.find((route) => route.path === '');
    expect(shell?.canActivate?.length).toBe(1);
    expect(shell?.children?.some((route) => route.path === 'routines')).toBeTrue();
    const routines = shell?.children?.find((route) => route.path === 'routines');
    expect(await routines?.loadComponent?.()).toBeTruthy();
    APP_MODULES.habitica.enabled = false;
    const disabled = createAppRoutes().find((route) => route.path === '');
    expect(disabled?.children?.some((route) => route.path === 'routines')).toBeFalse();
    APP_MODULES.habitica.enabled = original;
  });
});
