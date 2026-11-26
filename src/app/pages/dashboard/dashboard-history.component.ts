import { Component, input, output } from '@angular/core';
import { formatWarsawDateTime } from '../../utils/habitica-date';

export interface DashboardActivityEntry {
  id: string;
  label: string;
  meta: string;
  direction: 'up' | 'down';
}

@Component({
  selector: 'app-dashboard-history',
  templateUrl: './dashboard-history.component.html',
  styleUrl: './dashboard-history.component.scss',
})
export class DashboardHistoryComponent {
  readonly firstRecordedAt = input<string | null>(null);
  readonly recentActivity = input<DashboardActivityEntry[]>([]);
  readonly refreshHistory = output<void>();
  readonly formatDateTime = formatWarsawDateTime;
}
