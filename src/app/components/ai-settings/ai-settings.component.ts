import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmationService } from 'primeng/api';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import { AiSettingsStore } from '../../services/ai-settings.store';
import { APP_ROUTE_PREFIX } from '../../config/app-route-prefix';
import { FormFieldComponent } from '../form-field/form-field.component';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-ai-settings',
  imports: [FormsModule, FormFieldComponent, ButtonComponent, ConfirmPopupModule],
  providers: [AiSettingsStore, ConfirmationService],
  templateUrl: './ai-settings.component.html',
  styleUrl: './ai-settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiSettingsComponent implements OnInit {
  readonly store = inject(AiSettingsStore);
  readonly demo = inject(APP_ROUTE_PREFIX) === '/demo';
  private readonly confirmation = inject(ConfirmationService);
  ngOnInit() {
    this.store.load();
  }
  confirmRemove(event: Event) {
    this.confirmation.confirm({
      target: event.currentTarget ?? event.target ?? undefined,
      message: 'Usunąć klucz OpenAI? Zapisane analizy pozostaną na koncie.',
      rejectLabel: 'Anuluj',
      acceptLabel: 'Usuń klucz',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      acceptButtonProps: { severity: 'danger', outlined: true },
      accept: () => this.store.remove(),
    });
  }
}
