import { Component, input, viewChild } from '@angular/core';
import { Task, TaskService } from '../../services/task.service';
import { HttpClient } from '@angular/common/http';
import { NotionPage, SortField } from '../../models/notion-page.model';
import { CommonModule } from '@angular/common';
import { TimeUntilLastEditPipe } from '../../pipes/time-until-last-edit.pipe';
import { TableModule } from 'primeng/table';
import { TaskPreviewComponent } from '../task-preview/task-preview.component';

@Component({
  selector: 'app-tasks-list',
  imports: [CommonModule, TimeUntilLastEditPipe, TableModule, TaskPreviewComponent],
  templateUrl: './tasks-list.component.html',
  styleUrl: './tasks-list.component.scss',
})
export class TasksListComponent {

  tasks: NotionPage[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  title = input<string>('');
  statuses = input<string[]>([]);
  priorities = input<string[]>([]);
  sortFields = input<SortField[]>([]);
  dialog = viewChild.required<TaskPreviewComponent>('taskPreview')

  constructor(private taskService: TaskService) {}

  ngOnInit(): void {
    this.taskService.getTasks(this.statuses(), this.priorities(), this.sortFields()).subscribe(
      (data) => {
        console.log('tasks: ', data);
        this.tasks = data;
        this.isLoading = false;
      },
      (error) => {
        this.errorMessage = 'Failed to load tasks';
        this.isLoading = false;
      },
    );
  }

  showDialog(task: NotionPage) {
    this.dialog().showDialog(task);
  }
}
