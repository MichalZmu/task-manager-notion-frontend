import { Component } from '@angular/core';
import { TasksListComponent } from '../../components/tasks-list/tasks-list.component';

@Component({
  selector: 'app-task-page',
  imports: [TasksListComponent],
  templateUrl: './task-page.component.html',
  styleUrl: './task-page.component.scss'
})
export class TaskPageComponent {

}
