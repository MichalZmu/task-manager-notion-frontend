import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Drawer } from 'primeng/drawer';
import { ButtonComponent } from '../../components/button/button.component';

@Component({
  selector: 'app-task-sidebar',
  imports: [Drawer, ButtonComponent],
  templateUrl: './task-sidebar.component.html',
  styleUrl: './task-sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskSidebarComponent {
  readonly heading = input.required<string>();
  readonly closeDisabled = input(false);
  readonly closeRequested = output<void>();
  readonly escapeRequested = output<Event>();

  protected onEscape(event: Event) {
    // Drawer also handles Escape internally when closeOnEscape is false.
    event.stopPropagation();
    this.escapeRequested.emit(event);
  }
}
