import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import { APP_ROUTE_PREFIX } from '../../config/app-route-prefix';
import { AiSourceRef } from '../../models/ai-resumption.model';
import { progressDateLabel } from '../../models/task-progress.model';
import { TaskResumptionStore } from '../../services/task-resumption.store';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-task-resumption',
  imports: [RouterLink, ButtonComponent, ConfirmPopupModule],
  providers: [TaskResumptionStore, ConfirmationService],
  templateUrl: './task-resumption.component.html',
  styleUrl: './task-resumption.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskResumptionComponent {
  readonly taskId = input.required<string>();
  readonly revision = input(0);
  readonly store = inject(TaskResumptionStore);
  readonly prefix = inject(APP_ROUTE_PREFIX);
  readonly dateLabel = progressDateLabel;
  private readonly confirmation = inject(ConfirmationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private sourceTrigger: HTMLElement | null = null;
  private readonly dateFormat = new Intl.DateTimeFormat('pl-PL', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Warsaw',
  });
  constructor() {
    effect(() => {
      const taskId = this.taskId(),
        revision = this.revision();
      untracked(() => this.store.select(taskId, revision));
    });
  }
  timestamp(value: string) {
    return this.dateFormat.format(new Date(value));
  }
  openSource(event: Event, ref: AiSourceRef) {
    this.sourceTrigger = event.currentTarget as HTMLElement | null;
    this.store.openSource(ref);
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>('[data-ai-source]')?.focus(),
      { injector: this.injector },
    );
  }
  closeSource() {
    this.store.closeSource();
    this.sourceTrigger?.focus();
  }
  confirmRemove(event: Event) {
    this.confirmation.confirm({
      target: event.currentTarget ?? event.target ?? undefined,
      message: 'Usunąć zapisane podsumowanie?',
      acceptLabel: 'Usuń podsumowanie',
      rejectLabel: 'Anuluj',
      acceptButtonProps: { severity: 'danger', outlined: true },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this.store.remove(),
    });
  }
}
