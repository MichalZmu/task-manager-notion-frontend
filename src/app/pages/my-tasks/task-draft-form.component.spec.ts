import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TaskDraftFormComponent } from './task-draft-form.component';

@Component({
  imports: [TaskDraftFormComponent],
  template: `
    <app-task-draft-form
      fieldId="draft-title"
      label="Tytuł zadania"
      placeholder="np. Zarezerwuj termin"
      [maxLength]="300"
      [inline]="inline()"
      [busy]="busy()"
      [(draft)]="draft"
      (submitted)="saved = draft()"
      (cancelled)="draft.set('')"
    />
  `,
})
class DraftFormHost {
  readonly draft = signal('');
  readonly busy = signal(false);
  readonly inline = signal(false);
  saved = '';
}

describe('TaskDraftFormComponent', () => {
  it('keeps the inline form within a narrow and wide container', () => {
    const fixture = TestBed.createComponent(DraftFormHost);
    fixture.componentInstance.inline.set(true);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const form = host.querySelector('form')!;
    host.style.display = 'block';

    for (const width of [296, 768]) {
      host.style.width = `${width}px`;
      expect(form.clientWidth).toBeLessThanOrEqual(width);
      expect(form.scrollWidth).toBeLessThanOrEqual(form.clientWidth);
    }
  });

  it('focuses the field, shares its draft and emits native form actions', async () => {
    const fixture = TestBed.createComponent(DraftFormHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const input = host.querySelector('input')!;
    const submit = host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const cancel = host.querySelector<HTMLButtonElement>('button[type="button"]')!;
    expect(document.activeElement).toBe(input);
    expect(submit.disabled).toBeTrue();

    input.value = 'Nowe zadanie';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.draft()).toBe('Nowe zadanie');
    submit.click();
    expect(fixture.componentInstance.saved).toBe('Nowe zadanie');

    fixture.componentInstance.busy.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(input.disabled).toBeTrue();
    expect(submit.disabled).toBeTrue();
    expect(cancel.disabled).toBeTrue();

    fixture.componentInstance.busy.set(false);
    fixture.detectChanges();
    cancel.click();
    expect(fixture.componentInstance.draft()).toBe('');
  });
});
