import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { FocusPanelComponent } from './focus-panel.component';
import { ProductivityService } from '../../services/productivity.service';
import { AuthService } from '../../services/auth.service';
import { MyTasksService } from '../../services/my-tasks.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { defaultPreferences, FocusSession } from '../../models/productivity.model';

describe('Pomodoro phase controls', () => {
  const session: FocusSession = {
    id: 'session',
    taskId: 'task',
    taskType: 'todo',
    taskName: 'Migawka nazwy',
    phase: 'work',
    state: 'finished',
    plannedSeconds: 1500,
    elapsedMs: 1500000,
    runningSince: null,
    startedAt: '2026-10-18T10:00:00Z',
    endedAt: '2026-10-18T10:25:00Z',
    version: 1,
  };
  let productivity: any;
  let tasks: any;
  let ownTasks: any;
  let token: string;
  const ownSession: FocusSession = { ...session, taskType: 'own' };
  const available = { completed: false, completionConfigured: true };
  beforeEach(() => {
    token = 'own-account';
    productivity = {
      accountChanged$: new Subject(),
      session: signal<FocusSession | null>(session),
      preferences: signal(defaultPreferences()),
      remainingSeconds: signal(0),
      focusPending: signal(false),
      focusLoading: signal(false),
      focusConfirmed: signal(true),
      hasActiveSession: signal(false),
      focusError: signal(''),
      preferencesSaving: signal(0),
      preferencesError: signal(''),
      start: jasmine.createSpy(),
      action: jasmine.createSpy(),
      loadFocus: jasmine.createSpy(),
      patchPreferences: jasmine.createSpy(),
      retryPreferences: jasmine.createSpy(),
    };
    tasks = {
      getTasks: jasmine
        .createSpy()
        .and.returnValue(of([{ id: 'task', type: 'todo', completed: false }])),
      completeTask: jasmine.createSpy(),
      refreshTasks: jasmine.createSpy(),
      changes$: new Subject(),
    };
    ownTasks = {
      getFocusStatus: jasmine.createSpy().and.returnValue(of(available)),
      completeCard: jasmine.createSpy().and.returnValue(of({})),
      focusChanges$: new Subject(),
    };
    TestBed.configureTestingModule({
      imports: [FocusPanelComponent],
      providers: [
        { provide: ProductivityService, useValue: productivity },
        { provide: HabticiaTasksService, useValue: tasks },
        { provide: MyTasksService, useValue: ownTasks },
        { provide: AuthService, useValue: { getToken: () => token } },
      ],
    });
  });
  it('offers three independent post-work actions and retains saved time after Habitica failure', () => {
    const fixture = TestBed.createComponent(FocusPanelComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Rozpocznij przerwę');
    expect(fixture.nativeElement.textContent).toContain('Kolejna sesja');
    expect(tasks.completeTask).not.toHaveBeenCalled();
    tasks.completeTask.and.returnValue(throwError(() => new Error('Habitica unavailable')));
    fixture.componentInstance.completeTask();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Zapisany czas pracy pozostaje zachowany');
    expect(productivity.session().elapsedMs).toBe(1500000);
    fixture.componentInstance.next('break');
    expect(productivity.start).toHaveBeenCalledOnceWith({ id: 'task', type: 'todo' }, 'break');
  });
  it('disables task completion and next work when the task was deleted externally', () => {
    tasks.getTasks.and.returnValue(of([]));
    const fixture = TestBed.createComponent(FocusPanelComponent);
    fixture.detectChanges();
    fixture.componentInstance.completeTask();
    expect(tasks.completeTask).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Historia czasu pozostaje zachowana');
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    expect(
      buttons.find((button) => button.textContent!.includes('Oznacz zadanie'))!.disabled,
    ).toBeTrue();
  });
  it('keeps work available before a completed column is configured and completes only the own card', () => {
    productivity.session.set(ownSession);
    ownTasks.getFocusStatus.and.returnValue(of({ ...available, completionConfigured: false }));
    const fixture = TestBed.createComponent(FocusPanelComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component.canComplete()).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Wskaż kolumnę ukończonych');
    component.next('work');
    expect(productivity.start).toHaveBeenCalledOnceWith({ id: 'task', type: 'own' }, 'work');
    tasks.changes$.next({ id: 'task', completed: true });
    expect(component.taskStatus()).toBe('available');
    ownTasks.getFocusStatus.and.returnValue(of(available));
    ownTasks.focusChanges$.next({ token });
    expect(component.canComplete()).toBeTrue();
    component.completeTask();
    expect(ownTasks.completeCard).toHaveBeenCalledOnceWith(token, 'task');
    expect(tasks.getTasks).not.toHaveBeenCalled();
    expect(tasks.completeTask).not.toHaveBeenCalled();
    expect(component.completionNotice()).toContain('Czas pracy jest zapisany osobno');
    expect(productivity.session().elapsedMs).toBe(1500000);
  });

  it('ignores a late completion from a different session or account', () => {
    productivity.session.set(ownSession);
    const oldResponse = new Subject();
    const oldAccountResponse = new Subject();
    ownTasks.completeCard.and.returnValues(oldResponse, oldAccountResponse);
    const fixture = TestBed.createComponent(FocusPanelComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.completeTask();
    productivity.session.set({ ...ownSession, id: 'new-session' });
    fixture.detectChanges();
    oldResponse.next({});
    expect(component.taskStatus()).toBe('available');
    expect(component.completionNotice()).toBe('');
    component.completeTask();
    token = 'new-account';
    oldAccountResponse.next({});
    expect(component.taskStatus()).toBe('available');
    expect(component.completionNotice()).toBe('');
  });

  it('validates saved lengths and keeps second-by-second timer updates outside live announcements', () => {
    productivity.session.set({ ...session, state: 'running' });
    productivity.hasActiveSession.set(true);
    productivity.remainingSeconds.set(125);
    const fixture = TestBed.createComponent(FocusPanelComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component.timer()).toBe('02:05');
    expect(fixture.nativeElement.querySelector('.timer').getAttribute('aria-live')).toBe('off');
    component.workMinutes = 121;
    component.saveSettings();
    expect(productivity.patchPreferences).not.toHaveBeenCalled();
    component.workMinutes = 50;
    component.breakMinutes = 10;
    component.saveSettings();
    expect(productivity.patchPreferences).toHaveBeenCalledOnceWith({
      pomodoro: { workMinutes: 50, breakMinutes: 10 },
    });
  });
});
