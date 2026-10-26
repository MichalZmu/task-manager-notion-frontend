import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { isAppModuleEnabled } from '../../config/app-modules.config';

@Component({
  selector: 'app-side-navigation',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './side-navigation.component.html',
  styleUrl: './side-navigation.component.scss',
})
export class SideNavigationComponent {
  readonly itemSelected = output<void>();
  readonly closeRequested = output<void>();
  readonly items = [
    { label: 'Pulpit', link: '/dashboard', icon: 'M3 10l9-7 9 7v11h-6v-7H9v7H3z', settings: false },
    ...(isAppModuleEnabled('habitica')
      ? [
          {
            label: 'Zadania Habitica',
            link: '/habitica-tasks',
            icon: 'M9 11l3 3L22 4M21 12v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h12',
            settings: false,
          },
        ]
      : []),
    ...(isAppModuleEnabled('notion')
      ? [
          {
            label: 'Zadania Notion',
            link: '/tasks',
            icon: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
            settings: false,
          },
        ]
      : []),
    {
      label: 'Statystyki',
      link: '/statistics',
      icon: 'M4 3v18h17M8 16v-4M13 16V8M18 16V5',
      settings: false,
    },
    {
      label: 'Ustawienia',
      link: '/settings',
      icon: 'M4 7h16M4 17h16M8 4v6M16 14v6',
      settings: true,
    },
  ];
}
