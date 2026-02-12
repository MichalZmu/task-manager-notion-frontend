import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [
    FormsModule,
    RouterModule,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  isSidenavOpened = true;

  toggleSidenav(): void {
    this.isSidenavOpened = !this.isSidenavOpened;
  }
  title = 'task-manager-notion-frontend';
}
