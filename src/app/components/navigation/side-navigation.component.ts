import { Component, inject, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Menu } from 'primeng/menu';
import { MenuItem } from 'primeng/api';
import { isAppModuleEnabled } from '../../config/app-modules.config';

@Component({
  selector: 'app-side-navigation',
  imports: [Menu],
  templateUrl: './side-navigation.component.html',
  styleUrl: './side-navigation.component.scss',
})
export class SideNavigationComponent {
  readonly itemSelected = output<void>();
  private router = inject(Router);
  items = signal<MenuItem[]>(this.createMenuItems());

  navigation(link: string) {
    this.itemSelected.emit();
    this.router.navigate([link]);
  }

  private createMenuItems(): MenuItem[] {
    const moduleItems: MenuItem[] = [
      ...(isAppModuleEnabled('habitica')
        ? [
            {
              label: "Habitica's tasks",
              icon: 'pi pi-check-square',
              routerLink: '/habitica-tasks',
              command: () => this.navigation('habitica-tasks'),
            },
            {
              label: "Habitica's stats",
              icon: 'pi pi-chart-bar',
              routerLink: '/habitica-stats',
              command: () => this.navigation('habitica-stats'),
            },
          ]
        : []),
      ...(isAppModuleEnabled('notion')
        ? [
            {
              label: "Notion's tasks",
              icon: 'pi pi-list',
              routerLink: '/tasks',
              command: () => this.navigation('tasks'),
            },
          ]
        : []),
    ];

    return [
      {
        label: 'Dashboard',
        icon: 'pi pi-home',
        routerLink: '/dashboard',
        command: () => this.navigation('dashboard'),
      },
      ...moduleItems,
      {
        label: 'Statistics',
        icon: 'pi pi-chart-line',
        routerLink: '/statistics',
        command: () => this.navigation('statistics'),
      },
      {
        separator: true,
      },
      {
        label: 'Settings',
        icon: 'pi pi-cog',
        routerLink: '/settings',
        command: () => this.navigation('settings'),
      },
    ];
  }
}
