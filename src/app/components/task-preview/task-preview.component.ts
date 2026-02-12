import { Component, signal } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { NotionPage } from '../../models/notion-page.model';

@Component({
  selector: 'app-task-preview',
  imports: [ DialogModule, ButtonModule],
  templateUrl: './task-preview.component.html',
  styleUrl: './task-preview.component.scss',
})
export class TaskPreviewComponent {
  visible: boolean = false;
  task = signal<NotionPage | undefined>(undefined);

  showDialog(data: NotionPage) {
    console.log('task: ', data);
    this.visible = true;
    this.task.set(data);
  }
}
