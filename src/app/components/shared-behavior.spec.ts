import { TestBed } from '@angular/core/testing';
import { TableComponent } from './table/table.component';
import { TaskPreviewComponent } from './task-preview/task-preview.component';
import { TasksListDashComponent } from './tasks-list-dash/tasks-list-dash.component';
import { CompletionLevel } from './dashboard-widgets/completion-level/completion-level.component';
import { NotionPage } from '../models/notion-page.model';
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
  it('resolves nested table cells safely and emits distinct row and action events', () => {
    const fixture = TestBed.createComponent(TableComponent);
    fixture.componentRef.setInput('data', []);
    fixture.componentRef.setInput('columns', []);
    const component = fixture.componentInstance;
    expect(component.containerClass()).toBe('theme-container theme-habitica');
    fixture.componentRef.setInput('theme', 'notion');
    expect(component.containerClass()).toBe('theme-container theme-notion');
    expect(component.getCellValue({ parent: { name: 'Task' } }, 'parent.name')).toBe('Task');
    expect(component.getCellValue({ parent: null }, 'parent.name')).toBeNull();
    expect(component.getCellValue({}, '')).toBeNull();
    expect(component.getCellValue('Task', 'ignored', (value) => value)).toBe('Task');
    const item = { id: 'one' };
    let selected: unknown;
    component.rowClick.subscribe((value) => (selected = value));
    component.onRowClick(item);
    expect(selected).toBe(item);
    const event = new MouseEvent('click');
    spyOn(event, 'stopPropagation');
    const action = jasmine.createSpy('action');
    component.onColumnActionClick(event, item, { field: 'id', header: 'Id', type: 'text', action });
    expect(action).toHaveBeenCalledOnceWith(item);
    expect(event.stopPropagation).toHaveBeenCalled();
    component.onColumnActionClick(event, item, { field: 'id', header: 'Id', type: 'text' });
  });

  it('supports both priority colors and derives completion from input values', () => {
    const list = TestBed.createComponent(TasksListDashComponent);
    list.componentRef.setInput('taskCounter', '2');
    expect(list.componentInstance.getColor('high')).toBe('red');
    expect(list.componentInstance.getColor('low')).toBe('green');
    const level = TestBed.createComponent(CompletionLevel);
    level.componentRef.setInput('max', 10);
    level.componentRef.setInput('value', 3);
    expect(level.componentInstance.valueGraph()).toBe(0.3);
    level.componentRef.setInput('value', 10);
    expect(level.componentInstance.valueGraph()).toBe(1);
  });

  it('previews incomplete Notion records and both supported property languages', () => {
    const component = TestBed.createComponent(TaskPreviewComponent).componentInstance;
    expect(component.taskName()).toBe('Untitled task');
    expect(component.taskStatus()).toBe('Unknown');
    expect(component.taskPriority()).toBe('No priority');
    expect(component.taskDescription()).toBe('No description available.');
    for (const properties of [
      undefined,
      {},
      { Name: {} },
      { Name: { title: [] }, Status: {}, Priority: {}, Description: {} },
      {
        Name: { title: [{}] },
        Status: { status: {} },
        Priority: { select: {} },
        Description: { rich_text: [{}] },
      },
    ]) {
      component.showDialog({ properties } as unknown as NotionPage);
      expect(component.visible).toBeTrue();
      expect(component.taskName()).toBe('Untitled task');
      expect(component.taskStatus()).toBe('Unknown');
      expect(component.taskPriority()).toBe('No priority');
      expect(component.taskDescription()).toBe('No description available.');
    }
    component.showDialog({
      properties: {
        Name: { title: [{ plain_text: 'Task' }] },
        Status: { status: { name: 'Done' } },
        Priority: { select: { name: 'High' } },
        Description: { rich_text: [{ plain_text: 'Text' }] },
      },
    } as unknown as NotionPage);
    expect(component.taskName()).toBe('Task');
    expect(component.taskStatus()).toBe('Done');
    expect(component.taskPriority()).toBe('High');
    expect(component.taskDescription()).toBe('Text');
    component.showDialog({
      properties: {
        Priorytet: { select: { name: 'Ważne' } },
        Opis: { rich_text: [{ plain_text: 'Opis' }] },
      },
    } as unknown as NotionPage);
    expect(component.taskPriority()).toBe('Ważne');
    expect(component.taskDescription()).toBe('Opis');
    for (const properties of [
      { Priorytet: {}, Opis: {} },
      { Priorytet: { select: {} }, Opis: { rich_text: [] } },
      { Opis: { rich_text: [{}] } },
    ]) {
      component.showDialog({ properties } as unknown as NotionPage);
      expect(component.taskPriority()).toBe('No priority');
      expect(component.taskDescription()).toBe('No description available.');
    }
  });
});
