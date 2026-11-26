import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ButtonComponent } from '../../components/button/button.component';
import { TaskProgressComponent } from '../../components/task-progress/task-progress.component';
import { APP_ROUTE_PREFIX } from '../../config/app-route-prefix';

@Component({
  selector: 'app-task-progress-page',
  imports: [RouterLink, TaskProgressComponent, ButtonComponent],
  template: `<main class="journal-page">
    <a
      class="back"
      [routerLink]="routePrefix + '/habitica-tasks'"
      appButton="outlined"
      size="small"
    >
      <span aria-hidden="true">←</span> Wróć do zadań
    </a>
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
      margin-block-end: var(--space-3);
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
  readonly routePrefix = inject(APP_ROUTE_PREFIX);
  readonly taskId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('taskId') ?? '')),
    { initialValue: '' },
  );
}
