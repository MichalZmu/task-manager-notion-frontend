import { TestBed } from '@angular/core/testing';
import { CompletionLevel } from './dashboard-widgets/completion-level/completion-level.component';
import { TaskListComponent, TaskListItem } from './task-list/task-list.component';
import { TaskDetailsComponent } from './task-details/task-details.component';
import { ProgressEntryFormComponent } from './progress-entry-form/progress-entry-form.component';
import { ProgressTimelineComponent } from './progress-timeline/progress-timeline.component';
import { progressDurationLabel } from '../models/task-progress.model';

describe('Shared presentation behavior', () => {
  it('guards incomplete progress submissions and handles uncommon plural and duration forms', () => {
    const fixture = TestBed.createComponent(ProgressEntryFormComponent),
      form = fixture.componentInstance;
    fixture.componentRef.setInput('entry', { workDate: '', description: 'Draft' });
    fixture.detectChanges();
    expect(form.workDate).toBeNull();
    const save = spyOn(form.save, 'emit');
    form.submit();
    form.workDate = new Date();
    form.description = '';
    form.submit();
    form.description = 'Draft';
    fixture.componentRef.setInput('pending', true);
    form.submit();
    expect(save).not.toHaveBeenCalled();
    const timeline = TestBed.createComponent(ProgressTimelineComponent).componentInstance;
    expect(timeline.entryCount(112)).toBe('112 wpisów');
    expect(timeline.entryCount(122)).toBe('122 wpisy');
    expect(progressDurationLabel(45)).toBe('45 min');
    expect(progressDurationLabel(120)).toBe('2 godz.');
  });

  it('keeps confirmed task difficulty and blocks completion while either mutation is pending', () => {
    const list = TestBed.createComponent(TaskListComponent),
      c = list.componentInstance;
    const item = { id: 'task', completed: false } as TaskListItem;
    const complete = spyOn(c.complete, 'emit');
    expect(c.tagStyle('a').background).toBe('var(--bg-warning-soft)');
    c.requestCompletion({ ...item, completionDisabledReason: 'Unavailable' });
    list.componentRef.setInput('pendingIds', new Set(['task']));
    c.requestCompletion(item);
    list.componentRef.setInput('pendingIds', new Set());
    list.componentRef.setInput('difficultyPendingIds', new Set(['task']));
    c.requestCompletion(item);
    expect(complete).not.toHaveBeenCalled();
    const details = TestBed.createComponent(TaskDetailsComponent).componentInstance;
    expect(details.difficultyLabel(null)).toBe('Nie ustawiono');
    const select = document.createElement('select');
    select.innerHTML = '<option value="">None</option><option value="2">Medium</option>';
    select.value = '2';
    details.selectDifficulty({ target: select } as unknown as Event);
    expect(select.value).toBe('');
  });
  it('derives completion from input values', () => {
    const level = TestBed.createComponent(CompletionLevel);
    level.componentRef.setInput('max', 10);
    level.componentRef.setInput('value', 3);
    expect(level.componentInstance.valueGraph()).toBe(0.3);
    level.componentRef.setInput('value', 10);
    expect(level.componentInstance.valueGraph()).toBe(1);
  });
});
