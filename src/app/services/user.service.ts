import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export interface ProductivityGoals {
  dailyTarget: number | null;
  todoTarget: number | null;
  focusMinutesTarget: number | null;
  consistencyDaysTarget: number | null;
}

export interface SettingsResponse {
  message: string;
  user: {
    habiticaUserId: string;
    isHabiticaConfigured: boolean;
  };
}

export interface ProductivityGoalsResponse {
  message: string;
  goals: ProductivityGoals;
}

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = environment.apiUrl;

  updateHabiticaSettings(userId: string, apiKey: string): Observable<SettingsResponse> {
    const body = {
      habiticaUserId: userId,
      habiticaApiKey: apiKey,
    };

    return this.http.put<SettingsResponse>(`${this.apiUrl}/api/user/habitica`, body, {
      headers: this.getAuthHeaders(),
    });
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

  private getAuthHeaders() {
    const token = this.authService.getToken();
    return { Authorization: `Bearer ${token}` };
  }
}
