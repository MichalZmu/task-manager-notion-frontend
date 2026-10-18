import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SideNavigationComponent } from '../../components/navigation/side-navigation.component';
import { ToolbarComponent } from '../../components/toolbar/toolbar.component';
import { Drawer } from 'primeng/drawer';
import { FocusPanelComponent } from '../../components/focus-panel/focus-panel.component';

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
  isSidenavOpened = false;

  toggleSidenav(): void {
    this.isSidenavOpened = !this.isSidenavOpened;
  }
}
