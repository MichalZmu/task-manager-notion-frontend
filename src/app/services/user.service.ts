import { StatisticsLayout } from '../models/statistics-layout.model';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export interface ProductivityGoals {
  dailyTarget: number | null;
  todoTarget: number | null;
  focusMinutesTarget: number | null;
  consistencyDaysTarget: number | null;
}

export interface HabiticaIntegration {
  configured: boolean;
  state: 'missing' | 'connected' | 'unverified';
  habiticaUserId?: string;
}
export interface SettingsResponse {
  message?: string;
  integration: HabiticaIntegration;
}

export interface ProductivityGoalsResponse {
  message: string;
  goals: ProductivityGoals;
}

@Injectable({
  providedIn: 'root',
})
export class UserService {
  readonly integrationChanges$ = new Subject<void>();
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = environment.apiUrl;

  getHabiticaSettings(): Observable<SettingsResponse> {
    return this.http.get<SettingsResponse>(`${this.apiUrl}/api/user/habitica`, {
      headers: this.getAuthHeaders(),
    });
  }

  updateHabiticaSettings(userId: string, apiKey: string): Observable<SettingsResponse> {
    const body = {
      habiticaUserId: userId,
      habiticaApiKey: apiKey,
    };

    return this.http
      .put<SettingsResponse>(`${this.apiUrl}/api/user/habitica`, body, {
        headers: this.getAuthHeaders(),
      })
      .pipe(tap(() => this.integrationChanges$.next()));
  }

  getProductivityGoals(): Observable<ProductivityGoalsResponse> {
    return this.http.get<ProductivityGoalsResponse>(`${this.apiUrl}/api/user/goals`, {
      headers: this.getAuthHeaders(),
    });
  }

  updateProductivityGoals(goals: ProductivityGoals): Observable<ProductivityGoalsResponse> {
    return this.http.put<ProductivityGoalsResponse>(`${this.apiUrl}/api/user/goals`, goals, {
      headers: this.getAuthHeaders(),
    });
  }

  getStatisticsLayout(): Observable<{ layout: StatisticsLayout }> {
    return this.http.get<{ layout: StatisticsLayout }>(
      `${this.apiUrl}/api/user/statistics-layout`,
      { headers: this.getAuthHeaders() },
    );
  }

  updateStatisticsLayout(layout: StatisticsLayout): Observable<{ layout: StatisticsLayout }> {
    return this.http.put<{ layout: StatisticsLayout }>(
      `${this.apiUrl}/api/user/statistics-layout`,
      layout,
      { headers: this.getAuthHeaders() },
    );
  }

  private getAuthHeaders() {
    const token = this.authService.getToken();
    return { Authorization: `Bearer ${token}` };
  }
}
