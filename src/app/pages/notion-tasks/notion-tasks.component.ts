import { Component } from '@angular/core';
import { NotionTasksListComponent } from '../../components/notion-tasks-list/notion-tasks-list.component';

@Component({
  selector: 'app-notion-tasks',
  imports: [NotionTasksListComponent],
  templateUrl: './notion-tasks.component.html',
  styleUrl: './notion-tasks.component.scss',
})
export class NotionTasksComponent {}
