import { Component } from '@angular/core';
import { MatGridListModule } from '@angular/material/grid-list';
import { ButtonModule } from 'primeng/button';
import { TasksListDashComponent } from '../../components/tasks-list-dash/tasks-list-dash.component';

@Component({
  selector: 'app-dashboard',
  imports: [MatGridListModule, ButtonModule, TasksListDashComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {}
