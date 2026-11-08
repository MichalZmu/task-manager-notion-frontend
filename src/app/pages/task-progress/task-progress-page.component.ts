import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { TaskProgressComponent } from '../../components/task-progress/task-progress.component';

@Component({
  selector: 'app-task-progress-page',
  imports: [RouterLink, TaskProgressComponent],
  template: `<main class="journal-page">
    <a class="back" routerLink="/habitica-tasks">← Wróć do zadań</a>
    <div class="journal-surface"><app-task-progress [taskId]="taskId()" [full]="true" /></div>
  </main>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .journal-page {
      padding: var(--space-8) var(--page-gutter);
      max-width: var(--page-max-width);
      margin: auto;
    }
    .back {
      display: inline-flex;
      align-items: center;
      color: var(--color-primary);
      min-height: 44px;
      margin-bottom: 0.75rem;
      font-size: 0.875rem;
    }
    .journal-surface {
      padding: var(--space-6);
      background: var(--bg-surface);
      border-radius: var(--border-radius);
      border: 1px solid var(--border-soft);
      min-width: 0;
    }
    @media (max-width: 700px) {
      .journal-page {
        padding-block: var(--space-4);
      }
      .journal-surface {
        padding: var(--space-4);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskProgressPageComponent {
  readonly taskId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('taskId') ?? '')),
    { initialValue: '' },
  );
}
