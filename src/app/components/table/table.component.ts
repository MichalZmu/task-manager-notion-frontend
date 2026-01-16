import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TimeUntilLastEditPipe } from '../../pipes/time-until-last-edit.pipe';
import { TableModule } from 'primeng/table';
import { TableColumn } from '../../interfaces/table-clumn.interface';

@Component({
  selector: 'app-table',
  imports: [CommonModule, TimeUntilLastEditPipe, TableModule],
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

  rowClick = output<T>();

  onRowClick(item: T) {
    this.rowClick.emit(item);
  }
}
