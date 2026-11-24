import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  viewChild,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { InfoTooltipComponent } from '../../../components/info-tooltip/info-tooltip.component';
import { ButtonComponent } from '../../../components/button/button.component';
import { FormFieldComponent } from '../../../components/form-field/form-field.component';
import { AuthService } from '../../../services/auth.service';
import {
  CardPlanning,
  MyTasksService,
  TagField,
  TagFieldChange,
} from '../../../services/my-tasks.service';

import { formatCardEstimate, parseCardEstimate } from './card-estimate';

let nextId = 0;
@Component({
  selector: 'app-card-fields',
  imports: [ButtonComponent, InfoTooltipComponent, FormFieldComponent],
  templateUrl: './card-fields.component.html',
  styleUrl: './card-fields.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardFieldsComponent {
  readonly token = input.required<string>();
  readonly planning = input<CardPlanning | null>(null);
  readonly disabled = input(false);
  readonly planningChange = output<CardPlanning>();
  readonly validationChange = output<string>();
  protected readonly estimateError = signal('');
  protected readonly estimateHint = 'Np. 45 min lub 1h 30min. Sama liczba oznacza minuty.';
  private readonly api = inject(MyTasksService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly confirmation = viewChild<ElementRef<HTMLElement>>('confirmation');
  private fieldsRevision = 0;
  protected readonly prefix = `card-fields-${++nextId}`;
  protected readonly fields = signal<TagField[]>([]);
  protected readonly loaded = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly pendingDelete = signal<TagFieldChange | null>(null);

  constructor() {
    effect(() => {
      const token = this.token();
      void this.load(token);
    });
    this.api.fieldChanges$.pipe(takeUntilDestroyed()).subscribe(({ token, fields }) => {
      if (this.auth.getToken() === token && this.token() === token) this.acceptFields(fields);
    });
  }
  async load(token = this.token()) {
    const revision = ++this.fieldsRevision;
    this.loaded.set(false);
    this.error.set('');
    try {
      const { fields } = await firstValueFrom(
        this.api.getTagFields(token).pipe(takeUntilDestroyed(this.destroyRef)),
      );
      if (
        this.auth.getToken() !== token ||
        this.token() !== token ||
        revision !== this.fieldsRevision
      )
        return;
      this.acceptFields(fields);
    } catch (error) {
      this.failed(error, token);
    }
  }
  protected update(patch: Partial<CardPlanning>) {
    const current = this.planning();
    if (!current || this.disabled() || this.busy()) return;
    if ('estimateMinutes' in patch) {
      this.estimateError.set('');
      this.validationChange.emit('');
    }
    this.planningChange.emit({ ...current, ...patch });
  }
  protected date(value: string) {
    this.update({ dueDate: value || null, ...(!value ? { dueTime: null } : {}) });
  }
  protected priority(value: string) {
    if (value === '' || value === 'low' || value === 'medium' || value === 'high')
      this.update({ priority: value || null });
  }
  protected estimate(value: string) {
    const minutes = parseCardEstimate(value);
    const error = minutes === undefined ? 'Wpisz czas, np. 45 min lub 1h 30min.' : '';
    this.estimateError.set(error);
    this.validationChange.emit(error);
    if (!error) this.update({ estimateMinutes: minutes ?? null });
  }
  protected estimateValue() {
    return formatCardEstimate(this.planning()?.estimateMinutes ?? null);
  }
  protected selected(fieldId: string, tagId: string) {
    return !!this.planning()
      ?.tags.find((value) => value.fieldId === fieldId)
      ?.tagIds.includes(tagId);
  }
  protected toggle(fieldId: string, tagId: string) {
    const current = this.planning();
    if (!current) return;
    const ids = current.tags.find((value) => value.fieldId === fieldId)?.tagIds ?? [];
    const tagIds = ids.includes(tagId) ? ids.filter((id) => id !== tagId) : [...ids, tagId];
    this.update({
      tags: [
        ...current.tags.filter((value) => value.fieldId !== fieldId),
        { fieldId, tagIds },
      ].filter((value) => value.tagIds.length),
    });
  }
  protected async change(change: TagFieldChange, reset?: HTMLInputElement) {
    if (this.busy() || this.disabled()) return;
    const token = this.token();
    this.busy.set(true);
    this.error.set('');
    this.message.set('Zapisywanie konfiguracji…');
    try {
      const { fields } = await firstValueFrom(
        this.api.changeTagFields(token, change).pipe(takeUntilDestroyed(this.destroyRef)),
      );
      if (this.auth.getToken() !== token || this.token() !== token) return;
      this.acceptFields(fields);
      this.pendingDelete.set(null);
      if (reset) reset.value = '';
      this.message.set('Zapisano konfigurację pól.');
    } catch (error) {
      this.message.set('');
      if (this.auth.getToken() !== token) return;
      if (error instanceof HttpErrorResponse && error.error?.code === 'CONFIRM_DELETE') {
        this.pendingDelete.set({ ...change, confirm: true } as TagFieldChange);
        afterNextRender(() => this.confirmation()?.nativeElement.focus(), {
          injector: this.injector,
        });
      } else this.failed(error, token);
    } finally {
      if (this.token() === token) this.busy.set(false);
    }
  }
  private acceptFields(fields: TagField[]) {
    this.fieldsRevision++;
    this.fields.set(fields);
    this.loaded.set(true);
    const current = this.planning();
    if (!current) return;
    const tags = current.tags.flatMap((value) => {
      const field = fields.find((field) => field.id === value.fieldId);
      const tagIds = value.tagIds.filter((id) => field?.tags.some((tag) => tag.id === id));
      return tagIds.length ? [{ fieldId: value.fieldId, tagIds }] : [];
    });
    if (JSON.stringify(tags) !== JSON.stringify(current.tags))
      this.planningChange.emit({ ...current, tags });
  }
  private failed(error: unknown, token: string) {
    if (this.auth.getToken() !== token || this.token() !== token) return;
    if (error instanceof HttpErrorResponse && error.status === 401) this.auth.logout();
    this.error.set(
      error instanceof HttpErrorResponse && typeof error.error?.error === 'string'
        ? error.error.error
        : 'Nie udało się odczytać lub zapisać konfiguracji pól. Spróbuj ponownie.',
    );
  }
}
