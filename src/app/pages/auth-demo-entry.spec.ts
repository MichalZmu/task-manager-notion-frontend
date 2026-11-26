import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { GoogleAuthService } from '../services/google-auth.service';
import { LoginComponent } from './login/login.component';
import { RegistrationComponent } from './registration/registration.component';

describe('Public demo entry from authentication', () => {
  const pages: { name: string; component: Type<unknown> }[] = [
    { name: 'login', component: LoginComponent },
    { name: 'registration', component: RegistrationComponent },
  ];
  for (const page of pages) {
    it(`offers a usable demo link without credentials on ${page.name}`, async () => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideNoopAnimations(),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: GoogleAuthService, useValue: { configured: false } },
        ],
      });
      spyOn(TestBed.inject(AuthService), 'isAuthenticated').and.returnValue(false);
      const fixture = TestBed.createComponent(page.component);
      fixture.detectChanges();
      await fixture.whenStable();
      const link = fixture.nativeElement.querySelector('.demo-entry a') as HTMLAnchorElement;
      expect(link.textContent?.trim()).toBe('Zobacz demo');
      expect(new URL(link.href).pathname).toBe('/demo');
      expect(link.getAttribute('aria-disabled')).not.toBe('true');
      TestBed.inject(HttpTestingController).expectNone(() => true);
    });
  }
});
