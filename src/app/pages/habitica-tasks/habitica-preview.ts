import { Component } from '@angular/core';
import { of } from 'rxjs';
import { HabiticaTasksComponent } from './habitica-tasks.component';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { HabiticaTask, HabiticaTaskQueryType } from '../../models/habitica.model';
const daily = (id: string, text: string, extra: Partial<HabiticaTask> = {}): HabiticaTask => ({ id, type: 'daily', text, notes: '', tags: [], tagNames: ['Rutyna'], priority: 1.5, completed: false, isDue: true, value: 0, ...extra });
let tasks = [daily('read', 'Przeczytać 20 stron książki'), daily('walk', 'Spacer po pracy', { completed: true, priority: 1 }), daily('weekend', 'Trening weekendowy', { isDue: false }), daily('unknown', 'Nowa rutyna bez potwierdzonego harmonogramu', { isDue: undefined }), daily('team', 'Wspólny przegląd tygodnia', { unsupportedGroupTask: true })];
const service = {
  getTasks: (_p: unknown, _s: unknown, type: HabiticaTaskQueryType) => of(type === 'dailys' ? tasks : [daily('todo', 'Przygotować plan podróży', { type: 'todo', createdAt: '2026-10-14', date: '2026-10-20', priority: 2 })]),
  refreshTasks: () => {},
  completeTask: (id: string) => { tasks = tasks.map(t => t.id === id ? { ...t, completed: true } : t); return of({ id, completed: true }); },
  reopenTask: (id: string) => { tasks = tasks.map(t => t.id === id ? { ...t, completed: false } : t); return of({ id, completed: false }); },
  updateTaskDifficulty: (id: string, priority: number) => of({ id, priority }),
};
@Component({ standalone: true, imports: [HabiticaTasksComponent], providers: [{ provide: HabticiaTasksService, useValue: service }], template: '<app-habitica-tasks />' })
export class HabiticaPreviewComponent {}
