import { InfoTooltipComponent } from '../info-tooltip/info-tooltip.component';
import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { ProgressEntry, ProgressInput } from '../../models/task-progress.model';
import { warsawDate } from '../../utils/habitica-date';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-progress-entry-form',
  imports: [FormsModule, DatePickerModule, ButtonComponent, InfoTooltipComponent],
  templateUrl: './progress-entry-form.component.html',
  styleUrl: './progress-entry-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressEntryFormComponent {
  entry = input<ProgressEntry | null>(null);
  pending = input(false);
  error = input('');
  save = output<ProgressInput>();
  cancel = output<void>();
  workDate: Date | null = null;
  description = '';
  durationMinutes: number | null = null;

  constructor() {
    effect(() => {
      const entry = this.entry();
      const workDate = entry?.workDate ?? warsawDate();
      this.workDate = workDate ? new Date(`${workDate}T00:00:00`) : null;
      this.description = entry?.description ?? '';
      this.durationMinutes = entry?.durationMinutes ?? null;
    });
  }

  submit() {
    if (this.pending() || !this.description.trim() || !this.workDate) return;
    this.save.emit({
      workDate: [
        this.workDate.getFullYear(),
        String(this.workDate.getMonth() + 1).padStart(2, '0'),
        String(this.workDate.getDate()).padStart(2, '0'),
      ].join('-'),
      description: this.description.trim(),
      durationMinutes: this.durationMinutes,
    });
  }
}
