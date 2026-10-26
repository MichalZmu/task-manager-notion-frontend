import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient } from '@angular/common/http';
import { routes } from '../app.routes';
import { GoogleAuthService } from '../services/google-auth.service';
import { environment } from '../../environments/environment';

// Exercise the actual route definitions, including anonymous direct navigation.
describe('Public document availability', () => {
  const originalDocumentsEnabled = environment.publicDocumentsEnabled;
  beforeEach(() => {
    localStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_token');
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        { provide: GoogleAuthService, useValue: { configured: false } },
      ],
    });
  });
  afterEach(() => {
    environment.publicDocumentsEnabled = originalDocumentsEnabled;
  });

  for (const [path, title] of [
    ['terms', 'Regulamin'],
    ['privacy', 'Polityka prywatności'],
  ]) {
    it(`opens /${path} without a session when documents are enabled`, async () => {
      environment.publicDocumentsEnabled = true;
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/' + path);
      expect(TestBed.inject(Router).url).toBe('/' + path);
      expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(title);
    });
    it(`redirects /${path} to login when documents are disabled`, async () => {
      environment.publicDocumentsEnabled = false;
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/' + path);
      expect(TestBed.inject(Router).url).toBe('/auth/login');
      expect(harness.routeNativeElement?.querySelector('app-public-document')).toBeNull();
      expect(harness.routeNativeElement?.textContent).toContain('Logowanie');
    });
  }
});
