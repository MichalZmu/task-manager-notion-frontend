import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { APP_ROUTE_PREFIX } from '../config/app-route-prefix';
import {
  StatisticsLayout,
  StatisticsTileId,
  availableStatisticsTiles,
  defaultStatisticsLayout,
  normalizeStatisticsLayout,
} from '../models/statistics-layout.model';

@Injectable()
export class StatisticsLayoutService {
  private auth = inject(AuthService);
  private user = inject(UserService);
  private destroy = inject(DestroyRef);
  private document = inject(DOCUMENT);
  private routePrefix = inject(APP_ROUTE_PREFIX);
  private request?: Subscription;
  private write?: Subscription;
  private epoch = 0;
  private token: string | null | undefined;
  readonly accountEpoch = signal(0);
  readonly hasSession = signal(false);
  readonly saved = signal(defaultStatisticsLayout());
  readonly draft = signal<StatisticsLayout | null>(null);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly saveError = signal('');
  readonly announcement = signal('');
  readonly catalog = availableStatisticsTiles();
  readonly current = computed(() => this.draft() ?? this.saved());
  readonly visible = computed(() =>
    this.current().tiles.filter(
      (tile) => tile.visible && this.catalog.some((item) => item.id === tile.id),
    ),
  );
  readonly hidden = computed(() =>
    this.catalog.filter(
      (tile) => !this.current().tiles.some((item) => item.id === tile.id && item.visible),
    ),
  );

  constructor() {
    this.auth.authChanges$.pipe(takeUntilDestroyed()).subscribe(() => this.load());
    const storage = () => {
      if (this.auth.getToken() !== this.token) this.load();
    };
    this.document.defaultView?.addEventListener('storage', storage);
    this.destroy.onDestroy(() => {
      this.request?.unsubscribe();
      this.write?.unsubscribe();
      this.document.defaultView?.removeEventListener('storage', storage);
    });
  }

  load() {
    this.request?.unsubscribe();
    this.write?.unsubscribe();
    const epoch = ++this.epoch;
    this.accountEpoch.set(epoch);
    const token = this.auth.getToken();
    this.token = token;
    this.hasSession.set(!!token);
    this.saved.set(defaultStatisticsLayout());
    this.draft.set(null);
    this.loaded.set(false);
    this.saving.set(false);
    this.error.set('');
    this.saveError.set('');
    this.announcement.set('');
    this.loading.set(!!token);
    if (!token) return;
    this.request = this.user
      .getStatisticsLayout()
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: ({ layout }) => {
          if (epoch !== this.epoch || token !== this.auth.getToken()) return;
          try {
            this.saved.set(normalizeStatisticsLayout(layout));
            this.loaded.set(true);
            this.loading.set(false);
          } catch {
            this.readFailed();
          }
        },
        error: (error) => {
          if (epoch !== this.epoch || token !== this.auth.getToken()) return;
          if (error.status === 401) this.auth.logout();
          else this.readFailed();
        },
      });
  }
  private readFailed() {
    this.loading.set(false);
    this.error.set(
      'Nie udało się odczytać układu. Pokazujemy układ domyślny. Edycja będzie dostępna po ponowieniu odczytu.',
    );
  }
  edit() {
    if (!this.loaded() || this.saving()) return;
    this.draft.set(structuredClone(this.saved()));
    this.saveError.set('');
    this.announcement.set('Edytujesz szkic układu. Zapisz, aby zachować zmiany.');
  }
  cancel() {
    if (this.saving()) return;
    this.draft.set(null);
    this.saveError.set('');
    this.announcement.set('Odrzucono zmiany układu.');
  }
  reset() {
    if (this.saving() || !this.loaded()) return;
    this.draft.set(defaultStatisticsLayout());
    this.announcement.set('Przywrócono domyślny układ w szkicu.');
  }
  setVisible(id: StatisticsTileId, visible: boolean) {
    if (!this.draft() || this.saving()) return;
    this.draft.update((layout) => ({
      ...layout!,
      tiles: layout!.tiles.map((tile) => (tile.id === id ? { ...tile, visible } : tile)),
    }));
    this.announcement.set(
      `${visible ? 'Dodano' : 'Ukryto'} kafelek: ${this.catalog.find((tile) => tile.id === id)?.title}.`,
    );
  }
  move(id: StatisticsTileId, offset: number) {
    const visible = this.visible();
    this.reorder(
      visible.findIndex((tile) => tile.id === id),
      visible.findIndex((tile) => tile.id === id) + offset,
    );
  }
  reorder(from: number, to: number) {
    if (
      !this.draft() ||
      this.saving() ||
      from === to ||
      from < 0 ||
      from >= this.visible().length ||
      to < 0 ||
      to >= this.visible().length
    )
      return;
    const visible = [...this.visible()];
    const [moved] = visible.splice(from, 1);
    visible.splice(to, 0, moved);
    let index = 0;
    const ids = new Set(visible.map((tile) => tile.id));
    this.draft.update((layout) => ({
      ...layout!,
      tiles: layout!.tiles.map((tile) => (ids.has(tile.id) ? visible[index++] : tile)),
    }));
    this.announcement.set(
      `Przeniesiono ${this.catalog.find((tile) => tile.id === moved.id)?.title} na pozycję ${to + 1}.`,
    );
  }
  save() {
    const draft = this.draft();
    if (!draft || this.saving() || !this.loaded()) return;
    const epoch = this.epoch;
    const token = this.token;
    this.saving.set(true);
    this.saveError.set('');
    this.write = this.user
      .updateStatisticsLayout(draft)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: ({ layout }) => {
          if (epoch !== this.epoch || token !== this.auth.getToken()) return;
          try {
            this.saved.set(normalizeStatisticsLayout(layout));
            this.draft.set(null);
            this.saving.set(false);
            this.announcement.set(this.routePrefix === '/demo' ? 'Zapisano układ.' : 'Zapisano układ na koncie.');
          } catch {
            this.writeFailed();
          }
        },
        error: (error) => {
          if (epoch !== this.epoch || token !== this.auth.getToken()) return;
          if (error.status === 401) this.auth.logout();
          else this.writeFailed();
        },
      });
  }
  private writeFailed() {
    this.saving.set(false);
    this.saveError.set(
      'Nie udało się zapisać układu. Szkic pozostał dostępny. Spróbuj zapisać ponownie.',
    );
  }
}
