import { Injectable } from '@angular/core';
import { RoutineHabit, RoutineItem, RoutinesResponse } from '../services/routines.service';

@Injectable()
export class DemoRoutinesStore {
  readonly state: RoutinesResponse = {
    integration: { configured: true, state: 'configured', habiticaUserId: 'demo-user' },
    day: this.makeDay(Date.now()),
    routines: [
      { id: 'routine-morning', name: 'Poranek', habitIds: ['habit-water', 'habit-stretch'] },
      { id: 'routine-evening', name: 'Wieczór', habitIds: ['habit-water', 'habit-stretch', 'habit-missing'] },
    ],
    habits: [
      { id: 'habit-water', text: 'Wypić szklankę wody', available: true, state: 'done' },
      { id: 'habit-stretch', text: 'Rozciąganie', available: true, state: 'open' },
      { id: 'habit-read', text: 'Przeczytać kilka stron', available: true, state: 'open' },
      { id: 'habit-missing', text: 'Stary nawyk', available: false, state: 'open' },
    ],
  };
  private nextId = 1;
  private readonly operationIds = new Set<string>();
  private uncertainNext = false;

  clone<T>(value: T): T { return structuredClone(value); }
  create(name: string, habitIds: string[]): RoutineItem {
    const routine = { id: `demo-routine-${this.nextId++}`, name: name.trim(), habitIds: [...habitIds] };
    this.state.routines.push(routine);
    return this.clone(routine);
  }
  update(id: string, name: string, habitIds: string[]): RoutineItem | null {
    const routine = this.state.routines.find((item) => item.id === id);
    if (!routine) return null;
    routine.name = name.trim(); routine.habitIds = [...habitIds];
    return this.clone(routine);
  }
  delete(id: string): boolean {
    const index = this.state.routines.findIndex((item) => item.id === id);
    if (index < 0) return false;
    this.state.routines.splice(index, 1); return true;
  }
  habit(id: string): RoutineHabit | undefined { return this.state.habits.find((item) => item.id === id); }
  reorder(ids: string[]): boolean {
    const routines = this.state.routines;
    if (ids.length !== routines.length || new Set(ids).size !== ids.length || ids.some(id => !routines.some(routine => routine.id === id))) return false;
    this.state.routines = ids.map(id => routines.find(routine => routine.id === id)!);
    return true;
  }
  read(): RoutinesResponse {
    this.rollover();
    return this.clone(this.state);
  }
  complete(habitId: string, dayId: string, operationId: string): RoutineHabit {
    this.rollover();
    const day = this.state.day;
    const habit = this.habit(habitId);
    if (!day || day.id !== dayId || !habit?.available || !this.state.routines.some((routine) => routine.habitIds.includes(habitId)))
      throw new Error('ROUTINE_HABIT_INELIGIBLE');
    if (this.operationIds.has(operationId)) return this.clone(habit);
    this.operationIds.add(operationId);
    if (habit.state === 'open') habit.state = this.uncertainNext ? 'uncertain' : 'done';
    this.uncertainNext = false;
    return this.clone(habit);
  }
  setNextCompletionUncertain(value: boolean): void { this.uncertainNext = value; }
  private rollover(): void {
    if (!this.state.day || Date.now() < Date.parse(this.state.day.endsAt)) return;
    this.state.day = this.makeDay(Date.parse(this.state.day.id) + 86_400_000);
    for (const habit of this.state.habits) if (habit.available) habit.state = 'open';
    this.operationIds.clear();
  }
  private makeDay(timestamp: number): NonNullable<RoutinesResponse['day']> {
    const start = new Date(timestamp); start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 86_400_000);
    return { id: start.toISOString(), startsAt: start.toISOString(), endsAt: end.toISOString(), timezoneOffset: 0, dayStart: 0 };
  }
}
