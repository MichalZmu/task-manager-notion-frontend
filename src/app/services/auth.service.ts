import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

interface User {
  id: string;
  email: string;
  name: string;
  // Add other user properties as needed
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user_data';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {
    // this.loadStoredUserData();
  }

  // private loadStoredUserData(): void {
  //   const storedUser = localStorage.getItem(this.USER_KEY);
  //   if (storedUser) {
  //     try {
  //       this.currentUserSubject.next(JSON.parse(storedUser));
  //     } catch (e) {
  //       localStorage.removeItem(this.USER_KEY);
  //       localStorage.removeItem(this.TOKEN_KEY);
  //     }
  //   }
  // }

  login(email: string, password: string, rememberMe: boolean): Observable<any> {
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

  register(email: string, password: string, rememberMe: boolean): Observable<any> {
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
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(this.TOKEN_KEY, token);
    storage.setItem(this.USER_KEY, JSON.stringify(user));
    console.log('storage: ', storage);
    this.currentUserSubject.next(user);
  }

  logout(): void {
    console.log('logout');
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    sessionStorage.removeItem(this.TOKEN_KEY);
    sessionStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY) || sessionStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }
}
