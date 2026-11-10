import { Component, computed, Injectable, signal } from '@angular/core';
import { of, Subject } from 'rxjs';
import { HabiticaTasksComponent } from './habitica-tasks.component';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import {
  HabiticaTask,
  HabiticaTaskQueryType,
  HabiticaTodoInput,
} from '../../models/habitica.model';
import { FocusPanelComponent } from '../../components/focus-panel/focus-panel.component';
import { DayPlanService, type DayPriority } from '../../services/day-plan.service';
import { ProductivityService } from '../../services/productivity.service';
import {
  defaultPreferences,
  FocusSession,
  PreferencesPatch,
} from '../../models/productivity.model';
import { warsawDate } from '../../utils/habitica-date';

const daily = (id: string, text: string, extra: Partial<HabiticaTask> = {}): HabiticaTask => ({
  id,
  type: 'daily',
  text,
  notes: '',
  tags: ['routine'],
  tagNames: ['Rutyna'],
  tagLabels: [{ id: 'routine', name: 'Rutyna' }],
  priority: 1.5,
  completed: false,
  isDue: true,
  value: 0,
  ...extra,
});
const dailies = [
  daily('read', 'Przeczytać 20 stron książki'),
  daily('walk', 'Spacer po pracy', { completed: true, priority: 1 }),
  daily('weekend', 'Trening weekendowy', { isDue: false }),
  daily('unknown', 'Rutyna z nieznanym harmonogramem', { isDue: undefined }),
  daily('team', 'Wspólny przegląd tygodnia', { unsupportedGroupTask: true }),
];
const todos = [
  daily('todo', 'Przygotować plan podróży', {
    type: 'todo',
    createdAt: '2026-10-14',
    date: warsawDate(),
    priority: 2,
  }),
  daily('overdue', 'Zarezerwować nocleg', { type: 'todo', date: '2026-10-01', priority: 1 }),
  daily('undated', 'Spisać pomysły na weekend', { type: 'todo', priority: 0.1 }),
];
const changes$ = new Subject<
  { id: string; completed: boolean } | { id: string; priority: number }
>();
const previewTags = [
  { id: 'routine', name: 'Rutyna' },
  { id: 'travel', name: 'Podróże' },
  { id: 'home', name: 'Dom' },
];
const service = {
  changes$,
  getTasks: (_p: unknown, _s: unknown, type: HabiticaTaskQueryType) =>
    of(type === 'dailys' ? dailies : todos),
  refreshTasks: () => {},
  getTodoOptions: () => of({ tags: previewTags, canSetAttribute: true, canSetAlias: true }),
  createTodo: ({ text, notes, priority, date, tags = [] }: HabiticaTodoInput) => {
    const id = crypto.randomUUID();
    const tagLabels = previewTags.filter((tag) => tags.includes(tag.id));
    todos.unshift(
      daily(id, text, {
        type: 'todo',
        notes,
        priority,
        date,
        tags,
        tagLabels,
        tagNames: tagLabels.map((tag) => tag.name),
      }),
    );
    return of({ id });
  },
  completeTask: (id: string) => setCompletion(id, true),
  reopenTask: (id: string) => setCompletion(id, false),
  updateTaskDifficulty: (id: string, priority: number) => {
    const task = todos.find((task) => task.id === id);
    if (task) task.priority = priority;
    changes$.next({ id, priority });
    return of({ id, priority });
  },
};
function setCompletion(id: string, completed: boolean) {
  const task = [...todos, ...dailies].find((task) => task.id === id);
  if (task) task.completed = completed;
  changes$.next({ id, completed });
  return of({ id, completed });
}

@Injectable()
class PreviewProductivity {
  preferences = signal(defaultPreferences());
  preferencesLoading = signal(false);
  preferencesSaving = signal(0);
  preferencesError = signal('');
  focusLoading = signal(false);
  focusPending = signal(false);
  focusConfirmed = signal(true);
  focusError = signal('');
  remainingSeconds = signal(1500);
  accountChanged$ = new Subject<void>();
  session = signal<FocusSession | null>(null);
  hasActiveSession = computed(() => ['running', 'paused'].includes(this.session()?.state ?? ''));
  patchPreferences(patch: PreferencesPatch) {
    this.preferences.update((value) => ({
      ...value,
      ...patch,
      todos: { ...value.todos, ...patch.todos },
      dailys: { ...value.dailys, ...patch.dailys },
      pomodoro: { ...value.pomodoro, ...patch.pomodoro },
    }));
  }
  retryPreferences() {}
  loadFocus() {}
  start(task: { id: string; type: 'todo' | 'daily' }, phase: 'work' | 'break' = 'work') {
    const source = [...todos, ...dailies].find((item) => item.id === task.id)!;
    const seconds =
      (phase === 'work'
        ? this.preferences().pomodoro.workMinutes
        : this.preferences().pomodoro.breakMinutes) * 60;
    this.remainingSeconds.set(seconds);
    this.session.set({
      id: crypto.randomUUID(),
      taskId: task.id,
      taskType: task.type,
      taskName: source.text,
      phase,
      state: 'running',
      plannedSeconds: seconds,
      elapsedMs: 0,
      runningSince: new Date().toISOString(),
      startedAt: new Date().toISOString(),
      endedAt: null,
      version: 0,
    });
  }
  action(action: 'pause' | 'resume' | 'finish' | 'cancel') {
    this.session.update(
      (value) =>
        value && {
          ...value,
          state:
            action === 'pause'
              ? 'paused'
              : action === 'resume'
                ? 'running'
                : action === 'finish'
                  ? 'finished'
                  : 'cancelled',
          runningSince: action === 'resume' ? new Date().toISOString() : null,
          version: value.version + 1,
        },
    );
  }
}
@Injectable()
class PreviewDayPlan {
  readonly priorities = signal<DayPriority[]>([{ source: 'habitica', id: 'todo' }]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly habiticaConfigured = signal(true);
  load() {}
  isPinned(source: DayPriority['source'], id: string) {
    return this.priorities().some((pin) => pin.source === source && pin.id === id);
  }
  disabled(source: DayPriority['source'], id: string) {
    return this.priorities().length >= 3 && !this.isPinned(source, id);
  }
  toggle(source: DayPriority['source'], id: string) {
    if (this.disabled(source, id)) return;
    this.priorities.update((pins) =>
      this.isPinned(source, id)
        ? pins.filter((pin) => pin.source !== source || pin.id !== id)
        : [...pins, { source, id }],
    );
  }
}

@Component({
  standalone: true,
  imports: [HabiticaTasksComponent, FocusPanelComponent],
  providers: [
    { provide: HabticiaTasksService, useValue: service },
    PreviewProductivity,
    { provide: ProductivityService, useExisting: PreviewProductivity },
    { provide: DayPlanService, useClass: PreviewDayPlan },
  ],
  template:
    '<p style="margin: 1rem">Podgląd interfejsu — przykładowe dane, bez zapisu na konto.</p><app-focus-panel /><app-habitica-tasks [preview]="true" />',
})
export class HabiticaPreviewComponent {}
