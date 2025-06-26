import { Component, inject, Inject } from '@angular/core';
import { MatListModule } from '@angular/material/list';
import { Router } from '@angular/router';

@Component({
  selector: 'app-side-navigation',
  imports: [MatListModule],
  templateUrl: './side-navigation.component.html',
  styleUrl: './side-navigation.component.scss',
})
export class SideNavigationComponent {
  private router = inject(Router);

  navigation(link: string) {
    this.router.navigate([link]);
  }
}
