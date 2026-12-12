import { Component } from '@angular/core';
import { AiSettingsComponent } from '../../components/ai-settings/ai-settings.component';
import { provideHttpClient } from '@angular/common/http';
import { GoogleAuthService } from '../../services/google-auth.service';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { SettingsComponent } from './settings.component';
import { ProductivityService } from '../../services/productivity.service';
import { UserService } from '../../services/user.service';

@Component({ selector: 'app-ai-settings', template: '' })
class AiSettingsStub {}

describe('Productivity goal settings', () => {
  const goals = { dailyTarget: 3, todoTarget: 5, focusMinutesTarget: 90, consistencyDaysTarget: 5 };
  let user: jasmine.SpyObj<UserService>;
  beforeEach(() => {
    user = jasmine.createSpyObj('UserService', [
      'getProductivityGoals',
      'updateProductivityGoals',
      'getHabiticaSettings',
      'updateHabiticaSettings',
    ]);
    user.getHabiticaSettings.and.returnValue(
      of({ integration: { configured: false, state: 'missing' } }),
    );
    user.getProductivityGoals.and.returnValue(of({ message: '', goals }));
    TestBed.overrideComponent(SettingsComponent, {
      remove: { imports: [AiSettingsComponent] },
      add: { imports: [AiSettingsStub] },
    });
    TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [
        provideHttpClient(),
        {
          provide: GoogleAuthService,
          useValue: { status: () => of({ connected: true, hasPassword: true }) },
        },
        { provide: UserService, useValue: user },
        { provide: ProductivityService, useValue: { accountChanged$: new Subject<void>() } },
      ],
    });
  });
  it('saves the focus goal while preserving other fields; empty fields can remove every goal', () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.focusMinutesTarget.set(60);
    user.updateProductivityGoals.and.returnValue(
      of({ message: '', goals: { ...goals, focusMinutesTarget: 60 } }),
    );
    component.saveGoals();
    expect(user.updateProductivityGoals).toHaveBeenCalledOnceWith({
      ...goals,
      focusMinutesTarget: 60,
    });
    component.dailyTarget.set(null);
    component.todoTarget.set(null);
    component.focusMinutesTarget.set(null);
    component.consistencyDaysTarget.set(null);
    expect(component.areGoalsValid()).toBeTrue();
    component.focusMinutesTarget.set(1441);
    expect(component.areGoalsValid()).toBeFalse();
    component.focusMinutesTarget.set(1.5);
    expect(component.areGoalsValid()).toBeFalse();
  });
  it('keeps numeric goal inputs labelled and connected to the shared field wrapper', () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('#daily-target') as HTMLInputElement;
    expect(input.type).toBe('number');
    expect(input.labels?.[0]?.textContent?.trim()).toBe('Daily ukończone dziennie');
    input.value = '8';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.dailyTarget()).toBe(8);
    const userId = fixture.nativeElement.querySelector('#habitica-user-id') as HTMLInputElement;
    expect(userId.labels?.[0]?.textContent?.trim()).toBe('Habitica User ID');
  });
  it('exposes read failure and prevents overwriting goals with unloaded defaults until retry succeeds', () => {
    user.getProductivityGoals.and.returnValue(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ponów odczyt');
    fixture.componentInstance.saveGoals();
    expect(user.updateProductivityGoals).not.toHaveBeenCalled();
    user.getProductivityGoals.and.returnValue(of({ message: '', goals }));
    fixture.componentInstance.loadGoals();
    expect(fixture.componentInstance.goalsLoadError()).toBeFalse();
    expect(fixture.componentInstance.focusMinutesTarget()).toBe(90);
  });
  it('loads, validates, saves and retries integration settings without exposing a saved API key', () => {
    const component = TestBed.createComponent(SettingsComponent).componentInstance;
    component.ngOnInit();
    expect(component.integration()?.configured).toBeFalse();
    component.saveSettings();
    expect(user.updateHabiticaSettings).not.toHaveBeenCalled();
    component.updateUserId({ target: { value: 'owner-id' } } as unknown as Event);
    component.updateApiKey({ target: { value: 'private-key' } } as unknown as Event);
    expect(component.isValid()).toBeTrue();
    const pending = new Subject<any>();
    user.updateHabiticaSettings.and.returnValue(pending);
    component.saveSettings();
    component.saveSettings();
    expect(user.updateHabiticaSettings).toHaveBeenCalledTimes(1);
    pending.next({
      integration: { configured: true, state: 'connected', habiticaUserId: 'owner-id' },
    });
    pending.complete();
    expect(component.saveStatus()).toBe('success');
    expect(component.habiticaApiKey()).toBe('');
    for (const error of [{ error: { error: 'Provider rejected the key' } }, {}]) {
      component.habiticaApiKey.set('private-key');
      user.updateHabiticaSettings.and.returnValue(throwError(() => error));
      component.saveSettings();
      expect(component.saveStatus()).toBe('error');
      expect(component.isSaving()).toBeFalse();
    }
    expect(component.integrationError()).toContain('Poprzednia konfiguracja');
    const loading = new Subject<any>();
    user.getHabiticaSettings.and.returnValue(loading);
    component.loadIntegration();
    const calls = user.getHabiticaSettings.calls.count();
    component.loadIntegration();
    component.saveSettings();
    expect(user.getHabiticaSettings.calls.count()).toBe(calls);
    loading.next({
      integration: { configured: true, state: 'connected', habiticaUserId: 'stored-id' },
    });
    loading.complete();
    expect(component.habiticaUserId()).toBe('stored-id');
    for (const status of [401, 503]) {
      user.getHabiticaSettings.and.returnValue(throwError(() => ({ status })));
      component.loadIntegration();
      expect(component.integrationLoading()).toBeFalse();
      expect(component.integrationError()).toContain(
        status === 401 ? 'Sesja wygasła' : 'Nie udało się sprawdzić',
      );
    }
  });
  it('resets account-specific drafts and cancels delayed writes when the account changes', () => {
    const component = TestBed.createComponent(SettingsComponent).componentInstance;
    component.ngOnInit();
    component.habiticaUserId.set('old');
    component.habiticaApiKey.set('old-key');
    const pending = new Subject<any>();
    user.updateHabiticaSettings.and.returnValue(pending);
    component.saveSettings();
    (TestBed.inject(ProductivityService).accountChanged$ as Subject<void>).next();
    expect(component.habiticaApiKey()).toBe('');
    expect(component.isSaving()).toBeFalse();
    expect(component.saveStatus()).toBe('idle');
    pending.next({ integration: { configured: true, state: 'connected', habiticaUserId: 'old' } });
    expect(component.integration()?.configured).toBeFalse();
  });
  it('parses and clears all goal inputs, blocks invalid or concurrent writes and recovers from errors', () => {
    const component = TestBed.createComponent(SettingsComponent).componentInstance;
    const event = (value: string) => ({ target: { value } }) as unknown as Event;
    component.updateDailyTarget(event(' 3 '));
    component.updateTodoTarget(event('4'));
    component.updateFocusMinutesTarget(event('25'));
    component.updateConsistencyDaysTarget(event('7'));
    expect(component.dailyTarget()).toBe(3);
    expect(component.todoTarget()).toBe(4);
    expect(component.consistencyDaysTarget()).toBe(7);
    for (const value of ['0', '-1', '1.5', 'invalid']) {
      component.updateDailyTarget(event(value));
      component.saveGoals();
    }
    expect(user.updateProductivityGoals).not.toHaveBeenCalled();
    component.updateDailyTarget(event(''));
    expect(component.dailyTarget()).toBeNull();
    component.isLoadingGoals.set(true);
    component.saveGoals();
    component.isLoadingGoals.set(false);
    component.isSavingGoals.set(true);
    component.saveGoals();
    component.isSavingGoals.set(false);
    expect(user.updateProductivityGoals).not.toHaveBeenCalled();
    user.updateProductivityGoals.and.returnValue(throwError(() => new Error('offline')));
    spyOn(console, 'error');
    component.saveGoals();
    expect(component.goalsStatus()).toBe('error');
    expect(component.isSavingGoals()).toBeFalse();
    user.getProductivityGoals.and.returnValue(of({ message: '', goals: undefined as any }));
    component.loadGoals();
    expect(component.focusMinutesTarget()).toBe(25);
    user.getProductivityGoals.and.returnValue(of({ message: '', goals: {} as any }));
    component.loadGoals();
    expect(component.dailyTarget()).toBeNull();
    expect(component.todoTarget()).toBeNull();
    expect(component.focusMinutesTarget()).toBeNull();
    expect(component.consistencyDaysTarget()).toBeNull();
  });
});
