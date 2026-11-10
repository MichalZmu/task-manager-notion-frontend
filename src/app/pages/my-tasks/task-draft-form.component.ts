import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../../components/button/button.component';

@Component({
  selector: 'app-task-draft-form',
  imports: [FormsModule, ButtonComponent],
  templateUrl: './task-draft-form.component.html',
  styleUrl: './task-draft-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDraftFormComponent {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input.required<string>();
  readonly maxLength = input.required<number>();
  readonly inline = input(false);
  readonly busy = input(false);
  readonly draft = model.required<string>();
  readonly submitted = output<void>();
  readonly cancelled = output<void>();

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  constructor() {
    afterNextRender(() => this.field().nativeElement.focus());
  }
}
