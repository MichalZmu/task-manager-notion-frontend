import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormFieldComponent } from './form-field.component';

@Component({
  imports: [FormFieldComponent, FormsModule, ReactiveFormsModule],
  template: `
    <app-form-field
      #field
      controlId="name"
      label="Nazwa"
      helpText="Pomoc"
      helpLabel="Jak wpisać nazwę"
      hint="Wskazówka"
      error="Błąd"
    >
      <input id="name" [(ngModel)]="value" [attr.aria-describedby]="field.describedBy()" />
    </app-form-field>
    <app-form-field controlId="priority" label="Priorytet">
      <select id="priority" [(ngModel)]="priority" [ngModelOptions]="{ standalone: true }">
        @for (choice of choices; track choice.value) {
          <option [value]="choice.value">{{ choice.label }}</option>
        }
      </select>
    </app-form-field>
    <form [formGroup]="form">
      <fieldset [disabled]="fieldsetDisabled">
        <app-form-field controlId="difficulty" label="Trudność">
          <select id="difficulty" formControlName="difficulty" required>
            <option [ngValue]="null">Nie ustawiono</option>
            @for (choice of numericChoices; track choice.value) {
              <option [ngValue]="choice.value">{{ choice.label }}</option>
            }
          </select>
        </app-form-field>
      </fieldset>
    </form>
    <app-form-field
      #optionalField
      controlId="plain"
      label="Proste pole"
      [hint]="optionalHint"
      [error]="optionalError"
      [helpText]="optionalHelp"
    >
      <select id="plain" [attr.aria-describedby]="optionalField.describedBy()">
        <option value="">Puste</option>
      </select>
    </app-form-field>
  `,
})
class FormFieldHost {
  value = '';
  priority = 'high';
  choices: { value: string; label: string }[] = [];
  numericChoices = [
    { value: 1, label: 'Niski' },
    { value: 2, label: 'Średni' },
  ];
  fieldsetDisabled = false;
  form = new FormGroup({ difficulty: new FormControl<number | null>(null) });
  optionalHint?: string;
  optionalError?: string;
  optionalHelp?: string;
}

describe('FormFieldComponent', () => {
  it('renders the optional help, hint and error alongside the projected native control', () => {
    const fixture = TestBed.createComponent(FormFieldHost);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#name') as HTMLInputElement;
    expect(input.labels?.[0]?.textContent?.trim()).toBe('Nazwa');
    const field = fixture.nativeElement.querySelector('app-form-field') as HTMLElement;
    expect(field.querySelector('input')?.getAttribute('aria-describedby')).toBe(
      'name-help name-hint name-error',
    );
    expect(fixture.nativeElement.querySelector('#name-help')?.textContent).toBe('Pomoc');
    expect(fixture.nativeElement.querySelector('#name-hint')?.textContent).toBe('Wskazówka');
    expect(fixture.nativeElement.querySelector('#name-error')?.textContent).toBe('Błąd');
    expect(fixture.nativeElement.querySelector('app-info-tooltip')).not.toBeNull();
    input.value = 'Wartość';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.value).toBe('Wartość');
  });

  it('supports a native select without optional help or messages', () => {
    const fixture = TestBed.createComponent(FormFieldHost);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('#plain') as HTMLSelectElement;
    expect(select.labels?.[0]?.textContent?.trim()).toBe('Proste pole');
    expect(fixture.nativeElement.querySelector('#plain-help')).toBeNull();
    expect(fixture.nativeElement.querySelector('#plain-hint')).toBeNull();
    expect(fixture.nativeElement.querySelector('#plain-error')).toBeNull();
    expect(select.options.length).toBe(1);
    const styles = getComputedStyle(select);
    expect(styles.appearance).toBe('none');
    expect(styles.backgroundImage.match(/linear-gradient/g)?.length).toBe(2);
    expect(styles.backgroundPositionX).toBe('calc(100% - 18px), calc(100% - 12px)');
    expect(styles.paddingInlineEnd).toBe('40px');
    select.dir = 'rtl';
    expect(getComputedStyle(select).backgroundPositionX).toBe('12px, 18px');
  });

  it('updates described-by IDs as optional messages appear and disappear', () => {
    const fixture = TestBed.createComponent(FormFieldHost);
    fixture.detectChanges();
    const host = fixture.componentInstance;
    const select = fixture.nativeElement.querySelector('#plain') as HTMLSelectElement;
    expect(select.getAttribute('aria-describedby')).toBeNull();
    host.optionalHint = 'Pomoc';
    host.optionalError = 'Nieprawidłowe';
    host.optionalHelp = 'Więcej informacji';
    fixture.detectChanges();
    expect(select.getAttribute('aria-describedby')).toBe('plain-help plain-hint plain-error');
    host.optionalHint = undefined;
    host.optionalError = undefined;
    host.optionalHelp = undefined;
    fixture.detectChanges();
    expect(select.getAttribute('aria-describedby')).toBeNull();
  });

  it('keeps native ngModel values when options arrive later or change', async () => {
    const fixture = TestBed.createComponent(FormFieldHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const select = fixture.nativeElement.querySelector('#priority') as HTMLSelectElement;
    expect(select.options.length).toBe(0);
    fixture.componentInstance.choices = [{ value: 'high', label: 'Wysoki' }];
    fixture.detectChanges();
    await fixture.whenStable();
    expect(select.value).toBe('high');
    fixture.componentInstance.choices = [
      { value: '', label: 'Bez priorytetu' },
      { value: 'high', label: 'Bardzo ważne' },
    ];
    fixture.detectChanges();
    await fixture.whenStable();
    expect(select.value).toBe('high');
    expect(select.selectedOptions[0].textContent?.trim()).toBe('Bardzo ważne');
    select.value = '';
    select.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.priority).toBe('');
  });

  it('preserves numeric reactive forms, required validation, blur and disabled fieldsets', () => {
    const fixture = TestBed.createComponent(FormFieldHost);
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('#difficulty') as HTMLSelectElement;
    const control = fixture.componentInstance.form.controls.difficulty;
    expect(fixture.componentInstance.form.invalid).toBeTrue();
    expect(control.invalid).toBeTrue();
    control.setValue(1);
    fixture.detectChanges();
    expect(select.value).toBe(select.options[1].value);
    select.value = select.options[2].value;
    select.dispatchEvent(new Event('change'));
    select.dispatchEvent(new Event('blur'));
    expect(control.value).toBe(2);
    expect(control.touched).toBeTrue();
    fixture.componentInstance.fieldsetDisabled = true;
    fixture.detectChanges();
    expect(select.matches(':disabled')).toBeTrue();
    fixture.componentInstance.fieldsetDisabled = false;
    control.disable();
    fixture.detectChanges();
    expect(select.disabled).toBeTrue();
    control.enable();
    fixture.detectChanges();
    expect(select.matches(':disabled')).toBeFalse();
  });
});
