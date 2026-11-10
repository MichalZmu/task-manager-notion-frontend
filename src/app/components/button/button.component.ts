import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { ButtonDirective } from 'primeng/button';

type ButtonVariant = 'primary' | 'outlined' | 'text' | 'danger' | 'link';

@Component({
  selector: 'button[appButton], a[appButton]',
  template: '<ng-content />',
  styleUrl: './button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: ButtonDirective, inputs: ['size'] }],
  host: {
    '[class.p-button-outlined]': "variant() === 'outlined'",
    '[class.p-button-text]': "variant() === 'text'",
    '[class.p-button-danger]': "variant() === 'danger'",
    '[class.app-button-link]': "variant() === 'link'",
    '[class.app-button-icon]': 'iconOnly()',
  },
})
export class ButtonComponent {
  readonly variant = input.required<ButtonVariant>({ alias: 'appButton' });
  readonly iconOnly = input(false, { transform: booleanAttribute });
}
