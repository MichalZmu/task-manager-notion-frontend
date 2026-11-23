import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { NotionTasksComponent } from './notion-tasks.component';
import { NotionTasksListComponent } from '../../components/notion-tasks-list/notion-tasks-list.component';
import { TaskPreviewComponent } from '../../components/task-preview/task-preview.component';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { NotionPage } from '../../models/notion-page.model';

const task = (name: string, status: string, priority: string): NotionPage =>
  ({
    id: name,
    properties: {
      Name: { title: [{ plain_text: name }] },
      Status: { status: { name: status } },
      Priority: { select: { name: priority } },
      'Last edited time': { last_edited_time: '2026-11-23T10:00:00Z' },
    },
  }) as unknown as NotionPage;

describe('Notion views', () => {
  it('filters by title, status and every supported important-priority alias and opens a preview', () => {
    const rows = [
      task('Alpha', 'In progress', 'Important'),
      task('Beta', 'Done', 'low'),
      task('Gamma', 'To Do', 'high'),
      task('Delta', 'To Do', 'pilne'),
      task('Epsilon', 'To Do', 'wazne'),
      { id: 'empty' } as NotionPage,
      {
        id: 'polish',
        properties: { Priorytet: { select: { name: 'high' } } },
      } as unknown as NotionPage,
    ];
    const source = new Subject<NotionPage[] | undefined>();
    TestBed.configureTestingModule({
      providers: [{ provide: NotionTasksService, useValue: { getTasks: () => source } }],
    });
    const fixture = TestBed.createComponent(NotionTasksComponent),
      component = fixture.componentInstance;
    expect(component.tasksState().loading).toBeTrue();
    source.next(rows);
    expect(component.filteredTasks().map((item) => item.id)).toEqual(['Alpha']);
    component.setStatusFilter('all');
    component.setPriorityFilter('important');
    expect(component.filteredTasks().map((item) => item.id)).toEqual([
      'Alpha',
      'Gamma',
      'Delta',
      'Epsilon',
      'polish',
    ]);
    expect(component.spotlightTasks().map((item) => item.id)).toEqual([
      'Alpha',
      'Gamma',
      'Delta',
      'Epsilon',
    ]);
    component.setPriorityFilter('other');
    expect(component.filteredTasks().map((item) => item.id)).toEqual(['Beta', 'empty']);
    component.setPriorityFilter('all');
    component.updateQuery({ target: { value: ' alpha ' } } as unknown as Event);
    expect(component.filteredTasks().length).toBe(1);
    component.query.set('done');
    expect(component.filteredTasks()[0].id).toBe('Beta');
    component.query.set('not present');
    expect(component.filteredTasks()).toEqual([]);
    const empty = {
      properties: {
        Name: { title: [{}] },
        Status: { status: {} },
        Priority: { select: {} },
        Priorytet: { select: {} },
      },
    } as unknown as NotionPage;
    expect(component.columns[0].resolve!(empty)).toBe('Untitled task');
    expect(component.columns[1].resolve!(empty)).toBe('Unknown');
    expect(component.columns[2].resolve!(empty)).toBe('No priority');
    fixture.detectChanges();
    const preview = fixture.debugElement.children.find(
      (child) => child.componentInstance instanceof TaskPreviewComponent,
    )?.componentInstance;
    const dialog = component.dialog();
    expect(dialog).toBeDefined();
    component.openTask(rows[0]);
    expect(dialog.task()).toBe(rows[0]);
    expect(preview || dialog).toBeTruthy();
    source.next(undefined);
    expect(component.tasksState().data).toEqual([]);
  });

  it('exposes provider errors rather than fabricated tasks', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: NotionTasksService,
          useValue: { getTasks: () => throwError(() => new Error('offline')) },
        },
      ],
    });
    const component = TestBed.createComponent(NotionTasksComponent).componentInstance;
    expect(component.tasksState()).toEqual({
      data: [],
      loading: false,
      error: 'Blad pobierania taskow.',
    });
  });

  it('loads list inputs and forwards preview requests while preserving empty or failed states', () => {
    const getTasks = jasmine.createSpy('getTasks').and.returnValue(of(undefined));
    TestBed.configureTestingModule({
      providers: [{ provide: NotionTasksService, useValue: { getTasks } }],
    });
    const fixture = TestBed.createComponent(NotionTasksListComponent),
      component = fixture.componentInstance;
    fixture.componentRef.setInput('statuses', ['Done']);
    fixture.componentRef.setInput('priorities', ['high']);
    component.ngOnInit();
    expect(getTasks).toHaveBeenCalledWith(['Done'], ['high'], []);
    expect(component.isLoading).toBeFalse();
    expect(component.tasks).toEqual([]);
    const rows = [task('Task', 'Done', 'high')];
    getTasks.and.returnValue(of(rows));
    component.ngOnInit();
    expect(component.tasks).toEqual(rows);
    fixture.detectChanges();
    component.showDialog(rows[0]);
    expect(component.dialog().task()).toBe(rows[0]);
    getTasks.and.returnValue(throwError(() => new Error('offline')));
    component.ngOnInit();
    expect(component.errorMessage).toBe('Failed to load tasks');
  });
});
