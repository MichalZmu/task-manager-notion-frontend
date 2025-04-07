import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { TaskPageComponent } from './pages/task-page/task-page.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AuthGuard } from './services/auth-guard.service';


export const routes: Routes = [
    { path: 'tasks', component: TaskPageComponent, canActivate:[ AuthGuard ]},
    { path: 'login', component: LoginComponent },
    { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
    { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  ];
