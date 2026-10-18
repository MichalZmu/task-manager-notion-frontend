import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule, NgModel } from '@angular/forms';
import { Rating, RatingModule } from 'primeng/rating';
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
  imports: [FormsModule, RatingModule, TagModule],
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
  difficultyErrors = input<Readonly<Record<string, string>>>({});
  difficultyChange = output<{ id: string; difficulty: number }>();
  complete = output<string>();
  reopen = output<string>();
  retry = output<void>();
  showHabiticaActions = input(false);
  pin = output<string>();
  focusTask = output<string>();
  focusTime = output<string>();

  readonly starStyle = { color: 'var(--color-highlight)', width: '0.9rem', height: '0.9rem' };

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

  onDifficultyKeydown(event: KeyboardEvent, item: TaskListItem, rating: Rating, model: NgModel) {
    const current = item.difficulty ?? 0;
    let value: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        value = Math.min(4, current + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        value = Math.max(1, current - 1);
        break;
      case 'Home':
        value = 1;
        break;
      case 'End':
        value = 4;
        break;
      case ' ':
      case 'Enter':
        value = rating.focusedOptionIndex();
        break;
      default:
        return;
    }
    event.preventDefault();
    this.requestDifficultyChange(item, value, model, rating);
  }

  requestDifficultyChange(
    item: TaskListItem,
    value: number | null,
    model: NgModel,
    rating: Rating,
  ) {
    // Keep the confirmed value visible until the server accepts the change.
    // Clicking the selected star can emit null; difficulty always stays between 1 and 4.
    model.reset(item.difficulty ?? 0);
    rating.focusedOptionIndex.set(item.difficulty ?? -1);
    if (
      value === null ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > 4 ||
      value === item.difficulty ||
      item.difficultyReadonly ||
      this.pendingIds().has(item.id) ||
      this.difficultyPendingIds().has(item.id)
    )
      return;
    this.difficultyChange.emit({ id: item.id, difficulty: value });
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
