import { Injectable } from '@angular/core';
import {
  defaultPreferences,
  HabiticaPreferences,
  PreferencesPatch,
} from '../models/productivity.model';
import { HabiticaTask, HabiticaTodoInput } from '../models/habitica.model';
import { ProgressEntry } from '../models/task-progress.model';
import { warsawDate } from '../utils/habitica-date';
import { calendarDay, focusWeekStart } from '../utils/focus-statistics';
import type { HabiticaHistoryItemDto, HistorySummary } from '../interfaces/habitica-history.interface';

const seedTasks = (): HabiticaTask[] => {
  const today = warsawDate()!;
  return [
    {
      id: '5d5f00aa-63dd-4a1a-8dbe-000000000001',
      type: 'todo',
      text: 'Przygotować prezentację projektu',
      notes: 'Dopracować historię produktu i sprawdzić demo.',
      tags: ['demo-tag-project'],
      tagNames: ['Projekt'],
      tagLabels: [{ id: 'demo-tag-project', name: 'Projekt' }],
      value: 0,
      priority: 1,
      completed: false,
      date: today,
      createdAt: `${today}T08:00:00.000Z`,
    },
    {
      id: '5d5f00aa-63dd-4a1a-8dbe-000000000002',
      type: 'todo',
      text: 'Przejrzeć notatki ze spotkania',
      notes: 'Zebrać kolejne kroki.',
      tags: ['demo-tag-personal'],
      tagNames: ['Osobiste'],
      tagLabels: [{ id: 'demo-tag-personal', name: 'Osobiste' }],
      value: 0,
      priority: 1.5,
      completed: true,
      date: today,
      createdAt: `${today}T09:00:00.000Z`,
    },
    {
      id: '5d5f00aa-63dd-4a1a-8dbe-000000000003',
      type: 'daily',
      text: 'Zaplanować dzień',
      notes: 'Wybierz trzy najważniejsze zadania.',
      tags: ['demo-tag-project'],
      tagNames: ['Projekt'],
      tagLabels: [{ id: 'demo-tag-project', name: 'Projekt' }],
      value: 0,
      priority: 1,
      completed: false,
      isDue: true,
    },
    {
      id: '5d5f00aa-63dd-4a1a-8dbe-000000000004',
      type: 'daily',
      text: 'Zrobić krótką przerwę',
      notes: 'Odpoczynek też jest częścią planu.',
      tags: ['demo-tag-personal'],
      tagNames: ['Osobiste'],
      tagLabels: [{ id: 'demo-tag-personal', name: 'Osobiste' }],
      value: 0,
      priority: 0.1,
      completed: true,
      isDue: true,
    },
  ];
};

@Injectable()
export class DemoHabiticaStore {
  tasks = seedTasks();
  readonly history: HabiticaHistoryItemDto[] = [];
  preferences: HabiticaPreferences = defaultPreferences();
  priorities: { source: 'own' | 'habitica'; id: string }[] = [];
  progress = new Map<string, ProgressEntry[]>();
  private sequence = 5;

  constructor() {
    const today = warsawDate()!;
    const samples: [number, string, 'daily' | 'todo' | 'habit', 'up' | 'down', string][] = [
      [0, 'Zaplanować dzień', 'daily', 'up', this.tasks[2].id],
      [-1, 'Przejrzeć notatki ze spotkania', 'todo', 'up', this.tasks[1].id],
      [-2, 'Zaplanować dzień', 'daily', 'down', this.tasks[2].id],
      [-3, 'Utrzymać porządek na biurku', 'habit', 'up', 'demo-habit-1'],
      [-5, 'Zrobić krótką przerwę', 'daily', 'up', this.tasks[3].id],
      [-8, 'Przygotować prezentację projektu', 'todo', 'up', this.tasks[0].id],
    ];
    for (const [offset, text, type, direction, habiticaId] of samples) {
      const date = calendarDay(today, offset);
      const createdAt = new Date(Math.min(Date.parse(`${date}T11:00:00Z`), Date.now())).toISOString();
      this.history.push({
        _id: this.id(), habiticaId, text, type, direction,
        value: direction === 'up' ? 1 : -1,
        createdAt, __v: 0,
      });
    }
  }

  clone<T>(value: T): T {
    return structuredClone(value);
  }
  id(): string {
    return `5d5f00aa-63dd-4a1a-8dbe-${String(this.sequence++).padStart(12, '0')}`;
  }
  getTask(id: string) {
    return this.tasks.find((task) => task.id === id);
  }
  recordTaskChange(task: HabiticaTask, direction: 'up' | 'down') {
    if (task.type === 'reward') return null;
    const item: HabiticaHistoryItemDto = {
      _id: this.id(), habiticaId: task.id, text: task.text, type: task.type,
      direction, value: direction === 'up' ? 1 : -1, createdAt: new Date().toISOString(), __v: 0,
    };
    this.history.unshift(item);
    return item;
  }
  historyPage(types: string, limit: number, start: string, end: string, cursor: string | null) {
    const allowed = types ? types.split(',').filter(Boolean) : [];
    const ordered = this.history.filter((item) => {
      if (allowed.length && !allowed.includes(item.type)) return false;
      const date = warsawDate(item.createdAt) ?? '';
      if (start && date < start) return false;
      if (end && date >= end) return false;
      return true;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b._id.localeCompare(a._id));
    const offset = cursor ? Math.max(0, ordered.findIndex((item) => item._id === cursor) + 1) : 0;
    const page = ordered.slice(offset, offset + Math.max(1, Math.min(200, limit || 50)));
    return {
      count: ordered.length, data: this.clone(page),
      nextCursor: offset + page.length < ordered.length ? page.at(-1)!._id : null,
      coverage: this.historyCoverage(),
    };
  }
  historySummary(start: string, end: string): HistorySummary {
    const from = start || focusWeekStart();
    const until = end || calendarDay(from, 7);
    const dates: string[] = [];
    for (let day = from; day < until && dates.length < 400; day = calendarDay(day, 1)) dates.push(day);
    const days = dates.map((date) => {
      const entries = this.history.filter((item) => warsawDate(item.createdAt) === date);
      const dailyState = new Map<string, HabiticaHistoryItemDto>();
      for (const item of [...entries].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a._id.localeCompare(b._id)))
        if (item.type === 'daily') dailyState.set(item.habiticaId, item);
      const completedDailies = [...dailyState.values()].filter((item) => item.direction === 'up')
        .map((item) => ({ id: item.habiticaId, text: item.text }));
      const byType: Record<string, number> = {};
      for (const item of entries) byType[item.type] = (byType[item.type] ?? 0) + 1;
      return {
        date,
        up: entries.filter((item) => item.direction === 'up').length,
        down: entries.filter((item) => item.direction === 'down').length,
        byType, completedDailies,
      };
    });
    return {
      period: { start: from, end: until, timezone: 'Europe/Warsaw' },
      coverage: this.historyCoverage(),
      activeDays: days.filter((day) => day.up + day.down > 0).length,
      days,
    };
  }
  private historyCoverage() {
    const first = [...this.history].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    return {
      firstRecordedAt: first?.createdAt ?? null,
      complete: false as const,
      source: 'app' as const,
      note: 'Przykładowa historia obejmuje wyłącznie akcje zapisane w tym demo.',
    };
  }
  createTodo(input: HabiticaTodoInput) {
    const task: HabiticaTask = {
      ...this.clone(input),
      id: this.id(),
      type: 'todo',
      text: input.text.trim(),
      notes: input.notes ?? '',
      tags: input.tags ?? [],
      tagNames: (input.tags ?? []).map((id) =>
        id === 'demo-tag-personal' ? 'Osobiste' : 'Projekt',
      ),
      tagLabels: (input.tags ?? []).map((id) => ({
        id,
        name: id === 'demo-tag-personal' ? 'Osobiste' : 'Projekt',
      })),
      value: 0,
      priority: input.priority ?? 1,
      completed: false,
      date: input.date ?? null,
    };
    this.tasks.unshift(task);
    return task;
  }
  updatePreferences(patch: PreferencesPatch) {
    this.preferences = {
      ...this.preferences,
      ...patch,
      todos: { ...this.preferences.todos, ...patch.todos },
      dailys: { ...this.preferences.dailys, ...patch.dailys },
      pomodoro: { ...this.preferences.pomodoro, ...patch.pomodoro },
      pinnedTaskIds: patch.pinnedTaskIds
        ? [...patch.pinnedTaskIds]
        : [...this.preferences.pinnedTaskIds],
    };
    return this.clone(this.preferences);
  }
  togglePriority(source: 'own' | 'habitica', id: string, pinned: boolean) {
    const exists = this.priorities.some((item) => item.source === source && item.id === id);
    if (pinned && !exists) {
      if (this.priorities.length < 3) this.priorities.push({ source, id });
    } else if (!pinned)
      this.priorities = this.priorities.filter((item) => item.source !== source || item.id !== id);
    return { priorities: this.clone(this.priorities), habiticaConfigured: true };
  }
}
