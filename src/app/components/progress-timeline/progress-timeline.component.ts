import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, input } from '@angular/core';
import { ProgressEntry, progressDateLabel } from '../../models/task-progress.model';

@Component({
  selector: 'app-progress-timeline',
  imports: [NgTemplateOutlet],
  templateUrl: './progress-timeline.component.html',
  styleUrl: './progress-timeline.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressTimelineComponent {
  groups = input.required<{ date: string; entries: ProgressEntry[] }[]>();
  entryTemplate = input.required<TemplateRef<{ $implicit: ProgressEntry }>>();
  readonly dateLabel = progressDateLabel;
  entryCount(count: number) {
    const few = count % 10 >= 2 && count % 10 <= 4 && !(count % 100 >= 12 && count % 100 <= 14);
    return `${count} ${count === 1 ? 'wpis' : few ? 'wpisy' : 'wpisów'}`;
  }
}
