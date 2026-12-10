import { TestBed } from '@angular/core/testing';
import { DemoRoutinesStore } from './demo-routines.store';

describe('DemoRoutinesStore', () => {
  it('reorders only complete unique routine lists while preserving their contents', () => {
    TestBed.configureTestingModule({ providers: [DemoRoutinesStore] });
    const store = TestBed.inject(DemoRoutinesStore);
    const original = store.clone(store.state.routines);
    for (const ids of [[], ['routine-morning', 'routine-morning'], ['routine-morning', 'unknown']]) {
      expect(store.reorder(ids)).toBeFalse(); expect(store.state.routines).toEqual(original);
    }
    expect(store.reorder(['routine-evening', 'routine-morning'])).toBeTrue();
    expect(store.read().routines).toEqual([...original].reverse());
  });
  it('keeps cloned routine state in memory and returns to its seed in a fresh injector', () => {
    TestBed.configureTestingModule({ providers: [DemoRoutinesStore] });
    const store = TestBed.inject(DemoRoutinesStore);
    const seed = store.clone(store.state);
    const created = store.create('  Nowa  ', ['habit-read']);
    expect(created.name).toBe('Nowa');
    expect(store.update(created.id, 'Zmiana', ['habit-read'])?.name).toBe('Zmiana');
    expect(store.update('missing', 'Brak', [])).toBeNull();
    expect(store.habit('habit-read')?.available).toBeTrue();
    expect(store.habit('unknown')).toBeUndefined();
    const copy = store.clone(store.state); copy.routines.length = 0;
    expect(store.state.routines.length).toBe(seed.routines.length + 1);
    expect(store.delete(created.id)).toBeTrue(); expect(store.delete(created.id)).toBeFalse();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [DemoRoutinesStore] });
    expect(TestBed.inject(DemoRoutinesStore).state.routines).toEqual(seed.routines);
  });
  it('shares a completion across assigned routines and rolls the simulated day over without changing assignments', () => {
    TestBed.configureTestingModule({ providers: [DemoRoutinesStore] });
    const store = TestBed.inject(DemoRoutinesStore);
    const dayId = store.state.day!.id;
    expect(store.complete('habit-stretch', dayId, 'a8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a').state).toBe('done');
    expect(store.complete('habit-stretch', dayId, 'a8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a').state).toBe('done');
    expect(store.state.routines.filter(routine => routine.habitIds.includes('habit-stretch')).length).toBe(2);
    expect(store.complete('habit-stretch', dayId, 'b8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a').state).toBe('done');
    const assignments = store.state.routines.map(routine => [...routine.habitIds]);
    store.state.day!.endsAt = new Date(Date.now() - 1).toISOString();
    const refreshed = store.read();
    expect(refreshed.day!.id).not.toBe(dayId);
    expect(refreshed.habits.find(habit => habit.id === 'habit-stretch')?.state).toBe('open');
    expect(refreshed.routines.map(routine => routine.habitIds)).toEqual(assignments);
  });
  it('can expose an uncertain demo result without treating it as complete', () => {
    TestBed.configureTestingModule({ providers: [DemoRoutinesStore] });
    const store = TestBed.inject(DemoRoutinesStore);
    store.setNextCompletionUncertain(true);
    const habit = store.complete('habit-stretch', store.state.day!.id, 'd8a8c11b-5f5a-4a9f-a3dc-a8cdcbec0c4a');
    expect(habit.state).toBe('uncertain');
    expect(store.read().habits.find(item => item.id === 'habit-stretch')?.state).toBe('uncertain');
  });
});
