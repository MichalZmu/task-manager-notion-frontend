import { environment as development } from './environment';
import { environment as production } from './environment.prod';

describe('Application environment contract', () => {
  it('uses local HTTP for development, HTTPS for production and consistent feature flags', () => {
    expect(development.apiUrl).toMatch(/^http:\/\/localhost:\d+$/);
    expect(production.apiUrl).toMatch(/^https:\/\//);
    expect(production.publicDocumentsEnabled).toBe(development.publicDocumentsEnabled);
    expect(production.googleClientId).toBe(development.googleClientId);
  });
});
