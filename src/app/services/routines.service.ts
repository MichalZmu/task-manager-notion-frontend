import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface RoutineHabit {
  id: string;
  text: string;
  available: boolean;
  state: 'open' | 'pending' | 'done' | 'uncertain';
}

export interface RoutineItem {
  id: string;
  name: string;
  habitIds: string[];
}

export interface RoutineDay {
  id: string;
  startsAt: string;
  endsAt: string;
  timezoneOffset: number;
  dayStart: number;
}

export interface RoutinesResponse {
  integration: { configured: boolean; state: 'configured' | 'missing'; habiticaUserId?: string };
  day: RoutineDay | null;
  routines: RoutineItem[];
  habits: RoutineHabit[];
}

export interface RoutineInput {
  habiticaUserId: string;
  name: string;
  habitIds: string[];
}

export interface RoutineCompletionInput { habiticaUserId: string; dayId: string; operationId: string }
export interface RoutineCompletionResponse { habit: RoutineHabit; day: RoutineDay }

@Injectable({ providedIn: 'root' })
export class RoutinesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = environment.apiUrl;

  getRoutines(): Observable<RoutinesResponse> {
    return this.http.get<RoutinesResponse>(`${this.apiUrl}/api/routines`, {
      headers: { Authorization: `Bearer ${this.auth.getToken()}` },
    });
  }

  reorderRoutines(habiticaUserId: string, routineIds: string[]): Observable<{ routineIds: string[] }> {
    return this.http.put<{ routineIds: string[] }>(`${this.apiUrl}/api/routines/order`, { habiticaUserId, routineIds }, {
      headers: { Authorization: `Bearer ${this.auth.getToken()}` },
    });
  }

  completeHabit(habitId: string, input: RoutineCompletionInput): Observable<RoutineCompletionResponse> {
    return this.http.post<RoutineCompletionResponse>(`${this.apiUrl}/api/routines/habits/${encodeURIComponent(habitId)}/complete`, input, {
      headers: { Authorization: `Bearer ${this.auth.getToken()}` },
    });
  }

  createRoutine(input: RoutineInput): Observable<RoutineItem> {
    return this.http.post<{ routine: RoutineItem }>(`${this.apiUrl}/api/routines`, input, {
      headers: { Authorization: `Bearer ${this.auth.getToken()}` },
    }).pipe(map((result) => result.routine));
  }

  updateRoutine(id: string, input: RoutineInput): Observable<RoutineItem> {
    return this.http.put<{ routine: RoutineItem }>(`${this.apiUrl}/api/routines/${encodeURIComponent(id)}`, input, {
      headers: { Authorization: `Bearer ${this.auth.getToken()}` },
    }).pipe(map((result) => result.routine));
  }

  deleteRoutine(id: string, habiticaUserId: string): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`${this.apiUrl}/api/routines/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${this.auth.getToken()}` },
      body: { habiticaUserId },
    });
  }
}
