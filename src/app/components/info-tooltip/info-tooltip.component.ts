import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { Tooltip } from 'primeng/tooltip';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-info-tooltip',
  imports: [ButtonComponent, Tooltip],
  templateUrl: './info-tooltip.component.html',
  styleUrl: './info-tooltip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoTooltipComponent {
  readonly text = input.required<string>();
  readonly label = input.required<string>();
  readonly descriptionId = input<string>();
  protected readonly tooltip = viewChild.required(Tooltip);

  protected dismiss(event: Event) {
    this.tooltip().deactivate();
    event.stopPropagation();
  }
}
