import { Component, input, OnInit, viewChild } from '@angular/core';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { NotionPage, SortField } from '../../models/notion-page.model';
import { CommonModule } from '@angular/common';
import { TimeUntilLastEditPipe } from '../../pipes/time-until-last-edit.pipe';
import { TableModule } from 'primeng/table';
import { TaskPreviewComponent } from '../task-preview/task-preview.component';

@Component({
  selector: 'app-notion-tasks-list',
  imports: [CommonModule, TimeUntilLastEditPipe, TableModule, TaskPreviewComponent],
  templateUrl: './notion-tasks-list.component.html',
  styleUrl: './notion-tasks-list.component.scss',
})
export class NotionTasksListComponent implements OnInit {
  tasks: NotionPage[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  title = input<string>('');
  statuses = input<string[]>([]);
  priorities = input<string[]>([]);
  sortFields = input<SortField[]>([]);
  dialog = viewChild.required<TaskPreviewComponent>('taskPreview');

  constructor(private notionTasksService: NotionTasksService) {}

  ngOnInit(): void {
    this.notionTasksService
      .getTasks(this.statuses(), this.priorities(), this.sortFields())
      .subscribe({
        next: (data) => {
          if (data) {
            this.tasks = data;
          }
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Failed to load tasks';
          this.isLoading = false;
        },
      });
  }

  showDialog(task: NotionPage) {
    this.dialog().showDialog(task);
  }
}
