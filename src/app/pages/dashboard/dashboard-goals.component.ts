import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../components/button/button.component';

export interface GoalProgressCard {
  id: string;
  label: string;
  current: number | null;
  target: number | null;
  unit: string;
  progress: number;
  deltaText: string;
  status: 'ahead' | 'behind' | 'idle' | 'untracked';
  tracked: boolean;
}

@Component({
  selector: 'app-dashboard-goals',
  imports: [RouterLink, ButtonComponent],
  templateUrl: './dashboard-goals.component.html',
  styleUrl: './dashboard-goals.component.scss',
})
export class DashboardGoalsComponent {
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly goals = input<GoalProgressCard[]>([]);
  readonly completed = input(0);
  readonly total = input(0);
  readonly retry = output<void>();
}
