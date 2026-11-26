import { Component, inject, input, output } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NAVIGATION_ITEMS } from '../navigation/navigation-items';

@Component({
  selector: 'app-toolbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './toolbar.component.html',
  styleUrl: './toolbar.component.scss',
})
export class ToolbarComponent {
  onSideMenuToggle = output();
  menuExpanded = input(false);
  readonly items = input(NAVIGATION_ITEMS);
  readonly logoutLabel = input('Wyloguj');

  private authService = inject(AuthService);
  private router = inject(Router);

  logout() {
    this.authService.logout();
    this.router.navigate(['auth/login']);
  }
}
