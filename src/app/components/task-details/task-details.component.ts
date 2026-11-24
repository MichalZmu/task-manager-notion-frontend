import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TaskListItem } from '../task-list/task-list.component';
import { FormFieldComponent } from '../form-field/form-field.component';
import { TaskProgressComponent } from '../task-progress/task-progress.component';
import { HABITICA_DIFFICULTIES } from '../../models/habitica.model';

export interface TaskDetailsItem extends TaskListItem {
  notes: string;
}

@Component({
  selector: 'app-task-details',
  imports: [DialogModule, TagModule, TaskProgressComponent, FormFieldComponent],
  templateUrl: './task-details.component.html',
  styleUrl: './task-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailsComponent {
  task = input<TaskDetailsItem | null>(null);
  pending = input(false);
  difficultyError = input<string | null>(null);
  difficultyChange = output<{ id: string; difficulty: number }>();
  close = output<void>();
  afterClose = output<void>();

  readonly levels = HABITICA_DIFFICULTIES.map(({ level, label }) => ({ value: level, label }));

  private readonly dateFormatter = new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  formatDate(value: string): string {
    return this.dateFormatter.format(new Date(value));
  }

  difficultyLabel(value: number | null): string {
    return this.levels.find((level) => level.value === value)?.label ?? 'Nie ustawiono';
  }

  selectDifficulty(event: Event) {
    const select = event.target as HTMLSelectElement;
    const value = Number(select.value);
    const task = this.task();
    // Keep the confirmed value visible while saving and after a failed request.
    select.value = String(task?.difficulty ?? '');
    if (
      !task ||
      task.difficultyReadonly ||
      this.pending() ||
      task.difficulty === value ||
      !this.levels.some((level) => level.value === value)
    )
      return;
    this.difficultyChange.emit({ id: task.id, difficulty: value });
  }
}
