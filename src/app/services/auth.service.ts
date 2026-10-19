import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface User {
  id: string;
  email: string;
  name: string;
}

interface StoredToken {
  token: string;
  expirationTime: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  readonly pendingAuthCancelled$ = new Subject<void>();
  private sessionRevision = 0;
  get revision(): number {
    return this.sessionRevision;
  }

  acceptGoogleSession(
    response: { token: string; user: User },
    rememberMe: boolean,
    revision: number,
  ): boolean {
    if (revision !== this.sessionRevision) return false;
    this.storeAuthData(response.token, response.user, rememberMe);
    return true;
  }

  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user_data';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  readonly authChanges$ = this.currentUserSubject.asObservable();
  private http = inject(HttpClient);

  login(email: string, password: string, rememberMe: boolean): Observable<any> {
    this.sessionRevision++;
    this.pendingAuthCancelled$.next();
    return this.http
      .post<{ token: string; user: User }>(`${environment.apiUrl}/api/login`, {
        email,
        password,
      })
      .pipe(
        tap((response) => {
          this.storeAuthData(response.token, response.user, rememberMe);
        }),
        catchError((error) => {
          return throwError(() => error);
        }),
      );
  }

  register(email: string, password: string, rememberMe = false): Observable<any> {
    this.sessionRevision++;
    this.pendingAuthCancelled$.next();
    return this.http
      .post<{ token: string; user: User }>(`${environment.apiUrl}/api/register`, {
        email,
        password,
      })
      .pipe(
        tap((response) => {
          this.storeAuthData(response.token, response.user, rememberMe);
        }),
        catchError((error) => {
          return throwError(() => error);
        }),
      );
  }

  private storeAuthData(token: string, user: User, rememberMe: boolean): void {
    this.sessionRevision++;
    const storage = rememberMe ? localStorage : sessionStorage;
    // A session-only login must replace a previous remembered account as well.
    this.removeToken();
    const expiresInMs = 24 * 60 * 60 * 1000;
    const tokenWithExpirationDate: StoredToken = {
      token,
      expirationTime: new Date(Date.now() + expiresInMs).toISOString(),
    };
    storage.setItem(this.TOKEN_KEY, JSON.stringify(tokenWithExpirationDate));
    storage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  logout(): void {
    this.sessionRevision++;
    this.removeToken();
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    const rawToken = localStorage.getItem(this.TOKEN_KEY) || sessionStorage.getItem(this.TOKEN_KEY);

    if (!rawToken) return null;

    const tokenData = this.parseStoredToken(rawToken);

    if (!tokenData) {
      this.removeToken();
      this.currentUserSubject.next(null);
      return null;
    }

    const expirationTime = new Date(tokenData.expirationTime);
    const now = new Date();

    if (!Number.isFinite(expirationTime.getTime()) || now >= expirationTime) {
      this.removeToken();
      this.currentUserSubject.next(null);
      return null;
    }

    return tokenData.token;
  }

  private parseStoredToken(rawToken: string): StoredToken | null {
    try {
      const tokenData = JSON.parse(rawToken) as Partial<StoredToken>;

      if (
        typeof tokenData.token !== 'string' ||
        !tokenData.token ||
        typeof tokenData.expirationTime !== 'string' ||
        !tokenData.expirationTime
      ) {
        return null;
      }

      return {
        token: tokenData.token,
        expirationTime: tokenData.expirationTime,
      };
    } catch {
      return this.parseLegacyToken(rawToken);
    }
  }

  private parseLegacyToken(rawToken: string): StoredToken | null {
    const isLikelyJwt = rawToken.split('.').length === 3;

    if (!isLikelyJwt) {
      return null;
    }

    return {
      token: rawToken,
      expirationTime:
        this.getJwtExpirationTime(rawToken) ??
        new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  private getJwtExpirationTime(token: string): string | null {
    try {
      const payload = token.split('.')[1];
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const decodedPayload = JSON.parse(atob(base64)) as { exp?: number };

      if (!decodedPayload.exp) {
        return null;
      }

      return new Date(decodedPayload.exp * 1000).toISOString();
    } catch {
      return null;
    }
  }

  private removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    sessionStorage.removeItem(this.TOKEN_KEY);
    sessionStorage.removeItem(this.USER_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }
}
