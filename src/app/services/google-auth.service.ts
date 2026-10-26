import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService, User } from './auth.service';
import { environment } from '../../environments/environment';

export interface GoogleAttempt {
  attemptId: string;
  nonce: string;
  expiresAt: string;
  browserKey: string;
}
export type GoogleResult =
  | { token: string; user: User }
  | { status: 'consent_required' | 'confirmation_required'; email: string };
export interface GoogleStatus {
  connected: boolean;
  hasPassword: boolean;
}
interface GoogleIdApi {
  initialize(config: {
    client_id: string;
    nonce: string;
    callback: (result: { credential: string }) => void;
    auto_select: boolean;
    ux_mode: string;
    context: string;
  }): void;
  renderButton(
    element: HTMLElement,
    options: {
      type: string;
      theme: string;
      size: string;
      text: string;
      locale: string;
      width: number;
      click_listener: () => void;
    },
  ): void;
  cancel(): void;
  disableAutoSelect(): void;
}

@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private document = inject(DOCUMENT);
  private platform = inject(PLATFORM_ID);
  private sdkPromise?: Promise<GoogleIdApi>;
  readonly configured = !!environment.googleClientId;

  loadSdk(): Promise<GoogleIdApi> {
    if (!isPlatformBrowser(this.platform) || !this.configured)
      return Promise.reject(new Error('unavailable'));
    if (this.sdkPromise) return this.sdkPromise;
    this.sdkPromise = new Promise<GoogleIdApi>((resolve, reject) => {
      const script = this.document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client?hl=pl';
      script.async = true;
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        this.sdkPromise = undefined;
        reject(new Error('sdk'));
      };
      const timer = setTimeout(fail, 15000);
      script.onerror = fail;
      script.onload = () => {
        clearTimeout(timer);
        const api = (
          this.document.defaultView as unknown as { google?: { accounts: { id: GoogleIdApi } } }
        )?.google?.accounts.id;
        if (api) resolve(api);
        else fail();
      };
      this.document.head.appendChild(script);
    });
    return this.sdkPromise;
  }

  render(
    api: GoogleIdApi,
    element: HTMLElement,
    attempt: GoogleAttempt,
    callback: (credential: string) => void,
    clicked: () => void,
    linking: boolean,
  ) {
    api.initialize({
      client_id: environment.googleClientId,
      nonce: attempt.nonce,
      auto_select: false,
      ux_mode: 'popup',
      context: linking ? 'use' : 'signin',
      callback: (result) => callback(result.credential),
    });
    api.renderButton(element, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      locale: 'pl',
      width: Math.max(
        200,
        Math.min(400, element.parentElement?.clientWidth ?? element.clientWidth),
      ),
      click_listener: clicked,
    });
  }

  begin(browserKey: string, linking: boolean, password: string) {
    return this.http.post<Omit<GoogleAttempt, 'browserKey'>>(
      `${environment.apiUrl}/api/google/${linking ? 'link/attempt' : 'attempt'}`,
      { browserKey, ...(linking ? { password } : {}) },
      this.options(linking),
    );
  }
  verify(attempt: GoogleAttempt, credential: string, linking: boolean) {
    return this.http.post<GoogleResult>(
      `${environment.apiUrl}/api/google/${linking ? 'link/verify' : 'verify'}`,
      { ...this.proof(attempt), credential },
      this.options(linking),
    );
  }
  complete(attempt: GoogleAttempt, linking: boolean, password: string, acceptTerms: boolean) {
    return this.http.post<GoogleResult | GoogleStatus>(
      `${environment.apiUrl}/api/google/${linking ? 'link/complete' : 'complete'}`,
      {
        ...this.proof(attempt),
        ...(linking ? { password, confirm: true } : { acceptTerms }),
      },
      this.options(linking),
    );
  }
  status() {
    return this.http.get<GoogleStatus>(
      `${environment.apiUrl}/api/google/status`,
      this.options(true),
    );
  }
  private proof(attempt: GoogleAttempt) {
    return { attemptId: attempt.attemptId, browserKey: attempt.browserKey };
  }
  private options(authenticated: boolean) {
    return authenticated
      ? { headers: new HttpHeaders({ Authorization: `Bearer ${this.auth.getToken() ?? ''}` }) }
      : {};
  }
}
