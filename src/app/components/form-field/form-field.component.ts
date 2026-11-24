import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { InfoTooltipComponent } from '../info-tooltip/info-tooltip.component';

@Component({
  selector: 'app-form-field',
  imports: [InfoTooltipComponent],
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'form-field' },
})
export class FormFieldComponent {
  readonly controlId = input.required<string>();
  readonly label = input.required<string>();
  readonly helpText = input<string>();
  readonly helpLabel = input<string>('Dodatkowa informacja');
  readonly hint = input<string>();
  readonly error = input<string | null>();
  readonly describedBy = computed(() => {
    const ids = [
      this.helpText() ? `${this.controlId()}-help` : '',
      this.hint() ? `${this.controlId()}-hint` : '',
      this.error() ? `${this.controlId()}-error` : '',
    ].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });
}
