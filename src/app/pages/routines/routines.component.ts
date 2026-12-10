import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ButtonComponent } from '../../components/button/button.component';
import { FormFieldComponent } from '../../components/form-field/form-field.component';
import { DialogModule } from 'primeng/dialog';
import { FormsModule } from '@angular/forms';
import { MultiSelectModule } from 'primeng/multiselect';
import { CdkDrag, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { RoutinesResponse, RoutineItem, RoutinesService } from '../../services/routines.service';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-routines',
  imports: [ButtonComponent, FormFieldComponent, DialogModule, FormsModule, MultiSelectModule, CdkDrag, CdkDragHandle, CdkDropList],
  templateUrl: './routines.component.html',
  styleUrl: './routines.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoutinesComponent implements OnDestroy {
  private readonly service = inject(RoutinesService);
  private readonly auth = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly lifecycle = new Subscription();
  private readSubscription?: Subscription;
  private dayTimer: ReturnType<typeof setTimeout> | null = null;
  private generation = 0;
  private completionGeneration = 0;
  private requestInFlight = false;
  private refreshQueued = false;
  private sessionRevision = this.auth.revision;
  private readonly emptySelection: string[] = [];
  protected readonly data = signal<RoutinesResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly ordering = signal(false);
  protected readonly busyIds = signal<ReadonlySet<string>>(new Set());
  protected readonly completingIds = signal<ReadonlySet<string>>(new Set());
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly name = signal('');
  protected readonly nameError = signal('');
  protected readonly selectedHabitIds = signal<Record<string, string[]>>({});
  protected readonly addingHabitIds = signal<Record<string, boolean>>({});
  protected readonly drafts = signal<Record<string, string>>({});
  protected readonly editingIds = signal<Record<string, boolean>>({});
  protected readonly renameErrors = signal<Record<string, string>>({});
  protected readonly pendingDelete = signal<RoutineItem | null>(null);
  protected readonly availableHabits = computed(() => this.data()?.habits.filter((habit) => habit.available) ?? []);

  constructor() {
    this.load();
    this.connectLifecycle();
  }

  ngOnDestroy(): void {
    this.generation++;
    this.readSubscription?.unsubscribe();
    this.lifecycle.unsubscribe();
    if (this.dayTimer !== null) { clearTimeout(this.dayTimer); this.dayTimer = null; }
  }

  protected load(): void {
    if (this.requestInFlight) { this.refreshQueued = true; return; }
    this.requestInFlight = true;
    this.loading.set(true);
    this.error.set('');
    const generation = this.generation;
    this.readSubscription = this.service.getRoutines().subscribe({
      next: (result) => {
        if (generation !== this.generation) return;
        if (this.data()?.day?.id && this.data()?.day?.id !== result.day?.id) {
          this.completionGeneration++;
          this.completingIds.set(new Set());
        }
        this.data.set(result); this.loading.set(false); this.requestInFlight = false; this.scheduleDayRefresh(result);
        if (this.refreshQueued) { this.refreshQueued = false; this.load(); }
      },
      error: () => {
        if (generation !== this.generation) return;
        this.error.set('Nie udało się pobrać rutyn. Spróbuj ponownie.'); this.loading.set(false); this.requestInFlight = false;
        if (this.refreshQueued) { this.refreshQueued = false; this.load(); }
      },
    });
  }

  protected complete(id: string): void {
    const current = this.data();
    const habit = current?.habits.find(item => item.id === id);
    if (!current?.day || !current.integration.habiticaUserId || !habit || habit.state !== 'open' || this.completingIds().has(id)) return;
    const generation = this.generation;
    const completionGeneration = this.completionGeneration;
    const next = new Set(this.completingIds()); next.add(id); this.completingIds.set(next);
    this.service.completeHabit(id, { habiticaUserId: current.integration.habiticaUserId, dayId: current.day.id, operationId: crypto.randomUUID() }).subscribe({
      next: (result) => {
        if (generation !== this.generation || completionGeneration !== this.completionGeneration) return;
        this.applyHabitState(result.habit); this.data.update(data => data ? { ...data, day: result.day } : data);
        this.notice.set(result.habit.state === 'done' ? 'Nawyk odhaczony.' : 'Wynik jest niepewny. Sprawdź ponownie stan nawyku.');
        this.clearCompleting(id);
      },
      error: (error: unknown) => {
        if (generation !== this.generation || completionGeneration !== this.completionGeneration) return;
        this.clearCompleting(id);
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.error.set('Dzień lub konto Habitica uległo zmianie. Odświeżam rutyny.'); this.invalidateAndLoad();
        } else {
          const latest = this.data()?.habits.find(item => item.id === id);
          if (latest) this.applyHabitState({ ...latest, state: 'uncertain' });
          this.error.set('Nie udało się potwierdzić odhaczenia. Sprawdź ponownie stan nawyku.');
        }
      },
    });
  }

  protected isCompleting(id: string): boolean { return this.completingIds().has(id); }
  protected checkAgain(): void { this.load(); }

  private applyHabitState(updated: RoutinesResponse['habits'][number]): void {
    this.data.update(current => current ? { ...current, habits: current.habits.map(habit => habit.id === updated.id ? { ...habit, ...updated } : habit) } : current);
  }
  private clearCompleting(id: string): void {
    this.completingIds.update(ids => { const next = new Set(ids); next.delete(id); return next; });
  }
  private invalidateAndLoad(): void {
    this.generation++; this.completionGeneration++; this.readSubscription?.unsubscribe(); this.requestInFlight = false; this.refreshQueued = false;
    this.editingIds.set({}); this.drafts.set({}); this.renameErrors.set({}); this.addingHabitIds.set({}); this.ordering.set(false);
    this.data.set(null); this.selectedHabitIds.set({}); this.completingIds.set(new Set()); this.busyIds.set(new Set()); this.saving.set(false); this.pendingDelete.set(null); this.load();
  }
  private connectLifecycle(): void {
    this.lifecycle.add(this.auth.authChanges$.subscribe(() => {
      if (this.sessionRevision !== this.auth.revision) { this.sessionRevision = this.auth.revision; this.invalidateAndLoad(); }
    }));
    this.lifecycle.add(this.userService.integrationChanges$.subscribe(() => this.invalidateAndLoad()));
    if (!this.isBrowser) return;
    const onFocus = () => this.load();
    const onVisibility = () => { if (document.visibilityState === 'visible') this.load(); };
    const onStorage = (event: StorageEvent) => { if (event.key === 'auth_token') this.invalidateAndLoad(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('storage', onStorage);
    this.lifecycle.add(() => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('storage', onStorage); });
  }
  private scheduleDayRefresh(result: RoutinesResponse): void {
    if (!this.isBrowser) return;
    if (this.dayTimer !== null) { clearTimeout(this.dayTimer); this.dayTimer = null; }
    if (!result.day) return;
    const delay = Date.parse(result.day.endsAt) - Date.now();
    if (Number.isFinite(delay) && delay > 0) this.dayTimer = setTimeout(() => {
      this.completionGeneration++;
      this.completingIds.set(new Set());
      this.load();
    }, delay);
  }

  protected setName(value: string): void { this.name.set(value); this.nameError.set(''); }
  protected selectedHabits(routine: RoutineItem): string[] { return this.selectedHabitIds()[routine.id] ?? this.emptySelection; }
  protected setSelectedHabits(routine: RoutineItem, ids: string[]): void {
    this.selectedHabitIds.update((selected) => ({ ...selected, [routine.id]: ids }));
  }
  protected startAddingHabits(routine: RoutineItem): void {
    this.setSelectedHabits(routine, []);
    this.addingHabitIds.update((ids) => ({ ...ids, [routine.id]: true }));
  }
  protected cancelAddingHabits(routine: RoutineItem): void {
    this.setSelectedHabits(routine, []);
    this.addingHabitIds.update((ids) => ({ ...ids, [routine.id]: false }));
  }
  protected setDraft(id: string, value: string): void {
    this.drafts.update((drafts) => ({ ...drafts, [id]: value }));
    this.renameErrors.update((errors) => ({ ...errors, [id]: '' }));
  }
  protected routineName(routine: RoutineItem): string { return this.drafts()[routine.id] ?? routine.name; }
  protected renameError(id: string): string { return this.renameErrors()[id] ?? ''; }

  protected startEdit(routine: RoutineItem): void {
    this.setDraft(routine.id, routine.name);
    this.editingIds.update((ids) => ({ ...ids, [routine.id]: true }));
  }

  protected cancelEdit(routine: RoutineItem): void {
    this.setDraft(routine.id, routine.name);
    this.editingIds.update((ids) => ({ ...ids, [routine.id]: false }));
  }

  protected create(): void {
    const data = this.data();
    const name = this.name().trim();
    if (!data?.integration.habiticaUserId || this.saving() || this.ordering()) return;
    if (!name) { this.nameError.set('Podaj nazwę rutyny.'); return; }
    this.saving.set(true);
    this.error.set('');
    const generation = this.generation;
    this.service.createRoutine({ habiticaUserId: data.integration.habiticaUserId, name, habitIds: [] }).subscribe({
      next: (routine) => {
        if (generation !== this.generation) return;
        this.data.update((current) => current ? { ...current, routines: [...current.routines, routine] } : current);
        this.name.set(''); this.nameError.set(''); this.saving.set(false); this.notice.set('Utworzono rutynę.');
      },
      error: () => { if (generation !== this.generation) return; this.error.set('Nie udało się utworzyć rutyny. Wpisane dane pozostały.'); this.saving.set(false); },
    });
  }

  protected saveName(routine: RoutineItem): void {
    const nextName = this.routineName(routine).trim();
    if (!nextName) {
      this.renameErrors.update((errors) => ({ ...errors, [routine.id]: 'Podaj nazwę rutyny.' }));
      return;
    }
    this.save(routine, nextName, routine.habitIds, () => {
      this.editingIds.update((ids) => ({ ...ids, [routine.id]: false }));
    });
  }

  protected addSelectedHabits(routine: RoutineItem): void {
    const current = this.data();
    const userId = current?.integration.habiticaUserId;
    if (!current || !userId || this.busyIds().has(routine.id)) return;
    const existing = new Set(routine.habitIds);
    const additions = [...new Set(this.selectedHabits(routine))].filter((id) =>
      !existing.has(id) && current.habits.some((habit) => habit.id === id && habit.available),
    );
    if (!additions.length) return;
    this.save(routine, routine.name, [...routine.habitIds, ...additions], () => {
      this.cancelAddingHabits(routine);
    });
  }

  protected removeHabit(routine: RoutineItem, habitId: string): void {
    this.save(routine, routine.name, routine.habitIds.filter((id) => id !== habitId));
  }

  protected reorder(routine: RoutineItem, from: number, to: number): void {
    if (from < 0 || from >= routine.habitIds.length || to < 0 || to >= routine.habitIds.length || from === to) return;
    const ids = [...routine.habitIds];
    moveItemInArray(ids, from, to);
    this.save(routine, routine.name, ids);
  }

  protected reorderRoutines(from: number, to: number): void {
    const current = this.data();
    const userId = current?.integration.habiticaUserId;
    if (!current || !userId || this.ordering() || this.saving() || this.busyIds().size > 0) return;
    if (from < 0 || from >= current.routines.length || to < 0 || to >= current.routines.length || from === to) return;
    const routineIds = current.routines.map(routine => routine.id);
    moveItemInArray(routineIds, from, to);
    this.ordering.set(true); this.error.set('');
    const generation = this.generation;
    this.service.reorderRoutines(userId, routineIds).subscribe({
      next: (result) => {
        if (generation !== this.generation) return;
        const ranks = new Map(result.routineIds.map((id, index) => [id, index]));
        this.data.update(data => data ? { ...data, routines: [...data.routines].sort((a, b) =>
          (ranks.get(a.id) ?? ranks.size) - (ranks.get(b.id) ?? ranks.size)) } : data);
        this.ordering.set(false); this.notice.set('Zapisano kolejność rutyn.');
      },
      error: () => {
        if (generation !== this.generation) return;
        this.ordering.set(false); this.error.set('Nie udało się zapisać kolejności. Odśwież rutyny i spróbuj ponownie.');
      },
    });
  }

  protected askDelete(routine: RoutineItem): void { this.pendingDelete.set(routine); }
  protected cancelDelete(): void { this.pendingDelete.set(null); }
  protected confirmDelete(): void {
    const routine = this.pendingDelete();
    const userId = this.data()?.integration.habiticaUserId;
    if (!routine || !userId || this.isBusy(routine.id)) return;
    this.setBusy(routine.id, true);
    this.error.set('');
    const generation = this.generation;
    this.service.deleteRoutine(routine.id, userId).subscribe({
      next: () => {
        if (generation !== this.generation) return;
        this.data.update((current) => current ? { ...current, routines: current.routines.filter((item) => item.id !== routine.id) } : current);
        this.pendingDelete.set(null); this.setBusy(routine.id, false); this.notice.set('Usunięto rutynę.');
      },
      error: () => { if (generation !== this.generation) return; this.error.set('Nie udało się usunąć rutyny. Rutyna pozostała na liście.'); this.setBusy(routine.id, false); },
    });
  }

  protected habitText(id: string): string { return this.data()?.habits.find((habit) => habit.id === id)?.text ?? 'Niedostępny nawyk'; }
  protected habitAvailable(id: string): boolean { return this.data()?.habits.some((habit) => habit.id === id && habit.available) ?? false; }
  protected progress(routine: RoutineItem): string {
    const available = routine.habitIds.map((id) => this.data()?.habits.find((habit) => habit.id === id)).filter((habit) => habit?.available);
    const done = available.filter((habit) => habit?.state === 'done').length;
    return `${done} z ${available.length}`;
  }
  protected zeroAvailable(routine: RoutineItem): boolean { return !routine.habitIds.some((id) => this.habitAvailable(id)); }
  protected matchingHabits(routine: RoutineItem) { return this.availableHabits().filter((habit) => !routine.habitIds.includes(habit.id)); }
  protected isBusy(id: string): boolean { return this.ordering() || this.busyIds().has(id); }
  protected hasIntegration(): boolean { return this.data()?.integration.configured ?? false; }

  private save(routine: RoutineItem, name: string, habitIds: string[], onSaved?: () => void): void {
    const userId = this.data()?.integration.habiticaUserId;
    if (!userId || this.isBusy(routine.id)) return;
    this.setBusy(routine.id, true); this.error.set('');
    const generation = this.generation;
    this.service.updateRoutine(routine.id, { habiticaUserId: userId, name, habitIds }).subscribe({
      next: (saved) => {
        if (generation !== this.generation) return;
        this.data.update((current) => current ? { ...current, routines: current.routines.map((item) => item.id === saved.id ? saved : item) } : current);
        this.setDraft(saved.id, saved.name); this.setBusy(routine.id, false); onSaved?.(); this.notice.set('Zapisano zmiany rutyny.');
      },
      error: (err: unknown) => {
        if (generation !== this.generation) return;
        const message = err instanceof HttpErrorResponse && err.status === 409
          ? 'Konto Habitica uległo zmianie. Odśwież rutyny i spróbuj ponownie.'
          : 'Nie udało się zapisać zmian. Rutyna pozostała bez zmian.';
        this.error.set(message); this.setBusy(routine.id, false);
      },
    });
  }

  private setBusy(id: string, busy: boolean): void {
    this.busyIds.update((ids) => {
      const next = new Set(ids);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }
}
