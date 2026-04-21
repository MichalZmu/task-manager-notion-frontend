import { Component, computed, signal } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { NotionPage } from '../../models/notion-page.model';

@Component({
  selector: 'app-task-preview',
  imports: [DialogModule, ButtonModule],
  templateUrl: './task-preview.component.html',
  styleUrl: './task-preview.component.scss',
})
export class TaskPreviewComponent {
  visible = false;
  task = signal<NotionPage | undefined>(undefined);

  taskName = computed(() => this.task()?.properties?.['Name']?.title?.[0]?.plain_text ?? 'Untitled task');
  taskStatus = computed(() => this.task()?.properties?.['Status']?.status?.name ?? 'Unknown');
  taskPriority = computed(
    () =>
      this.task()?.properties?.['Priority']?.select?.name ??
      this.task()?.properties?.['Priorytet']?.select?.name ??
      'No priority',
  );
  taskDescription = computed(
    () =>
      this.task()?.properties?.['Description']?.rich_text?.[0]?.plain_text ??
      this.task()?.properties?.['Opis']?.rich_text?.[0]?.plain_text ??
      'No description available.',
  );

  showDialog(data: NotionPage) {
    this.visible = true;
    this.task.set(data);
  }
}
