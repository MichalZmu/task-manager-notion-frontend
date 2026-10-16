export interface TableColumn<T> {
  field: string;
  header: string;
  type: 'text' | 'date' | 'timeAgo' | 'markAsCompleted';
  resolve?: (item: any) => any;
  actionLabel?: string;
  action?: (item: T) => void;
  disabled?: (item: T) => boolean;
}
