import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

type AvailablePriorities = 'high' | 'low';

@Component({
  selector: 'app-notion-tasks-list-dash',
  imports: [CommonModule],
  templateUrl: './tasks-list-dash.component.html',
  styleUrl: './tasks-list-dash.component.scss',
})
export class TasksListDashComponent {
  taskCounter = input.required<string>();
  priority = input<AvailablePriorities>('low');

  getColor(priority: AvailablePriorities) {
    switch (priority) {
      case 'high':
        return 'red';
      case 'low':
        return 'green';
    }
  }
}
