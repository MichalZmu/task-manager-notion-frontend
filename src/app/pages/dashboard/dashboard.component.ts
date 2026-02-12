import { Component } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { CompletionLevel } from '../../components/dashboard-widgets/completion-level/completion-level.component';

@Component({
  selector: 'app-dashboard',
  imports: [ButtonModule, CompletionLevel],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {}
