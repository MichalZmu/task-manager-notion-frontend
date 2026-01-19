export interface TableColumn<T> {
  field: string;
  header: string;
  type: string;
  resolve?: (item: any) => any;
}
