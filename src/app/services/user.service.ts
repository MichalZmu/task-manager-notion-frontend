import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export interface SettingsResponse {
  message: string;
  user: {
    habiticaUserId: string;
    isHabiticaConfigured: boolean;
  };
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

    const token = this.authService.getToken();
    const headers = { Authorization: `Bearer ${token}` };

    return this.http.put<SettingsResponse>(`${this.apiUrl}/api/user/habitica`, body, { headers });
  }
}
