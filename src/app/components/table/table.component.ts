import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TimeUntilLastEditPipe } from '../../pipes/time-until-last-edit.pipe';
import { TableModule } from 'primeng/table';
import { TableColumn } from '../../interfaces/table-clumn.interface';
import { ButtonComponent } from '../button/button.component';

export type TableTheme = 'habitica' | 'notion';

@Component({
  selector: 'app-table',
  imports: [CommonModule, TimeUntilLastEditPipe, TableModule, ButtonComponent],
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent<T> {
  title = input<string>('');

  data = input.required<T[]>();
  columns = input.required<TableColumn<T>[]>();

  isLoading = input<boolean>(false);
  errorMessage = input<string | null>(null);
  theme = input<TableTheme>('habitica');
  containerClass = computed(() => `theme-container theme-${this.theme()}`);

  rowClick = output<T>();

  onRowClick(item: T) {
    this.rowClick.emit(item);
  }

  onColumnActionClick(event: MouseEvent, item: T, column: TableColumn<T>) {
    event.stopPropagation();
    column.action?.(item);
  }

  getCellValue(item: any, field: string, resolve?: (item: T) => any): any {
    if (resolve) return resolve(item);
    if (!field) return null;
    return field.split('.').reduce((obj, key) => {
      return obj ? obj[key] : null;
    }, item);
  }
}
