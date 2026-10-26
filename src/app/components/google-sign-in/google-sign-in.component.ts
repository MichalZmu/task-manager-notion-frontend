import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  NgZone,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { merge, Subject, takeUntil } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../services/auth.service';
import { GoogleAttempt, GoogleAuthService, GoogleResult } from '../../services/google-auth.service';
import { DEFAULT_APP_ROUTE } from '../../config/app-modules.config';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-google-sign-in',
  imports: [FormsModule, RouterLink],
  templateUrl: './google-sign-in.component.html',
  styleUrl: './google-sign-in.component.scss',
})
export class GoogleSignInComponent implements AfterViewInit {
  readonly publicDocumentsEnabled = environment.publicDocumentsEnabled;
  readonly linking = input(false);
  readonly rememberMe = input(false);
  readonly disabled = input(false);
  readonly connected = output<void>();
  readonly google = inject(GoogleAuthService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly destroy = inject(DestroyRef);
  private readonly platform = inject(PLATFORM_ID);
  private readonly host = viewChild<ElementRef<HTMLElement>>('googleButton');
  private readonly cancelled$ = new Subject<void>();
  private generation = 0;
  private revision = 0;
  private attempt?: GoogleAttempt;
  private expiry?: ReturnType<typeof setTimeout>;
  private sdk?: Awaited<ReturnType<GoogleAuthService['loadSdk']>>;
  readonly state = signal<
    'idle' | 'loading' | 'ready' | 'waiting' | 'verifying' | 'consent' | 'confirm' | 'error'
  >('idle');
  readonly message = signal('');
  readonly email = signal('');
  password = '';
  acceptTerms = false;

  constructor() {
    merge(this.auth.authChanges$, this.auth.pendingAuthCancelled$)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cancel());
    this.destroy.onDestroy(() => {
      this.cancel();
      this.cancelled$.complete();
    });
  }
  ngAfterViewInit() {
    if (isPlatformBrowser(this.platform) && !this.linking()) void this.start();
  }
  async start() {
    if (this.disabled() || !this.google.configured || (this.linking() && !this.password)) return;
    this.cancel(false);
    const generation = this.generation;
    this.revision = this.auth.revision;
    this.state.set('loading');
    this.message.set('');
    try {
      const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('');
      this.sdk = await this.google.loadSdk();
      if (!this.active(generation)) return;
      this.google
        .begin(key, this.linking(), this.password)
        .pipe(takeUntil(this.cancelled$), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (result) => {
            if (!this.active(generation)) return;
            this.attempt = { ...result, browserKey: key };
            this.state.set('ready');
            this.google.render(
              this.sdk!,
              this.host()!.nativeElement,
              this.attempt,
              (credential) => this.zone.run(() => this.receive(credential, generation)),
              () =>
                this.zone.run(() => {
                  if (this.active(generation) && this.state() === 'ready')
                    this.state.set('waiting');
                }),
              this.linking(),
            );
            this.expiry = this.zone.runOutsideAngular(() =>
              setTimeout(
                () => this.zone.run(() => this.fail('Próba wygasła. Rozpocznij ponownie.')),
                Math.max(0, Date.parse(result.expiresAt) - Date.now()),
              ),
            );
          },
          error: (error) => this.fail(this.errorText(error)),
        });
    } catch {
      if (this.active(generation))
        this.fail('Nie udało się załadować Google. Sprawdź połączenie lub użyj hasła.');
    }
  }
  private receive(credential: string, generation: number) {
    if (
      !this.active(generation) ||
      this.disabled() ||
      !this.attempt ||
      !['ready', 'waiting'].includes(this.state())
    )
      return;
    this.state.set('verifying');
    this.google
      .verify(this.attempt, credential, this.linking())
      .pipe(takeUntil(this.cancelled$), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (result) => {
          if (!this.active(generation)) return;
          if ('token' in result) this.finish(result);
          else {
            this.email.set(result.email);
            this.state.set(this.linking() ? 'confirm' : 'consent');
          }
        },
        error: (error) => this.fail(this.errorText(error)),
      });
  }
  complete() {
    if (
      !this.attempt ||
      (!this.linking() && this.publicDocumentsEnabled && !this.acceptTerms) ||
      !['consent', 'confirm'].includes(this.state())
    )
      return;
    const generation = this.generation;
    this.state.set('verifying');
    this.google
      .complete(
        this.attempt,
        this.linking(),
        this.password,
        this.publicDocumentsEnabled && this.acceptTerms,
      )
      .pipe(takeUntil(this.cancelled$), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (result) => {
          if (!this.active(generation)) return;
          if ('token' in result) this.finish(result);
          else if ('connected' in result && result.connected) {
            this.cancel();
            this.connected.emit();
          }
        },
        error: (error) => this.fail(this.errorText(error)),
      });
  }
  cancel(clearPassword = true) {
    this.generation++;
    this.cancelled$.next();
    clearTimeout(this.expiry);
    this.attempt = undefined;
    this.sdk?.cancel();
    this.sdk?.disableAutoSelect();
    this.host()?.nativeElement.replaceChildren();
    if (clearPassword) this.password = '';
    this.acceptTerms = false;
    this.email.set('');
    this.message.set('');
    this.state.set('idle');
  }
  private active(generation: number) {
    return (
      !this.destroy.destroyed &&
      generation === this.generation &&
      this.revision === this.auth.revision
    );
  }
  private fail(message: string) {
    this.cancel();
    this.message.set(message);
    this.state.set('error');
  }
  private errorText(error: { error?: { error?: string }; status?: number }) {
    return (
      error.error?.error ?? 'Nie udało się połączyć z serwerem. Spróbuj ponownie lub użyj hasła.'
    );
  }
  private finish(result: Extract<GoogleResult, { token: string }>) {
    if (this.auth.acceptGoogleSession(result, this.rememberMe(), this.revision))
      void this.router.navigate([DEFAULT_APP_ROUTE]);
  }
}
