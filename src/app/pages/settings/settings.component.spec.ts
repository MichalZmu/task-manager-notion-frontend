import { provideHttpClient } from '@angular/common/http';
import { GoogleAuthService } from '../../services/google-auth.service';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { SettingsComponent } from './settings.component';
import { ProductivityService } from '../../services/productivity.service';
import { UserService } from '../../services/user.service';

describe('Productivity goal settings', () => {
  const goals = { dailyTarget: 3, todoTarget: 5, focusMinutesTarget: 90, consistencyDaysTarget: 5 };
  let user: jasmine.SpyObj<UserService>;
  beforeEach(() => {
    user = jasmine.createSpyObj('UserService', [
      'getProductivityGoals',
      'updateProductivityGoals',
      'getHabiticaSettings',
    ]);
    user.getHabiticaSettings.and.returnValue(
      of({ integration: { configured: false, state: 'missing' } }),
    );
    user.getProductivityGoals.and.returnValue(of({ message: '', goals }));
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
});
