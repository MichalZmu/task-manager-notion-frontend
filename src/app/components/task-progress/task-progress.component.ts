import { TaskResumptionComponent } from '../task-resumption/task-resumption.component';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import {
  ProgressEntry,
  ProgressInput,
  groupProgress,
  progressDateLabel,
  progressDurationLabel,
} from '../../models/task-progress.model';
import { TaskProgressService } from '../../services/task-progress.service';
import { ButtonComponent } from '../button/button.component';
import { ProgressTimelineComponent } from '../progress-timeline/progress-timeline.component';
import { ProgressEntryFormComponent } from '../progress-entry-form/progress-entry-form.component';
import { APP_ROUTE_PREFIX } from '../../config/app-route-prefix';

@Component({
  selector: 'app-task-progress',
  imports: [
    NgTemplateOutlet,
    TaskResumptionComponent,
    ButtonComponent,
    RouterLink,
    ProgressEntryFormComponent,
    ProgressTimelineComponent,
    ConfirmPopupModule,
  ],
  providers: [TaskProgressService, ConfirmationService],
  templateUrl: './task-progress.component.html',
  styleUrl: './task-progress.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskProgressComponent {
  taskId = input.required<string>();
  full = input(false);
  readonly store = inject(TaskProgressService);
  readonly routePrefix = inject(APP_ROUTE_PREFIX);
  readonly groups = computed(() => groupProgress(this.store.entries()));
  readonly editing = signal<ProgressEntry | null | undefined>(undefined);
  readonly dateLabel = progressDateLabel;
  readonly durationLabel = progressDurationLabel;
  private operationId = '';
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private injector = inject(Injector);
  private readonly confirmation = inject(ConfirmationService);

  constructor() {
    effect(() => {
      const id = this.taskId();
      const full = this.full();
      untracked(() => this.store.select(id, full));
    });
    effect(() => {
      this.store.contextRevision();
      untracked(() => {
        this.editing.set(undefined);
        this.confirmation.close();
      });
    });
  }

  edit(entry: ProgressEntry | null) {
    this.operationId = crypto.randomUUID();
    this.store.actionError.set('');
    this.store.notice.set('');
    this.confirmation.close();
    this.editing.set(entry);
    afterNextRender(() => this.host.nativeElement.querySelector('textarea')?.focus(), {
      injector: this.injector,
    });
  }

  save(input: ProgressInput) {
    this.store.save(input, this.editing()?.id ?? null, this.operationId, () => this.closeEditor());
  }

  closeEditor() {
    this.editing.set(undefined);
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLButtonElement>('.add-progress')?.focus(),
      { injector: this.injector },
    );
  }

  confirmRemove(event: Event, entry: ProgressEntry) {
    if (this.store.pending()) return;
    this.confirmation.confirm({
      target: event.currentTarget ?? event.target ?? undefined,
      message: 'Usunąć ten wpis?',
      rejectLabel: 'Anuluj',
      acceptLabel: 'Usuń wpis',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      acceptButtonProps: { severity: 'danger', outlined: true },
      accept: () => this.remove(entry.id),
    });
  }

  remove(id: string) {
    this.store.remove(id, () => {
      if (this.editing()?.id === id) this.editing.set(undefined);
    });
  }
}
