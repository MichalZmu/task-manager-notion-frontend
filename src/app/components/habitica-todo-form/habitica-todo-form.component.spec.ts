import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { HabiticaTodoFormComponent } from './habitica-todo-form.component';
import { HabiticaTodoInput } from '../../models/habitica.model';

describe('Habitica To Do drafts', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
    const fixture = TestBed.createComponent(HabiticaTodoFormComponent);
    return { fixture, component: fixture.componentInstance as any };
  }

  it('orders and removes checklist rows, bounds moves and clears optional deadlines', () => {
    const { fixture, component } = setup();
    component.addItem();
    component.addItem();
    component.checklist.at(0).controls.text.setValue('First');
    component.checklist.at(1).controls.text.setValue('Second');
    component.moveItem(0, -1);
    component.moveItem(1, 1);
    expect(component.checklist.at(0).value.text).toBe('First');
    component.moveItem(1, -1);
    expect(component.checklist.at(0).value.text).toBe('Second');
    component.removeItem(1);
    expect(component.checklist.length).toBe(1);
    component.form.controls.date.setValue('2026-11-23');
    component.clearDate();
    expect(component.form.controls.date.value).toBe('');
    expect(component.form.dirty).toBeTrue();
    fixture.detectChanges();
  });

  it('confirms dirty drafts, respects saving and Escape, and restores the editing state', () => {
    const { fixture, component } = setup();
    let closed = 0;
    component.close.subscribe(() => closed++);
    component.requestClose();
    expect(closed).toBe(1);
    fixture.componentRef.setInput('saving', true);
    component.requestClose();
    expect(closed).toBe(1);
    fixture.componentRef.setInput('saving', false);
    component.form.markAsDirty();
    component.requestClose();
    expect(component.confirmDiscard()).toBeTrue();
    fixture.detectChanges();
    component.requestClose();
    expect(closed).toBe(1);
    const prevented = new Event('keydown', { cancelable: true });
    prevented.preventDefault();
    component.onEscape(prevented);
    expect(component.confirmDiscard()).toBeTrue();
    component.onEscape(new Event('keydown'));
    expect(component.confirmDiscard()).toBeFalse();
    fixture.detectChanges();
    component.onEscape(new Event('keydown'));
    expect(component.confirmDiscard()).toBeTrue();
    component.returnToForm();
    fixture.detectChanges();
    expect(component.confirmDiscard()).toBeFalse();
  });

  it('sends only confirmed available options and meaningful fields, preserving original notes', () => {
    const { fixture, component } = setup();
    const saved: HabiticaTodoInput[] = [];
    component.save.subscribe((value: HabiticaTodoInput) => saved.push(value));
    component.form.controls.text.setValue('Task');
    component.submit();
    expect(saved).toEqual([]);
    fixture.componentRef.setInput('options', {
      tags: [{ id: 'allowed', name: 'Allowed' }],
      canSetAttribute: true,
      canSetAlias: true,
    });
    for (const key of ['saving', 'optionsLoading']) {
      fixture.componentRef.setInput(key, true);
      component.submit();
      fixture.componentRef.setInput(key, false);
    }
    component.form.controls.text.setValue('   ');
    component.submit();
    component.form.controls.text.setValue('');
    component.submit();
    component.form.controls.text.setValue(' Task ');
    component.confirmDiscard.set(true);
    component.submit();
    component.confirmDiscard.set(false);
    expect(saved).toEqual([]);
    component.submit();
    expect(saved).toEqual([{ text: 'Task', priority: 1 }]);
    component.form.patchValue({
      notes: ' original notes ',
      date: '2026-11-23',
      tags: ['allowed', 'removed'],
      attribute: 'int',
      alias: ' alias ',
    });
    component.addItem();
    component.checklist.at(0).patchValue({ text: ' First ', completed: true });
    component.addItem();
    component.submit();
    expect(saved[1]).toEqual({
      text: 'Task',
      priority: 1,
      notes: ' original notes ',
      date: '2026-11-23',
      tags: ['allowed'],
      attribute: 'int',
      alias: 'alias',
      checklist: [{ text: 'First', completed: true }],
    });
    fixture.componentRef.setInput('options', {
      tags: [],
      canSetAttribute: false,
      canSetAlias: false,
    });
    component.form.controls.tags.setValue(null);
    component.submit();
    expect(saved[2].attribute).toBeUndefined();
    expect(saved[2].alias).toBeUndefined();
    expect(saved[2].tags).toBeUndefined();
    fixture.detectChanges();
  });
});
