import { Component, inject, input } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SideNavigationComponent } from '../../components/navigation/side-navigation.component';
import { ToolbarComponent } from '../../components/toolbar/toolbar.component';
import { Drawer } from 'primeng/drawer';
import { FocusPanelComponent } from '../../components/focus-panel/focus-panel.component';
import { NAVIGATION_ITEMS } from '../../components/navigation/navigation-items';

@Component({
  selector: 'app-main-layout',
  imports: [
    FormsModule,
    RouterModule,
    SideNavigationComponent,
    ToolbarComponent,
    RouterModule,
    Drawer,
    FocusPanelComponent,
  ],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  readonly navigationItems = input(NAVIGATION_ITEMS);
  readonly logoutLabel = input('Wyloguj');
  private document = inject(DOCUMENT);
  isSidenavOpened = false;

  toggleSidenav(): void {
    this.setSidenav(!this.isSidenavOpened);
  }
  setSidenav(open: boolean) {
    this.isSidenavOpened = open;
    if (!open)
      this.document
        .querySelector<HTMLButtonElement>('button[aria-controls="main-navigation"]')
        ?.focus();
  }
  focusNavigation() {
    this.document.querySelector<HTMLButtonElement>('app-side-navigation button')?.focus();
  }
}
