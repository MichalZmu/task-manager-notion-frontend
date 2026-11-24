import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonComponent } from '../../components/button/button.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import type { ArchivedTaskCard, TaskColumn } from '../../services/my-tasks.service';

@Component({
  selector: 'app-task-archive',
  imports: [DatePipe, ButtonComponent, FormFieldComponent],
  templateUrl: './task-archive.component.html',
  styleUrl: './task-archive.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskArchiveComponent {
  readonly cards = input.required<ArchivedTaskCard[]>();
  readonly columns = input.required<TaskColumn[]>();
  readonly busy = input(false);
  readonly restore = output<{ id: string; columnId?: string }>();
  readonly columnNames = computed(() => new Map(this.columns().map(({ id, name }) => [id, name])));
}
