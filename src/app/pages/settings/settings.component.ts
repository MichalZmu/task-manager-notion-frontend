import { Component } from '@angular/core';
import { MatGridListModule } from '@angular/material/grid-list';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-settings',
  imports: [MatGridListModule, ButtonModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {}
