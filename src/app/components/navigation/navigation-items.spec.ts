import { APP_MODULES } from '../../config/app-modules.config';
import { navigationItems } from './navigation-items';

describe('navigationItems', () => {
  it('shows routines beside Habitica tasks only while the Habitica module is enabled', () => {
    const config = APP_MODULES as { habitica: { enabled: boolean } };
    const habitica = config.habitica.enabled;
    config.habitica.enabled = true;
    const enabled = navigationItems();
    expect(enabled.findIndex((item) => item.label === 'Rutyny')).toBe(
      enabled.findIndex((item) => item.label === 'Zadania Habitica') + 1,
    );
    expect(enabled.find((item) => item.label === 'Rutyny')?.link).toBe('/routines');
    config.habitica.enabled = false;
    const disabled = navigationItems();
    expect(disabled.some((item) => item.label === 'Rutyny')).toBeFalse();
    expect(disabled.some((item) => item.label === 'Zadania Habitica')).toBeFalse();
    expect(enabled.some((item) => item.link === '/tasks')).toBeFalse();
    config.habitica.enabled = habitica;
  });
});
