import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MainLayoutComponent } from '../layouts/main-layout/main-layout.component';
import { NAVIGATION_ITEMS } from '../components/navigation/navigation-items';

const DEMO_LINKS = new Set(['/my-tasks', '/habitica-tasks', '/routines', '/statistics']);

@Component({
  selector: 'app-demo-shell',
  imports: [MainLayoutComponent],
  template: `<app-main-layout [navigationItems]="navigationItems" logoutLabel="Wyjdź">
    <p class="notice" role="status">
      Dane są przykładowe i resetują się po odświeżeniu. Habitica jest symulowana.
    </p>
  </app-main-layout>`,
  styles: [
    `
      .notice {
        margin: var(--space-3) var(--space-4);
        font: var(--type-small);
        color: var(--text-secondary);
      }

      @media (max-width: 24rem) {
        .notice {
          margin-inline: var(--space-3);
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoShellComponent {
  readonly navigationItems = NAVIGATION_ITEMS.filter((item) => DEMO_LINKS.has(item.link)).map(
    (item) => ({ ...item, link: `/demo${item.link}` }),
  );
}
