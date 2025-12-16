import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

interface BorrowerState {
  code: string;
  amount: number; // w mln
  color: string;
}

@Component({
  selector: 'app-completion-level',
  imports: [DecimalPipe],
  templateUrl: './completion-level.component.html',
  styleUrl: './completion-level.component.scss'
})
export class CompletionLevel {

  max = input.required<number>();
  value = input.required<number>();
  title = input<string>('');
  valueGraph = computed(() => {
    return this.value() / this.max();
  })
}
