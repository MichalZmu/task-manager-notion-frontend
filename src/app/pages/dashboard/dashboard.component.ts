import { Component } from '@angular/core';
import { MatGridListModule } from '@angular/material/grid-list';
import { ButtonModule } from 'primeng/button';
import { CompletionLevel } from '../../components/dashboard-widgets/completion-level/completion-level.component';

@Component({
  selector: 'app-dashboard',
  imports: [MatGridListModule, ButtonModule, CompletionLevel],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {}
