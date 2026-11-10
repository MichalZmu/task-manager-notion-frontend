import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import MyPreset from '../../../assets/scss/myPreset';
import { ButtonComponent } from './button.component';

@Component({
  imports: [ButtonComponent, RouterLink],
  template: `
    <a routerLink="/my-tasks" [appButton]="variant()">Tablica</a>
    <button appButton="text" type="button" iconOnly aria-label="Opcje">⋯</button>
    <button appButton="danger" type="button" disabled>Odrzuć</button>
    <button appButton="link" type="button">Szczegóły</button>
  `,
})
class ButtonHost {
  readonly variant = signal<'primary' | 'outlined'>('primary');
}

describe('ButtonComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        providePrimeNG({ theme: { preset: MyPreset, options: { darkModeSelector: false } } }),
      ],
    });
  });

  it('switches the appearance of a router link while keeping its href and decoration', () => {
    const fixture = TestBed.createComponent(ButtonHost);
    fixture.detectChanges();
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    link.style.transition = 'none';
    expect(link.getAttribute('href')).toBe('/my-tasks');
    expect(link.classList).toContain('p-button');
    expect(link.classList).not.toContain('p-button-outlined');
    expect(getComputedStyle(link).textDecorationLine).toBe('none');
    const primaryBackground = getComputedStyle(link).backgroundColor;

    fixture.componentInstance.variant.set('outlined');
    fixture.detectChanges();
    expect(link.classList).toContain('p-button-outlined');
    expect(getComputedStyle(link).textDecorationLine).toBe('none');
    expect(getComputedStyle(link).backgroundColor).not.toBe(primaryBackground);

    fixture.componentInstance.variant.set('primary');
    fixture.detectChanges();
    expect(link.classList).not.toContain('p-button-outlined');
  });

  it('renders text, danger and link variants on native buttons', () => {
    const fixture = TestBed.createComponent(ButtonHost);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const [icon, danger, link] = host.querySelectorAll('button');

    expect(icon.classList).toContain('p-button-text');
    expect(icon.getAttribute('aria-label')).toBe('Opcje');
    expect(icon.getBoundingClientRect().width).toBe(44);
    expect(icon.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(danger.classList).toContain('p-button-danger');
    expect(danger.disabled).toBeTrue();
    expect(getComputedStyle(link).textDecorationLine).toBe('underline');
  });
});
