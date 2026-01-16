export interface TableColumn<T> {
  field: keyof T;
  header: string;
  type?: 'text' | 'date';
}
