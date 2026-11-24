import { TestBed } from '@angular/core/testing';
import { TaskArchiveComponent } from './task-archive.component';

describe('Archive restoration choices', () => {
  it('restores to an existing previous column or asks for another destination', () => {
    const fixture = TestBed.createComponent(TaskArchiveComponent);
    fixture.componentRef.setInput('cards', [
      { id: 'previous', title: 'Previous', archivedAt: '2026-11-23', previousColumnId: 'todo' },
      { id: 'missing', title: 'Missing', archivedAt: '2026-11-23', previousColumnId: null },
    ]);
    fixture.componentRef.setInput('columns', [{ id: 'todo', name: 'To do' }]);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component.columnNames().get('todo')).toBe('To do');
    const restored: unknown[] = [];
    component.restore.subscribe((value) => restored.push(value));
    const host: HTMLElement = fixture.nativeElement;
    host.querySelector<HTMLButtonElement>('.archive-card button')!.click();
    const select = host.querySelector<HTMLSelectElement>('select')!;
    expect(select.labels?.[0]?.textContent?.trim()).toBe('Kolumna docelowa');
    expect(select.checkValidity()).toBeFalse();
    host.querySelector<HTMLFormElement>('form')!.requestSubmit();
    expect(restored).toEqual([{ id: 'previous' }]);
    select.value = 'todo';
    host.querySelector<HTMLFormElement>('form')!.requestSubmit();
    expect(restored).toEqual([{ id: 'previous' }, { id: 'missing', columnId: 'todo' }]);
    fixture.componentRef.setInput('columns', []);
    fixture.detectChanges();
    expect(host.textContent).toContain('Dodaj kolumnę');
    fixture.componentRef.setInput('cards', []);
    fixture.detectChanges();
    expect(host.textContent).toContain('Archiwum jest puste');
  });
});
