import { Component, inject, input, output } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { Toolbar } from 'primeng/toolbar';
import { BarsIcon } from 'primeng/icons/bars';

@Component({
  selector: 'app-toolbar',
  imports: [Toolbar, BarsIcon],
  templateUrl: './toolbar.component.html',
  styleUrl: './toolbar.component.scss',
})
export class ToolbarComponent {
  onSideMenuToggle = output();
  menuExpanded = input(false);

  private authService = inject(AuthService);
  private router = inject(Router);

  logout() {
    this.authService.logout();
    this.router.navigate(['auth/login']);
  }
}
