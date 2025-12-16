import { Component } from '@angular/core';
import { MatGridListModule } from '@angular/material/grid-list';
import { ButtonModule } from 'primeng/button';
import { TasksListDashComponent } from '../../components/tasks-list-dash/tasks-list-dash.component';
import { DecimalPipe } from '@angular/common';
import { CompletionLevel } from "../../components/dashboard-widgets/completion-level/completion-level.component";

@Component({
  selector: 'app-dashboard',
  imports: [MatGridListModule, ButtonModule, TasksListDashComponent, DecimalPipe, CompletionLevel],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {

 
}
