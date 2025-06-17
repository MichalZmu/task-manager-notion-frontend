import { Component, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { NotionPage } from '../../models/notion-page.model';
import { log } from 'console';

@Component({
  selector: 'app-task-preview',
  imports: [MatToolbarModule, MatIconModule, DialogModule, ButtonModule],
  templateUrl: './task-preview.component.html',
  styleUrl: './task-preview.component.scss',
})
export class TaskPreviewComponent {
  visible: boolean = false;
  task = signal<NotionPage | undefined>(undefined)

  showDialog(data: NotionPage) {
    console.log('task: ', data);
      this.visible = true;
      this.task.set(data)
  }
}
