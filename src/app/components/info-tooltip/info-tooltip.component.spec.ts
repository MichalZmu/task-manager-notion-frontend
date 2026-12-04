import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';
import MyPreset from '../../../assets/scss/myPreset';
import { InfoTooltipComponent } from './info-tooltip.component';

@Component({
  imports: [InfoTooltipComponent],
  template: `<form
    (submit)="submitted = true; $event.preventDefault()"
    (keydown.escape)="escaped = true"
  >
    <input aria-label="Czas" aria-describedby="duration-help" />
    <app-info-tooltip
      label="Informacje o czasie"
      text="Czas dotyczy tego wpisu."
      descriptionId="duration-help"
    />
  </form>`,
})
class TooltipHost {
  submitted = false;
  escaped = false;
}

describe('InfoTooltipComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideNoopAnimations(), providePrimeNG({ theme: { preset: MyPreset } })],
    }),
  );

  it('shows help on keyboard focus and consumes Escape before the parent dialog can close', async () => {
    const fixture = TestBed.createComponent(TooltipHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    button.dispatchEvent(new FocusEvent('focus'));
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain(
      'Czas dotyczy tego wpisu.',
    );
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    expect(fixture.componentInstance.escaped).toBeFalse();
    expect(fixture.nativeElement.querySelector('#duration-help').hidden).toBeTrue();
  });

  it('opens on hover and click without submitting its form', async () => {
    const fixture = TestBed.createComponent(TooltipHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    button.dispatchEvent(new MouseEvent('mouseenter'));
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain(
      'Czas dotyczy tego wpisu.',
    );
    button.dispatchEvent(new MouseEvent('mouseleave'));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    button.click();
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain(
      'Czas dotyczy tego wpisu.',
    );
    expect(fixture.componentInstance.submitted).toBeFalse();
  });
});
