import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TagModule } from 'primeng/tag';

export interface TaskListItem {
  id: string;
  name: string;
  createdAt: string | null;
  date: string | null;
  tags: string[];
  difficulty: number | null;
  completed: boolean;
  hideDates?: boolean;
  scheduleLabel?: string;
  completionDisabledReason?: string;
  difficultyReadonly?: boolean;
  typeLabel?: string;
  pinned?: boolean;
  pinDisabled?: boolean;
  focusDisabled?: boolean;
}

@Component({
  selector: 'app-task-list',
  imports: [TagModule],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskListComponent {
  items = input.required<TaskListItem[]>();
  loading = input(false);
  error = input<string | null>(null);
  emptyMessage = input('Brak zadań do wyświetlenia.');
  pendingIds = input<ReadonlySet<string>>(new Set());
  completionErrors = input<Readonly<Record<string, string>>>({});
  difficultyPendingIds = input<ReadonlySet<string>>(new Set());
  openDetails = output<string>();
  complete = output<string>();
  reopen = output<string>();
  retry = output<void>();
  showHabiticaActions = input(false);
  pin = output<string>();
  focusTask = output<string>();
  focusTime = output<string>();

  private readonly dateFormatter = new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  formatDate(value: string): string {
    return this.dateFormatter.format(new Date(value));
  }

  isOverdue(value: string): boolean {
    // Habitica deadlines are calendar dates: today's deadline stays open until midnight.
    const dateKey = (date: Date) => {
      const parts = this.dateFormatter.formatToParts(date);
      return ['year', 'month', 'day']
        .map((type) => parts.find((part) => part.type === type)!.value)
        .join('-');
    };
    const deadline = new Date(value);
    return Number.isFinite(deadline.getTime()) && dateKey(deadline) < dateKey(new Date());
  }

  tagStyle(tag: string) {
    const tone = Array.from(tag).reduce((sum, character) => sum + character.charCodeAt(0), 0) % 2;
    return tone
      ? { background: 'var(--bg-warning-soft)', color: 'var(--text-warning)' }
      : { background: 'var(--bg-success-strong-soft)', color: 'var(--text-success-dark)' };
  }

  openTask(item: TaskListItem, event: Event) {
    // Keep a concrete focus target for returning from the modal, including pointer clicks.
    (event.currentTarget as HTMLButtonElement).focus();
    this.openDetails.emit(item.id);
  }

  requestCompletion(item: TaskListItem) {
    if (
      item.completionDisabledReason ||
      this.pendingIds().has(item.id) ||
      this.difficultyPendingIds().has(item.id)
    )
      return;

    if (item.completed) {
      this.reopen.emit(item.id);
    } else {
      this.complete.emit(item.id);
    }
  }
}
