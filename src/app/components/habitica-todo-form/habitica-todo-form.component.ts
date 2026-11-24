import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { MultiSelectModule } from 'primeng/multiselect';
import {
  HABITICA_DIFFICULTIES,
  HabiticaAttribute,
  HabiticaTodoInput,
  HabiticaTodoOptions,
} from '../../models/habitica.model';
import { ButtonComponent } from '../button/button.component';
import { FormFieldComponent } from '../form-field/form-field.component';

type ChecklistControl = FormGroup<{ text: FormControl<string>; completed: FormControl<boolean> }>;

@Component({
  selector: 'app-habitica-todo-form',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    DialogModule,
    MultiSelectModule,
    FormFieldComponent,
  ],
  templateUrl: './habitica-todo-form.component.html',
  styleUrl: './habitica-todo-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HabiticaTodoFormComponent {
  readonly options = input<HabiticaTodoOptions | null>(null);
  readonly optionsLoading = input(false);
  readonly optionsError = input('');
  readonly saving = input(false);
  readonly problem = input<{ message: string; unconfirmed: boolean } | null>(null);
  readonly retryOptions = output<void>();
  readonly save = output<HabiticaTodoInput>();
  readonly close = output<void>();

  private readonly injector = inject(Injector);
  private readonly keepEditingButton = viewChild<unknown, ElementRef<HTMLButtonElement>>(
    'keepEditing',
    { read: ElementRef },
  );
  private readonly cancelButton = viewChild<unknown, ElementRef<HTMLButtonElement>>('cancel', {
    read: ElementRef,
  });
  private readonly itemInputs = viewChildren<ElementRef<HTMLInputElement>>('itemInput');

  protected readonly confirmDiscard = signal(false);
  protected readonly difficulties = HABITICA_DIFFICULTIES;
  protected readonly attributes: { value: HabiticaAttribute; label: string }[] = [
    { value: 'str', label: 'Siła' },
    { value: 'int', label: 'Inteligencja' },
    { value: 'per', label: 'Percepcja' },
    { value: 'con', label: 'Kondycja' },
  ];
  protected readonly checklist = new FormArray<ChecklistControl>([]);
  protected readonly form = new FormGroup({
    text: new FormControl('', { nonNullable: true, validators: Validators.pattern(/\S/) }),
    notes: new FormControl('', { nonNullable: true }),
    priority: new FormControl(1, { nonNullable: true }),
    date: new FormControl('', { nonNullable: true }),
    tags: new FormControl<string[] | null>([]),
    checklist: this.checklist,
    attribute: new FormControl<HabiticaAttribute | ''>('', { nonNullable: true }),
    alias: new FormControl('', { nonNullable: true }),
  });

  protected addItem() {
    this.checklist.push(
      new FormGroup({
        text: new FormControl('', { nonNullable: true }),
        completed: new FormControl(false, { nonNullable: true }),
      }),
    );
    this.form.markAsDirty();
    afterNextRender(() => this.itemInputs().at(-1)?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  protected removeItem(index: number) {
    this.checklist.removeAt(index);
    this.form.markAsDirty();
  }

  protected moveItem(index: number, direction: number) {
    const destination = index + direction;
    if (destination < 0 || destination >= this.checklist.length) return;
    const item = this.checklist.at(index);
    this.checklist.removeAt(index);
    this.checklist.insert(destination, item);
    this.form.markAsDirty();
  }

  protected clearDate() {
    this.form.controls.date.setValue('');
    this.form.markAsDirty();
  }

  protected requestClose() {
    if (this.saving() || this.confirmDiscard()) return;
    if (this.form.pristine) {
      this.close.emit();
      return;
    }
    this.confirmDiscard.set(true);
    afterNextRender(() => this.keepEditingButton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  protected returnToForm() {
    this.confirmDiscard.set(false);
    afterNextRender(() => this.cancelButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected onEscape(event: Event) {
    if (event.defaultPrevented) return;
    if (this.confirmDiscard()) this.returnToForm();
    else this.requestClose();
  }

  protected submit() {
    const options = this.options();
    const { text, notes, priority, date, tags, checklist, attribute, alias } =
      this.form.getRawValue();
    if (
      !options ||
      this.optionsLoading() ||
      this.saving() ||
      this.form.invalid ||
      !text.trim() ||
      this.confirmDiscard()
    )
      return;

    const availableTags = new Set(options.tags.map(({ id }) => id));
    const selectedTags = tags?.filter((id) => availableTags.has(id));
    const items = checklist
      .map((item) => ({ ...item, text: item.text.trim() }))
      .filter((item) => item.text);
    this.save.emit({
      text: text.trim(),
      priority,
      ...(notes.trim() && { notes }),
      ...(date && { date }),
      ...(selectedTags?.length && { tags: selectedTags }),
      ...(items.length && { checklist: items }),
      ...(options.canSetAttribute && attribute && { attribute }),
      ...(options.canSetAlias && alias.trim() && { alias: alias.trim() }),
    });
  }
}
