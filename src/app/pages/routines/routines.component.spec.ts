import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { RoutinesService, RoutinesResponse } from '../../services/routines.service';
import { RoutinesComponent } from './routines.component';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { By } from '@angular/platform-browser';
import { MultiSelect } from 'primeng/multiselect';
import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';

describe('RoutinesComponent', () => {
  let fixture: ComponentFixture<RoutinesComponent>;
  let component: RoutinesComponent;
  let service: jasmine.SpyObj<RoutinesService>;
  let authStub: { revision: number; authChanges$: BehaviorSubject<any> };
  let integrationChanges$: Subject<void>;
  const response: RoutinesResponse = {
    integration: { configured: true, state: 'configured', habiticaUserId: 'user' }, day: null,
    routines: [{ id: 'r1', name: 'Poranek', habitIds: ['h1', 'missing'] }, { id: 'r2', name: 'Wieczór', habitIds: [] }],
    habits: [
      { id: 'h1', text: 'Woda', available: true, state: 'done' },
      { id: 'h2', text: 'Ruch', available: true, state: 'open' },
      { id: 'missing', text: 'Stary', available: false, state: 'open' },
    ],
  };
  const setResponse = (data = response) => (component as any).data.set(data);
  beforeEach(() => {
    service = jasmine.createSpyObj<RoutinesService>('RoutinesService', ['getRoutines', 'createRoutine', 'updateRoutine', 'deleteRoutine', 'completeHabit', 'reorderRoutines']);
    service.getRoutines.and.returnValue(of(response));
    service.createRoutine.and.returnValue(of({ id: 'r3', name: 'Nowa', habitIds: [] }));
    service.updateRoutine.and.callFake((_id, input) => of({ id: _id, name: input.name, habitIds: input.habitIds }));
    service.deleteRoutine.and.returnValue(of({ deleted: true }));
    service.reorderRoutines.and.callFake((_account, routineIds) => of({ routineIds }));
    authStub = { revision: 0, authChanges$: new BehaviorSubject(null) };
    integrationChanges$ = new Subject<void>();
    TestBed.configureTestingModule({ imports: [RoutinesComponent], providers: [
      { provide: RoutinesService, useValue: service },
      { provide: AuthService, useValue: authStub },
      { provide: UserService, useValue: { integrationChanges$ } },
    ] });
    fixture = TestBed.createComponent(RoutinesComponent); component = fixture.componentInstance; fixture.detectChanges();
  });
  it('loads the view and presents ordered routines, progress, inaccessible habits, and picker options', () => {
    expect((component as any).loading()).toBeFalse();
    expect((component as any).progress(response.routines[0])).toBe('1 z 1');
    expect((component as any).progress(response.routines[1])).toBe('0 z 0');
    expect((component as any).habitText('missing')).toBe('Stary');
    expect((component as any).habitText('unknown')).toBe('Niedostępny nawyk');
    expect((component as any).habitAvailable('h1')).toBeTrue();
    expect((component as any).habitAvailable('missing')).toBeFalse();
    expect((component as any).zeroAvailable(response.routines[0])).toBeFalse();
    expect((component as any).zeroAvailable(response.routines[1])).toBeTrue();
    expect((component as any).hasIntegration()).toBeTrue();
    expect((component as any).matchingHabits(response.routines[0]).map((habit: any) => habit.id)).toEqual(['h2']);
    expect((component as any).matchingHabits(response.routines[1]).map((habit: any) => habit.id)).toEqual(['h1', 'h2']);
    expect((component as any).routineName(response.routines[0])).toBe('Poranek');
    (component as any).setDraft('r1', 'Wczesny poranek');
    expect((component as any).routineName(response.routines[0])).toBe('Wczesny poranek');
  });
  it('shows separators only between habits, without a line under a single or last habit', () => {
    const cases = [
      { habitIds: [], borders: [] },
      { habitIds: ['h1'], borders: ['0px'] },
      { habitIds: ['h1', 'h2'], borders: ['1px', '0px'] },
      { habitIds: ['h1', 'h2', 'missing'], borders: ['1px', '1px', '0px'] },
    ];
    for (const { habitIds, borders } of cases) {
      setResponse({ ...response, routines: [{ ...response.routines[0], habitIds }] });
      fixture.detectChanges();
      const list = fixture.nativeElement.querySelector('.habit-list') as HTMLElement;
      list.style.setProperty('--border-soft', '#ddd');
      const widths = Array.from(list.querySelectorAll('li'), item => getComputedStyle(item).borderBottomWidth);
      expect(widths).withContext(`${habitIds.length} habits`).toEqual(borders);
    }
  });
  it('creates only non-empty routine names and keeps the entered name after an API error', () => {
    (component as any).create(); expect((component as any).nameError()).toBe('Podaj nazwę rutyny.');
    (component as any).setName(' Nowa '); (component as any).create();
    expect(service.createRoutine).toHaveBeenCalledWith({ habiticaUserId: 'user', name: 'Nowa', habitIds: [] });
    expect((component as any).data().routines.at(-1).id).toBe('r3'); expect((component as any).name()).toBe('');
    service.createRoutine.and.returnValue(throwError(() => new Error('api')));
    (component as any).setName('Zachowana'); (component as any).create();
    expect((component as any).name()).toBe('Zachowana'); expect((component as any).error()).toContain('Wpisane dane pozostały');
  });
  it('does not submit while unavailable or already saving, and validates routine renames', () => {
    setResponse({ ...response, integration: { configured: false, state: 'missing' } });
    (component as any).create(); expect(service.createRoutine).not.toHaveBeenCalled();
    expect((component as any).hasIntegration()).toBeFalse();
    setResponse(); (component as any).saving.set(true); (component as any).create(); expect(service.createRoutine).not.toHaveBeenCalled();
    (component as any).saving.set(false); (component as any).setDraft('r1', '   '); (component as any).saveName(response.routines[0]);
    expect((component as any).renameError('r1')).toBe('Podaj nazwę rutyny.');
  });
  it('binds a searchable multiselect to each routine and preserves independent selections on deselection', async () => {
    (component as any).startAddingHabits(response.routines[0]);
    (component as any).startAddingHabits(response.routines[1]);
    fixture.detectChanges();
    await fixture.whenStable();
    const pickers = fixture.debugElement.queryAll(By.directive(MultiSelect));
    expect(pickers.length).toBe(2);
    expect(pickers[0].componentInstance.options.map((habit: any) => habit.id)).toEqual(['h2']);
    expect(pickers[1].componentInstance.options.map((habit: any) => habit.id)).toEqual(['h1', 'h2']);
    expect(pickers[0].componentInstance.filter).toBeTrue();
    expect(pickers[0].componentInstance.ariaLabelledBy).toBe('search-r1-label');
    expect(pickers[0].componentInstance.ariaFilterLabel).toBe('Szukaj nawyków do Poranek');

    const firstPicker = pickers[0].componentInstance as MultiSelect;
    const secondPicker = pickers[1].componentInstance as MultiSelect;
    firstPicker.updateModel(['h2'], new Event('change'));
    secondPicker.updateModel(['h1', 'h2'], new Event('change'));
    fixture.detectChanges();
    expect((component as any).selectedHabits(response.routines[0])).toEqual(['h2']);
    expect((component as any).selectedHabits(response.routines[1])).toEqual(['h1', 'h2']);
    expect(pickers[0].componentInstance.value).toEqual(['h2']);
    expect(pickers[1].componentInstance.value).toEqual(['h1', 'h2']);

    const filterInput = document.createElement('input');
    filterInput.value = 'Ruch';
    firstPicker.onFilterInputChange({ target: filterInput } as unknown as Event);
    fixture.detectChanges();
    expect((component as any).selectedHabits(response.routines[0])).toEqual(['h2']);
    firstPicker.updateModel([], new Event('change'));
    fixture.detectChanges();
    expect(pickers[0].componentInstance.value).toEqual([]);
    expect(pickers[1].componentInstance.value).toEqual(['h1', 'h2']);
    expect(fixture.nativeElement.querySelectorAll('p-multiselect').length).toBe(2);
  });
  it('adds selected available habits in one request, preserving assignments and clearing only that selection on success', () => {
    const firstRoutine = response.routines[0];
    const secondRoutine = { ...response.routines[1], habitIds: ['missing'] };
    const data = {
      ...response,
      routines: [firstRoutine, secondRoutine],
      habits: [...response.habits, { id: 'h3', text: 'Czytanie', available: true, state: 'open' as const }],
    };
    setResponse(data);
    (component as any).addSelectedHabits(secondRoutine);
    expect(service.updateRoutine).not.toHaveBeenCalled();
    (component as any).setSelectedHabits(firstRoutine, ['h2']);
    (component as any).setSelectedHabits(secondRoutine, ['h1']);
    (component as any).setSelectedHabits(secondRoutine, ['h1', 'h2', 'h3', 'h3', 'unknown']);
    (component as any).addSelectedHabits(secondRoutine);
    expect(service.updateRoutine).toHaveBeenCalledTimes(1);
    expect(service.updateRoutine).toHaveBeenCalledWith('r2', {
      habiticaUserId: 'user', name: 'Wieczór', habitIds: ['missing', 'h1', 'h2', 'h3'],
    });
    expect((component as any).data().routines[1].habitIds).toEqual(['missing', 'h1', 'h2', 'h3']);
    expect((component as any).selectedHabits(secondRoutine)).toEqual([]);
    expect((component as any).selectedHabits(firstRoutine)).toEqual(['h2']);
    (component as any).removeHabit((component as any).data().routines[1], 'missing');
    expect((component as any).data().routines[1].habitIds).toEqual(['h1', 'h2', 'h3']);
    service.updateRoutine.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    (component as any).saveName((component as any).data().routines[1]);
    expect((component as any).data().routines[1].name).toBe('Wieczór');
    expect((component as any).error()).toContain('Konto Habitica uległo zmianie');
    service.updateRoutine.and.returnValue(throwError(() => new Error('api')));
    (component as any).removeHabit((component as any).data().routines[1], 'h1');
    expect((component as any).data().routines[1].habitIds).toEqual(['h1', 'h2', 'h3']);
    expect((component as any).error()).toContain('pozostała bez zmian');
  });
  it('keeps selection after a failed batch and guards unavailable, busy, and empty batches', () => {
    const routine = response.routines[1];
    (component as any).startAddingHabits(routine);
    (component as any).setSelectedHabits(routine, ['h2']);
    service.updateRoutine.and.returnValue(throwError(() => new Error('api')));
    (component as any).addSelectedHabits(routine);
    expect((component as any).selectedHabits(routine)).toEqual(['h2']);
    expect((component as any).busyIds().has(routine.id)).toBeFalse();

    service.updateRoutine.calls.reset();
    (component as any).busyIds.set(new Set([routine.id]));
    (component as any).addSelectedHabits(routine);
    expect(service.updateRoutine).not.toHaveBeenCalled();
    fixture.detectChanges();
    const addButton = fixture.nativeElement.querySelector('.habit-picker > button') as HTMLButtonElement;
    expect(addButton.disabled).toBeTrue();

    (component as any).busyIds.set(new Set());
    setResponse({ ...response, integration: { configured: false, state: 'missing' } });
    (component as any).addSelectedHabits(routine);
    expect(service.updateRoutine).not.toHaveBeenCalled();
    setResponse({ ...response, integration: { configured: true, state: 'configured', habiticaUserId: 'user' } });
    (component as any).setSelectedHabits(routine, ['missing']);
    (component as any).addSelectedHabits(routine);
    expect(service.updateRoutine).not.toHaveBeenCalled();
  });
  it('submits the picker button once and keeps selections until the server confirms the batch', async () => {
    (component as any).startAddingHabits(response.routines[1]);
    fixture.detectChanges();
    await fixture.whenStable();
    const pending = new Subject<{ id: string; name: string; habitIds: string[] }>();
    service.updateRoutine.and.returnValue(pending);
    const routine = response.routines[1];
    const picker = fixture.debugElement.query(By.directive(MultiSelect)).componentInstance as MultiSelect;
    picker.updateModel(['h1', 'h2'], new Event('change'));
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.habit-picker > button') as HTMLButtonElement;
    expect(button.disabled).toBeFalse();
    button.click();
    fixture.detectChanges();
    expect(button.disabled).toBeTrue();
    expect(fixture.nativeElement.querySelector('.habit-picker > button:last-child').disabled).toBeTrue();
    expect(picker.disabled()).toBeTrue();
    expect((component as any).selectedHabits(routine)).toEqual(['h1', 'h2']);
    expect((component as any).data().routines[1].habitIds).toEqual([]);
    button.click();
    expect(service.updateRoutine).toHaveBeenCalledOnceWith('r2', { habiticaUserId: 'user', name: 'Wieczór', habitIds: ['h1', 'h2'] });
    pending.next({ ...routine, habitIds: ['h1', 'h2'] });
    fixture.detectChanges();
    expect((component as any).data().routines[1].habitIds).toEqual(['h1', 'h2']);
    expect((component as any).selectedHabits(routine)).toEqual([]);
    expect(fixture.nativeElement.querySelector('.habit-picker')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Dodaj nawyki do rutyny: Wieczór"]')).not.toBeNull();
  });
  it('opens the habit picker on demand and cancels only the chosen routine selection without saving', () => {
    const root = fixture.nativeElement as HTMLElement;
    const open = (name: string) => {
      root.querySelector<HTMLButtonElement>(`[aria-label="Dodaj nawyki do rutyny: ${name}"]`)!.click();
      fixture.detectChanges();
    };
    expect(root.querySelector('.habit-picker')).toBeNull();
    open('Poranek');
    expect(root.querySelectorAll('.habit-picker').length).toBe(1);
    expect(root.querySelector('[aria-label="Dodaj nawyki do rutyny: Poranek"]')).toBeNull();
    expect(root.querySelector('[aria-label="Edytuj rutynę: Poranek"]')).not.toBeNull();
    open('Wieczór');
    const pickers = fixture.debugElement.queryAll(By.directive(MultiSelect));
    pickers[0].componentInstance.updateModel(['h2'], new Event('change'));
    pickers[1].componentInstance.updateModel(['h1'], new Event('change'));
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('.routine-card:first-child .habit-picker > button:last-child')!.click();
    fixture.detectChanges();
    expect(root.querySelector('.routine-card:first-child .habit-picker')).toBeNull();
    expect((component as any).selectedHabits(response.routines[0])).toEqual([]);
    expect((component as any).selectedHabits(response.routines[1])).toEqual(['h1']);
    expect(service.updateRoutine).not.toHaveBeenCalled();
    open('Poranek');
    expect((component as any).selectedHabits(response.routines[0])).toEqual([]);
    expect(root.querySelector<HTMLButtonElement>('.routine-card:first-child .habit-picker > button')!.disabled).toBeTrue();
  });
  it('keeps the habit picker and selection after a failed save so the user can retry', () => {
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[aria-label="Dodaj nawyki do rutyny: Poranek"]')!.click();
    fixture.detectChanges();
    fixture.debugElement.query(By.directive(MultiSelect)).componentInstance.updateModel(['h2'], new Event('change'));
    fixture.detectChanges();
    service.updateRoutine.and.returnValue(throwError(() => new Error('offline')));
    root.querySelector<HTMLButtonElement>('.habit-picker > button')!.click(); fixture.detectChanges();
    expect((component as any).selectedHabits(response.routines[0])).toEqual(['h2']);
    expect(root.querySelector('[role="alert"]')!.textContent).toContain('Nie udało się zapisać');
    expect(root.querySelector<HTMLButtonElement>('.habit-picker > button')!.disabled).toBeFalse();
    service.updateRoutine.and.callFake((id, input) => of({ id, name: input.name, habitIds: input.habitIds }));
    root.querySelector<HTMLButtonElement>('.habit-picker > button')!.click(); fixture.detectChanges();
    expect(root.querySelector('.habit-picker')).toBeNull();
    expect((component as any).data().routines[0].habitIds).toEqual(['h1', 'missing', 'h2']);
  });
  it('reorders across multiple positions and ignores invalid or unchanged positions and busy requests', () => {
    const routine = { id: 'move', name: 'Test', habitIds: ['a', 'b', 'c'] };
    setResponse({ ...response, routines: [routine] });
    for (const [from, to] of [[-1, 0], [3, 0], [0, -1], [0, 3], [1, 1]]) {
      (component as any).reorder(routine, from, to);
    }
    expect(service.updateRoutine).not.toHaveBeenCalled();
    (component as any).reorder(routine, 0, 2);
    expect(service.updateRoutine).toHaveBeenCalledWith('move', { habiticaUserId: 'user', name: 'Test', habitIds: ['b', 'c', 'a'] });
    expect((component as any).data().routines[0].habitIds).toEqual(['b', 'c', 'a']);
    expect(routine.habitIds).toEqual(['a', 'b', 'c']);
    (component as any).reorder((component as any).data().routines[0], 2, 0);
    expect((component as any).data().routines[0].habitIds).toEqual(['a', 'b', 'c']);
    (component as any).busyIds.set(new Set(['move'])); (component as any).reorder(routine, 1, 0);
    expect(service.updateRoutine).toHaveBeenCalledTimes(2);
  });
  it('binds isolated drag lists and handles, saves drops only on confirmation and preserves order on error', () => {
    const root = fixture.nativeElement as HTMLElement;
    const lists = fixture.debugElement.queryAll(By.css('.habit-list'));
    const firstList = lists[0].injector.get(CdkDropList);
    expect(firstList.connectedTo).toEqual([]);
    expect(firstList.disabled).toBeFalse();
    expect(lists[1].injector.get(CdkDropList).disabled).toBeTrue();
    expect(fixture.debugElement.queryAll(By.css('.habit-copy button[cdkDragHandle]')).length).toBe(2);
    expect(root.textContent).not.toContain('W górę');
    expect(root.textContent).not.toContain('W dół');
    const pending = new Subject<any>(); service.updateRoutine.and.returnValue(pending);
    lists[0].triggerEventHandler('cdkDropListDropped', { previousIndex: 0, currentIndex: 1 });
    fixture.detectChanges();
    expect(service.updateRoutine).toHaveBeenCalledWith('r1', { habiticaUserId: 'user', name: 'Poranek', habitIds: ['missing', 'h1'] });
    expect((component as any).data().routines[0].habitIds).toEqual(['h1', 'missing']);
    expect(firstList.disabled).toBeTrue();
    expect(root.querySelector<HTMLButtonElement>('.habit-drag-handle')!.disabled).toBeTrue();
    pending.error(new Error('offline')); fixture.detectChanges();
    expect((component as any).data().routines[0].habitIds).toEqual(['h1', 'missing']);
    expect(firstList.disabled).toBeFalse();
    expect(root.querySelector('[role="alert"]')!.textContent).toContain('Nie udało się zapisać');
    service.updateRoutine.and.callFake((id, input) => of({ id, name: input.name, habitIds: input.habitIds }));
    lists[0].triggerEventHandler('cdkDropListDropped', { previousIndex: 0, currentIndex: 1 }); fixture.detectChanges();
    expect((component as any).data().routines[0].habitIds).toEqual(['missing', 'h1']);
    expect((component as any).data().routines[1].habitIds).toEqual([]);
    expect(root.querySelector('.habit-list li')!.textContent).toContain('Stary');
    setResponse({ ...response, routines: [{ ...response.routines[0], habitIds: ['h1'] }] }); fixture.detectChanges();
    expect(firstList.disabled).toBeTrue();
    expect(fixture.debugElement.query(By.css('.habit-row')).injector.get(CdkDrag).disabled).toBeTrue();
    expect(root.querySelector<HTMLButtonElement>('.habit-drag-handle')!.disabled).toBeTrue();
  });
  it('supports reordering with arrow keys on the drag handle and prevents scrolling', () => {
    const root = fixture.nativeElement as HTMLElement;
    const handle = root.querySelector<HTMLButtonElement>('[aria-label="Zmień kolejność: Woda"]')!;
    const down = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    handle.dispatchEvent(down); fixture.detectChanges();
    expect(down.defaultPrevented).toBeTrue();
    expect((component as any).data().routines[0].habitIds).toEqual(['missing', 'h1']);
    const up = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
    handle.dispatchEvent(up); fixture.detectChanges();
    expect(up.defaultPrevented).toBeTrue();
    expect((component as any).data().routines[0].habitIds).toEqual(['h1', 'missing']);
  });
  it('saves whole-routine drops without changing habits, preserves fresh data and blocks concurrent changes', () => {
    const pending = new Subject<{ routineIds: string[] }>(); service.reorderRoutines.and.returnValue(pending);
    const list = fixture.debugElement.query(By.css('.routine-list'));
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.routine-drag-handle').length).toBe(2);
    expect(list.injector.get(CdkDropList).connectedTo).toEqual([]);
    list.triggerEventHandler('cdkDropListDropped', { previousIndex: 0, currentIndex: 1 }); fixture.detectChanges();
    expect(service.reorderRoutines).toHaveBeenCalledOnceWith('user', ['r2', 'r1']);
    expect((component as any).data().routines).toEqual(response.routines);
    expect(list.injector.get(CdkDropList).disabled).toBeTrue();
    expect([...root.querySelectorAll<HTMLButtonElement>('.routine-drag-handle, .habit-drag-handle')].every(button => button.disabled)).toBeTrue();
    (component as any).setName('New'); (component as any).create();
    (component as any).saveName(response.routines[0]);
    (component as any).askDelete(response.routines[0]); (component as any).confirmDelete();
    (component as any).reorderRoutines(0, 1);
    expect(service.createRoutine).not.toHaveBeenCalled(); expect(service.updateRoutine).not.toHaveBeenCalled(); expect(service.deleteRoutine).not.toHaveBeenCalled();
    setResponse({ ...response, routines: [
      { ...response.routines[0], name: 'Updated elsewhere' }, response.routines[1],
      { id: 'r3', name: 'New third', habitIds: [] }, { id: 'r4', name: 'New fourth', habitIds: [] },
    ] });
    pending.next({ routineIds: ['r2', 'r1'] }); fixture.detectChanges();
    expect((component as any).data().routines.map((item: any) => item.id)).toEqual(['r2', 'r1', 'r3', 'r4']);
    expect((component as any).data().routines[1]).toEqual({ ...response.routines[0], name: 'Updated elsewhere' });
    expect(root.querySelector('.routine-card h2')!.textContent).toBe('Wieczór');
    expect((component as any).notice()).toBe('Zapisano kolejność rutyn.');
    expect((component as any).ordering()).toBeFalse();
  });
  it('handles routine order failures and keyboard reordering, disabling the handle for one routine', () => {
    const root = fixture.nativeElement as HTMLElement;
    const handle = root.querySelector<HTMLButtonElement>('[aria-label="Zmień kolejność rutyny: Poranek"]')!;
    service.reorderRoutines.and.returnValue(throwError(() => new Error('offline')));
    const failed = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    handle.dispatchEvent(failed); fixture.detectChanges();
    expect(failed.defaultPrevented).toBeTrue();
    expect((component as any).data().routines).toEqual(response.routines);
    expect((component as any).ordering()).toBeFalse(); expect((component as any).error()).toContain('Nie udało się zapisać kolejności');
    service.reorderRoutines.and.callFake((_account, routineIds) => of({ routineIds }));
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); fixture.detectChanges();
    expect((component as any).data().routines.map((item: any) => item.id)).toEqual(['r2', 'r1']);
    const up = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
    handle.dispatchEvent(up); fixture.detectChanges(); expect(up.defaultPrevented).toBeTrue();
    expect((component as any).data().routines).toEqual(response.routines);
    setResponse({ ...response, routines: [response.routines[0]] }); fixture.detectChanges();
    expect(root.querySelector<HTMLButtonElement>('.routine-drag-handle')!.disabled).toBeTrue();
    expect(fixture.debugElement.query(By.css('.routine-card')).injector.get(CdkDrag).disabled).toBeTrue();
  });
  it('guards whole-routine reordering against missing context, other writes and unchanged or invalid indices', () => {
    (component as any).data.set(null); (component as any).reorderRoutines(0, 1);
    setResponse({ ...response, integration: { configured: false, state: 'missing' } }); (component as any).reorderRoutines(0, 1);
    setResponse(); (component as any).saving.set(true); (component as any).reorderRoutines(0, 1);
    (component as any).saving.set(false); (component as any).busyIds.set(new Set(['r1'])); (component as any).reorderRoutines(0, 1);
    (component as any).busyIds.set(new Set());
    for (const [from, to] of [[-1, 0], [2, 0], [0, -1], [0, 2], [1, 1]]) (component as any).reorderRoutines(from, to);
    expect(service.reorderRoutines).not.toHaveBeenCalled();
  });
  it('ignores stale routine ordering callbacks and clears the pending state on an account change', () => {
    const pending = new Subject<{ routineIds: string[] }>(); service.reorderRoutines.and.returnValue(pending);
    (component as any).reorderRoutines(0, 1); integrationChanges$.next();
    pending.next({ routineIds: ['r2', 'r1'] });
    expect((component as any).data().routines).toEqual(response.routines); expect((component as any).ordering()).toBeFalse();
    const failed = new Subject<{ routineIds: string[] }>(); service.reorderRoutines.and.returnValue(failed);
    (component as any).reorderRoutines(0, 1); integrationChanges$.next(); failed.error(new Error('stale'));
    expect((component as any).error()).toBe('');
    const cleared = new Subject<{ routineIds: string[] }>(); service.reorderRoutines.and.returnValue(cleared);
    (component as any).reorderRoutines(0, 1); (component as any).data.set(null); cleared.next({ routineIds: ['r2', 'r1'] });
    expect((component as any).data()).toBeNull();
  });
  it('waits for confirmation and keeps a routine when delete fails', () => {
    (component as any).askDelete(response.routines[0]); expect((component as any).pendingDelete()).toBe(response.routines[0]);
    (component as any).cancelDelete(); expect((component as any).pendingDelete()).toBeNull();
    (component as any).askDelete(response.routines[0]);
    service.deleteRoutine.and.returnValue(throwError(() => new Error('api'))); (component as any).confirmDelete();
    expect((component as any).data().routines).toContain(response.routines[0]); expect((component as any).pendingDelete()).toBe(response.routines[0]);
    expect((component as any).error()).toContain('Rutyna pozostała na liście');
    service.deleteRoutine.and.returnValue(of({ deleted: true })); (component as any).confirmDelete();
    expect((component as any).data().routines).not.toContain(response.routines[0]); expect((component as any).pendingDelete()).toBeNull();
  });
  it('guards deletion without a selection, context, or when the request is busy', () => {
    (component as any).confirmDelete(); expect(service.deleteRoutine).not.toHaveBeenCalled();
    (component as any).askDelete(response.routines[0]); setResponse({ ...response, integration: { configured: false, state: 'missing' } });
    (component as any).confirmDelete(); expect(service.deleteRoutine).not.toHaveBeenCalled();
    setResponse(); (component as any).busyIds.set(new Set(['r1'])); (component as any).confirmDelete();
    expect(service.deleteRoutine).not.toHaveBeenCalled();
    expect((component as any).isBusy('r1')).toBeTrue(); expect((component as any).isBusy('r2')).toBeFalse();
  });
  it('reports load failures and can retry successfully', () => {
    service.getRoutines.and.returnValue(throwError(() => new Error('offline')));
    (component as any).load(); expect((component as any).error()).toContain('Nie udało się pobrać');
    service.getRoutines.and.returnValue(of(response)); (component as any).load();
    expect((component as any).error()).toBe(''); expect((component as any).loading()).toBeFalse();
  });
  it('handles a response arriving after the local view has been cleared', () => {
    (component as any).data.set(null);
    expect((component as any).availableHabits()).toEqual([]);
    expect((component as any).selectedHabits({ id: 'unknown' })).toEqual([]);
    (component as any).addSelectedHabits(response.routines[1]);
    expect(service.updateRoutine).not.toHaveBeenCalled();
    expect((component as any).habitAvailable('h1')).toBeFalse();
    expect((component as any).hasIntegration()).toBeFalse();
    expect((component as any).progress({ id: 'empty', name: 'Pusta', habitIds: ['h1'] })).toBe('0 z 0');

    const created$ = new Subject<{ id: string; name: string; habitIds: string[] }>();
    service.createRoutine.and.returnValue(created$);
    setResponse(); (component as any).setName('Nowa'); (component as any).create();
    (component as any).data.set(null); created$.next({ id: 'r3', name: 'Nowa', habitIds: [] });
    expect((component as any).data()).toBeNull();

    const updated$ = new Subject<{ id: string; name: string; habitIds: string[] }>();
    service.updateRoutine.and.returnValue(updated$);
    setResponse(); (component as any).saveName(response.routines[0]);
    (component as any).data.set(null); updated$.next({ id: 'r1', name: 'Poranek', habitIds: [] });
    expect((component as any).data()).toBeNull();

    const deleted$ = new Subject<{ deleted: boolean }>();
    service.deleteRoutine.and.returnValue(deleted$);
    setResponse(); (component as any).askDelete(response.routines[0]); (component as any).confirmDelete();
    (component as any).data.set(null); deleted$.next({ deleted: true });
    expect((component as any).data()).toBeNull();
  });
  it('shows rename validation inline and clears it when the user edits the field', () => {
    const routine = response.routines[0];
    (component as any).startEdit(routine);
    (component as any).setDraft(routine.id, '   ');
    (component as any).saveName(routine);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector<HTMLInputElement>('#rename-r1')!;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('rename-r1-error');
    expect(root.querySelector('#rename-r1-error')?.textContent?.trim()).toBe('Podaj nazwę rutyny.');
    expect(root.querySelector('.rename-row .field-error')).not.toBeNull();
    (component as any).setDraft(routine.id, 'Poranek');
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(root.querySelector('#rename-r1-error')).toBeNull();
    expect((component as any).renameError('unknown')).toBe('');
  });
  it('opens editing only for the selected routine and discards cancelled drafts and errors without saving', () => {
    const root = fixture.nativeElement as HTMLElement;
    const edit = () => root.querySelector<HTMLButtonElement>('[aria-label="Edytuj rutynę: Poranek"]')!;
    expect(root.querySelector('.rename-row')).toBeNull();
    edit().click(); fixture.detectChanges();
    const input = root.querySelector<HTMLInputElement>('#rename-r1')!;
    expect(input.value).toBe('Poranek');
    expect(root.querySelector('#rename-r2')).toBeNull();
    expect(edit()).toBeNull();
    input.value = '   '; input.dispatchEvent(new Event('input'));
    root.querySelector<HTMLFormElement>('.rename-row')!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    expect(root.querySelector('#rename-r1-error')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('.rename-row button[type="button"]')!.click(); fixture.detectChanges();
    expect(root.querySelector('.rename-row')).toBeNull();
    expect(service.updateRoutine).not.toHaveBeenCalled();
    expect((component as any).routineName(response.routines[0])).toBe('Poranek');
    expect((component as any).renameError('r1')).toBe('');
    edit().click(); fixture.detectChanges();
    expect(root.querySelector<HTMLInputElement>('#rename-r1')!.value).toBe('Poranek');
    expect(root.querySelector('#rename-r1-error')).toBeNull();
  });
  it('keeps failed edits for retry, disables editing controls during saving, and closes only on confirmation', () => {
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[aria-label="Edytuj rutynę: Poranek"]')!.click(); fixture.detectChanges();
    const input = root.querySelector<HTMLInputElement>('#rename-r1')!;
    input.value = ' Nowy poranek '; input.dispatchEvent(new Event('input'));
    const submit = () => root.querySelector<HTMLFormElement>('.rename-row')!.dispatchEvent(new Event('submit', { cancelable: true }));
    service.updateRoutine.and.returnValue(throwError(() => new Error('offline')));
    submit(); fixture.detectChanges();
    expect(input.value).toBe(' Nowy poranek ');
    expect(root.querySelector('h2#heading-r1')!.textContent).toBe('Poranek');
    expect(root.querySelector('[role="alert"]')!.textContent).toContain('Nie udało się zapisać');
    expect(input.disabled).toBeFalse();
    const pending = new Subject<any>(); service.updateRoutine.and.returnValue(pending);
    submit(); fixture.detectChanges();
    expect(service.updateRoutine).toHaveBeenCalledWith('r1', { habiticaUserId: 'user', name: 'Nowy poranek', habitIds: ['h1', 'missing'] });
    expect(input.disabled).toBeTrue();
    expect([...root.querySelectorAll<HTMLButtonElement>('.rename-row button')].every(button => button.disabled)).toBeTrue();
    expect(root.querySelector('h2#heading-r1')!.textContent).toBe('Poranek');
    pending.next({ ...response.routines[0], name: 'Nowy poranek' }); fixture.detectChanges();
    expect(root.querySelector('.rename-row')).toBeNull();
    expect(root.querySelector('h2#heading-r1')!.textContent).toBe('Nowy poranek');
    root.querySelector<HTMLButtonElement>('[aria-label="Edytuj rutynę: Nowy poranek"]')!.click(); fixture.detectChanges();
    expect(root.querySelector<HTMLInputElement>('#rename-r1')!.value).toBe('Nowy poranek');
  });
  it('clears editing state, drafts and validation when the integration changes', () => {
    (component as any).startEdit(response.routines[0]);
    (component as any).startAddingHabits(response.routines[0]);
    (component as any).setSelectedHabits(response.routines[0], ['h2']);
    (component as any).setDraft('r1', ' '); (component as any).saveName(response.routines[0]);
    integrationChanges$.next(); fixture.detectChanges();
    expect((component as any).editingIds()).toEqual({});
    expect((component as any).drafts()).toEqual({});
    expect((component as any).renameErrors()).toEqual({});
    expect((component as any).addingHabitIds()).toEqual({});
    expect((component as any).selectedHabitIds()).toEqual({});
    expect(fixture.nativeElement.querySelector('.habit-picker')).toBeNull();
    expect(fixture.nativeElement.querySelector('.rename-row')).toBeNull();
  });
  it('announces pending routine saves until the server confirms them', () => {
    const pending = new Subject<{ id: string; name: string; habitIds: string[] }>();
    service.updateRoutine.and.returnValue(pending);
    (component as any).saveName(response.routines[0]);
    fixture.detectChanges();
    const status = fixture.nativeElement.querySelector('.routine-card .save-status');
    expect(status?.textContent.trim()).toBe('Zapisywanie…');
    expect(status?.getAttribute('role')).toBe('status');
    expect(status?.getAttribute('aria-live')).toBe('polite');
    pending.next(response.routines[0]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.routine-card .save-status')).toBeNull();
  });
  it('shares one pending completion and updates every routine occurrence only after confirmation', () => {
    const pending = new Subject<any>(); service.completeHabit.and.returnValue(pending);
    const day = { id: '2026-11-29T00:00:00.000Z', startsAt: '2026-11-29T00:00:00.000Z', endsAt: '2026-11-30T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 };
    setResponse({ ...response, day, routines: [{ ...response.routines[0], habitIds: ['h2'] }, { ...response.routines[1], habitIds: ['h2'] }] });
    (component as any).complete('h2'); (component as any).complete('h2');
    expect(service.completeHabit).toHaveBeenCalledTimes(1);
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('open');
    pending.next({ habit: { id: 'h2', text: 'Ruch', available: true, state: 'done' }, day });
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('done');
    expect((component as any).progress((component as any).data().routines[0])).toBe('1 z 1');
    expect((component as any).progress((component as any).data().routines[1])).toBe('1 z 1');
  });
  it('keeps uncertainty visible and manual retry only reads; context conflicts refresh without another score', () => {
    const day = { id: '2026-11-29T00:00:00.000Z', startsAt: '2026-11-29T00:00:00.000Z', endsAt: '2026-11-30T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 };
    setResponse({ ...response, day });
    service.getRoutines.and.returnValue(of({ ...response, day }));
    service.completeHabit.and.returnValue(of({ habit: { id: 'h2', text: 'Ruch', available: true, state: 'uncertain' }, day }));
    (component as any).complete('h2');
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('uncertain');
    const calls = service.completeHabit.calls.count();
    (component as any).checkAgain();
    expect(service.completeHabit.calls.count()).toBe(calls);
    service.completeHabit.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    (component as any).complete('h2');
    expect(service.completeHabit.calls.count()).toBe(calls + 1);
    expect(service.getRoutines.calls.count()).toBe(3);
  });
  it('marks network outcomes uncertain and ignores stale completion responses', () => {
    const day = { id: '2026-11-29T00:00:00.000Z', startsAt: '2026-11-29T00:00:00.000Z', endsAt: '2026-11-30T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 };
    setResponse({ ...response, day });
    service.completeHabit.and.returnValue(throwError(() => new Error('network')));
    (component as any).complete('h2');
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('uncertain');
    const pending = new Subject<any>(); service.completeHabit.and.returnValue(pending);
    (component as any).complete('h2'); (component as any).generation++;
    pending.next({ habit: { id: 'h2', text: 'Ruch', available: true, state: 'done' }, day });
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('uncertain');
  });
  it('deduplicates overlapping reads, queues one refresh, and ignores stale read callbacks', () => {
    fixture.destroy(); service.getRoutines.calls.reset();
    const first = new Subject<RoutinesResponse>();
    service.getRoutines.and.returnValues(first, of(response));
    fixture = TestBed.createComponent(RoutinesComponent); component = fixture.componentInstance; fixture.detectChanges();
    (component as any).load(); (component as any).load();
    expect(service.getRoutines).toHaveBeenCalledTimes(1);
    first.next(response);
    expect(service.getRoutines).toHaveBeenCalledTimes(2);
    const stale = new Subject<RoutinesResponse>(); service.getRoutines.and.returnValue(stale);
    (component as any).load(); (component as any).generation++;
    stale.next({ ...response, routines: [] });
    expect((component as any).data().routines.length).toBe(2);
  });
  it('invalidates a pending completion when a queued read advances the server day', () => {
    const oldDay = { id: '2026-11-29T00:00:00.000Z', startsAt: '2026-11-29T00:00:00.000Z', endsAt: '2026-11-30T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 };
    const newDay = { id: '2026-11-30T00:00:00.000Z', startsAt: '2026-11-30T00:00:00.000Z', endsAt: '2026-12-01T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 };
    const routines = [{ ...response.routines[0], habitIds: ['h2'] }, { ...response.routines[1], habitIds: ['h2'] }];
    const oldResponse = { ...response, day: oldDay, routines };
    const newResponse = { ...response, day: newDay, routines };
    setResponse(oldResponse);
    const completion = new Subject<any>(); service.completeHabit.and.returnValue(completion);
    (component as any).complete('h2');

    const refresh = new Subject<RoutinesResponse>();
    service.getRoutines.and.returnValues(refresh, of(newResponse));
    (component as any).load();
    (component as any).load();
    expect((component as any).isCompleting('h2')).toBeTrue();
    refresh.next(newResponse);
    expect(service.getRoutines).toHaveBeenCalledTimes(3);
    expect((component as any).data().day.id).toBe(newDay.id);
    expect((component as any).isCompleting('h2')).toBeFalse();

    completion.next({ habit: { id: 'h2', text: 'Ruch', available: true, state: 'done' }, day: oldDay });
    expect((component as any).data().day.id).toBe(newDay.id);
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('open');
    expect((component as any).isCompleting('h2')).toBeFalse();
  });
  it('queues a refresh after a read error and ignores a stale error callback', () => {
    fixture.destroy(); service.getRoutines.calls.reset();
    const first = new Subject<RoutinesResponse>(); service.getRoutines.and.returnValues(first, of(response));
    fixture = TestBed.createComponent(RoutinesComponent); component = fixture.componentInstance; fixture.detectChanges();
    (component as any).load(); first.error(new Error('offline'));
    expect(service.getRoutines).toHaveBeenCalledTimes(2);
    const stale = new Subject<RoutinesResponse>(); service.getRoutines.and.returnValue(stale);
    (component as any).load(); (component as any).generation++; stale.error(new Error('stale'));
    expect((component as any).loading()).toBeTrue();
  });
  it('ignores stale completion callbacks and tolerates completion after the view data was cleared', () => {
    const day = { id: '2026-11-29T00:00:00.000Z', startsAt: '2026-11-29T00:00:00.000Z', endsAt: '2026-11-30T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 };
    setResponse({ ...response, day });
    const staleSuccess = new Subject<any>(); service.completeHabit.and.returnValue(staleSuccess);
    (component as any).complete('h2'); (component as any).generation++;
    staleSuccess.next({ habit: { id: 'h2', text: 'Ruch', available: true, state: 'done' }, day });
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('open');
    (component as any).clearCompleting('h2');
    const staleError = new Subject<any>(); service.completeHabit.and.returnValue(staleError);
    (component as any).complete('h2'); (component as any).generation++; staleError.error(new Error('stale'));
    (component as any).generation++; (component as any).clearCompleting('h2');
    const lateSuccess = new Subject<any>(); service.completeHabit.and.returnValue(lateSuccess);
    (component as any).complete('h2'); (component as any).data.set(null);
    lateSuccess.next({ habit: { id: 'h2', text: 'Ruch', available: true, state: 'done' }, day });
    expect((component as any).data()).toBeNull();
    (component as any).applyHabitState({ id: 'unknown', text: 'Unknown', available: true, state: 'done' });
    expect((component as any).data()).toBeNull();
  });
  it('ignores create, update and delete callbacks after session generation changes', () => {
    const created = new Subject<any>(); service.createRoutine.and.returnValue(created);
    (component as any).setName('Nowa'); (component as any).create(); (component as any).generation++;
    created.next({ id: 'r3', name: 'Nowa', habitIds: [] });
    expect((component as any).data().routines.some((item: any) => item.id === 'r3')).toBeFalse();
    (component as any).saving.set(false);
    const createError = new Subject<any>(); service.createRoutine.and.returnValue(createError);
    (component as any).setName('Nowa'); (component as any).create(); (component as any).generation++;
    createError.error(new Error('stale'));

    const saved = new Subject<any>(); service.updateRoutine.and.returnValue(saved);
    (component as any).saveName(response.routines[0]); (component as any).generation++;
    saved.next(response.routines[0]);
    (component as any).busyIds.set(new Set());
    const saveError = new Subject<any>(); service.updateRoutine.and.returnValue(saveError);
    (component as any).saveName(response.routines[0]); (component as any).generation++;
    saveError.error(new Error('stale'));

    (component as any).busyIds.set(new Set());
    const deleted = new Subject<any>(); service.deleteRoutine.and.returnValue(deleted);
    (component as any).askDelete(response.routines[0]); (component as any).confirmDelete(); (component as any).generation++;
    deleted.next({ deleted: true });
    expect((component as any).data().routines).toContain(response.routines[0]);
    (component as any).busyIds.set(new Set());
    const deleteError = new Subject<any>(); service.deleteRoutine.and.returnValue(deleteError);
    (component as any).confirmDelete(); (component as any).generation++;
    deleteError.error(new Error('stale'));
  });
  it('refreshes on session, integration, focus, visible return and storage changes; clears server timer on destroy', () => {
    service.getRoutines.calls.reset();
    (component as any).completingIds.set(new Set(['old-habit']));
    (component as any).setSelectedHabits(response.routines[0], ['h2']);
    authStub.revision++;
    authStub.authChanges$.next(null);
    expect((component as any).isCompleting('old-habit')).toBeFalse();
    expect((component as any).selectedHabits(response.routines[0])).toEqual([]);
    integrationChanges$.next();
    window.dispatchEvent(new Event('focus'));
    const visibility = spyOnProperty(document, 'visibilityState', 'get').and.returnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    visibility.and.returnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new StorageEvent('storage', { key: 'auth_token' }));
    expect(service.getRoutines.calls.count()).toBeGreaterThan(3);
    const day = { id: '2026-11-29T00:00:00.000Z', startsAt: '2026-11-29T00:00:00.000Z', endsAt: '2099-11-30T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 };
    (component as any).scheduleDayRefresh({ ...response, day });
    expect((component as any).dayTimer).not.toBeNull();
    (component as any).scheduleDayRefresh({ ...response, day: { ...day, endsAt: 'invalid' } });
    expect((component as any).dayTimer).toBeNull();
    (component as any).scheduleDayRefresh({ ...response, day: { ...day, endsAt: '2000-01-01T00:00:00.000Z' } });
    expect((component as any).dayTimer).toBeNull();
    (component as any).scheduleDayRefresh({ ...response, day });
    const clear = spyOn(window, 'clearTimeout').and.callThrough();
    fixture.destroy();
    expect(clear).toHaveBeenCalled();
    const count = service.getRoutines.calls.count(); window.dispatchEvent(new Event('focus'));
    expect(service.getRoutines.calls.count()).toBe(count);
  });
  it('does not create browser timers or listeners for server rendered instances', () => {
    fixture.destroy(); TestBed.resetTestingModule();
    service = jasmine.createSpyObj<RoutinesService>('RoutinesService', ['getRoutines', 'createRoutine', 'updateRoutine', 'deleteRoutine', 'completeHabit']);
    service.getRoutines.and.returnValue(of({ ...response, day: { id: 'd', startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2099-01-02T00:00:00.000Z', timezoneOffset: 0, dayStart: 0 } }));
    TestBed.configureTestingModule({ imports: [RoutinesComponent], providers: [
      { provide: RoutinesService, useValue: service }, { provide: AuthService, useValue: authStub },
      { provide: UserService, useValue: { integrationChanges$: new Subject<void>() } }, { provide: PLATFORM_ID, useValue: 'server' },
    ] });
    fixture = TestBed.createComponent(RoutinesComponent); component = fixture.componentInstance; fixture.detectChanges();
    expect((component as any).dayTimer).toBeNull();
    (component as any).scheduleDayRefresh({ ...response, day: null });
    expect((component as any).dayTimer).toBeNull();
    fixture.destroy();
  });
  it('refreshes when the server-provided day end timer expires', () => {
    jasmine.clock().install();
    const now = Date.now();
    const day = { id: 'd', startsAt: new Date(now).toISOString(), endsAt: new Date(now + 500).toISOString(), timezoneOffset: 0, dayStart: 0 };
    service.getRoutines.calls.reset();
    (component as any).scheduleDayRefresh({ ...response, day });
    jasmine.clock().tick(501);
    expect(service.getRoutines).toHaveBeenCalledTimes(1);
    jasmine.clock().uninstall();
  });
  it('invalidates old completion as soon as day timer queues behind an in-flight read', () => {
    jasmine.clock().install();
    const now = Date.now();
    const oldDay = { id: 'old', startsAt: new Date(now - 1000).toISOString(), endsAt: new Date(now + 500).toISOString(), timezoneOffset: 0, dayStart: 0 };
    const newDay = { id: 'new', startsAt: new Date(now + 500).toISOString(), endsAt: new Date(now + 86_400_500).toISOString(), timezoneOffset: 0, dayStart: 0 };
    const routines = [{ ...response.routines[0], habitIds: ['h2'] }];
    const oldResponse = { ...response, day: oldDay, routines };
    const newResponse = { ...response, day: newDay, routines };
    setResponse(oldResponse);
    const completion = new Subject<any>(); service.completeHabit.and.returnValue(completion);
    (component as any).complete('h2');
    const inFlight = new Subject<RoutinesResponse>();
    service.getRoutines.calls.reset(); service.getRoutines.and.returnValues(inFlight, of(newResponse));
    (component as any).load();
    (component as any).scheduleDayRefresh(oldResponse);
    jasmine.clock().tick(501);
    expect((component as any).isCompleting('h2')).toBeFalse();
    inFlight.next(oldResponse);
    completion.next({ habit: { id: 'h2', text: 'Ruch', available: true, state: 'done' }, day: oldDay });
    expect((component as any).data().habits.find((item: any) => item.id === 'h2').state).toBe('open');
    expect((component as any).data().day.id).toBe('new');
    expect(service.getRoutines).toHaveBeenCalledTimes(2);
    jasmine.clock().uninstall();
  });
});
