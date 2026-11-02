import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TaskListItem } from '../task-list/task-list.component';
import { TaskProgressComponent } from '../task-progress/task-progress.component';

export interface TaskDetailsItem extends TaskListItem {
  notes: string;
}

@Component({
  selector: 'app-task-details',
  imports: [DialogModule, TagModule, TaskProgressComponent],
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

  readonly levels = [
    { value: 1, label: 'Bardzo łatwe' },
    { value: 2, label: 'Łatwe' },
    { value: 3, label: 'Średnie' },
    { value: 4, label: 'Trudne' },
  ];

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
