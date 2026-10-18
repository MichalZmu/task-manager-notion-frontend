import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { publicDocuments } from '../../config/public-documents';
@Component({
  selector: 'app-public-document',
  imports: [RouterLink],
  styleUrls: ['../login/login.component.scss'],
  template: `<div class="login-container">
    <section class="login-card">
      <div class="login-header">
        <h1>{{ kind === 'terms' ? 'Regulamin' : 'Polityka prywatności' }}</h1>
      </div>
      @if (url) {
        <p><a [href]="url" rel="noopener noreferrer">Otwórz opublikowany dokument</a></p>
      } @else {
        <p role="status">
          Dokument nie został jeszcze opublikowany. Docelowa treść oczekuje na dostarczenie przez
          właściciela aplikacji.
        </p>
      }
      <a routerLink="/auth/login" [queryParams]="{ mode: 'register' }">Wróć do rejestracji</a>
      <p><a routerLink="/auth/login">Wróć do logowania</a></p>
    </section>
  </div>`,
})
export class PublicDocumentComponent {
  kind = inject(ActivatedRoute).snapshot.data['document'] as 'terms' | 'privacy';
  url = publicDocuments[this.kind];
}
