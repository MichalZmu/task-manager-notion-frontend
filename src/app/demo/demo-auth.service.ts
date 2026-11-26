import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AuthService, type User } from '../services/auth.service';

@Injectable()
export class DemoAuthService extends AuthService {
  private readonly user: User = { id: 'demo-user', email: 'demo@example.test', name: 'Osoba demonstracyjna' };
  override readonly authChanges$ = new BehaviorSubject<User | null>(this.user).asObservable();
  override getToken(): string { return 'demo-memory-token'; }
  override getCurrentUser(): User { return this.user; }
  override isAuthenticated(): boolean { return true; }
  override logout(): void {}
}
