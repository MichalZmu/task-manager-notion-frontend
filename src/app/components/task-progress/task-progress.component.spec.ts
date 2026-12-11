import { Component, input } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TaskResumptionComponent } from '../task-resumption/task-resumption.component';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { TaskProgressComponent } from './task-progress.component';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { ProgressEntry, ProgressPage } from '../../models/task-progress.model';
import { environment } from '../../../environments/environment';
import { warsawDate } from '../../utils/habitica-date';

@Component({ selector: 'app-task-resumption', template: '' })
class ResumptionStub {
  readonly taskId = input.required<string>();
  readonly revision = input(0);
}

describe('Task progress journal', () => {
  let fixture: ComponentFixture<TaskProgressComponent>;
  let http: HttpTestingController;
  let token: string;
  let authChanges: Subject<void>;
  let integrationChanges: Subject<void>;
  const taskId = 'e98ef1ab-8f68-4d30-83c5-a0c325a6f843';
  const url = `${environment.apiUrl}/api/habitica/tasks/${taskId}/progress`;
  const first: ProgressEntry = {
    id: 'first',
    workDate: '2026-09-01',
    description: 'Dodano logowanie',
    durationMinutes: null,
    createdAt: '2026-09-02T10:00:00.000Z',
    updatedAt: '2026-09-02T10:00:00.000Z',
  };
  const page = (entries = [first], nextCursor: string | null = null): ProgressPage => ({
    task: { id: taskId, name: 'Duże zadanie', completed: false },
    entries,
    nextCursor,
  });
  const read = () => {
    const requests = http.match((request) => request.url === url && request.method === 'GET');
    const active = requests.filter((request) => !request.cancelled);
    expect(active.length).toBe(1);
    return active[0];
  };
  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    token = 'account-one';
    authChanges = new Subject();
    integrationChanges = new Subject();
    await TestBed.configureTestingModule({
      imports: [TaskProgressComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            authChanges$: authChanges,
            getToken: () => token,
            logout: () => {
              token = '';
              authChanges.next();
            },
          },
        },
        { provide: UserService, useValue: { integrationChanges$: integrationChanges } },
      ],
    })
      .overrideComponent(TaskProgressComponent, {
        remove: { imports: [TaskResumptionComponent] },
        add: { imports: [ResumptionStub] },
      })
      .compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TaskProgressComponent);
    fixture.componentRef.setInput('taskId', taskId);
    fixture.componentRef.setInput('full', true);
    fixture.detectChanges();
  });
  afterEach(() => http.verify());
  it('confirms removal from either event target and closes a deleted entry editor', () => {
    read().flush(page());
    const c = fixture.componentInstance;
    const confirmation = (c as any).confirmation;
    const confirm = spyOn(confirmation, 'confirm');
    c.store.pending.set(true);
    c.confirmRemove(new Event('click'), first);
    expect(confirm).not.toHaveBeenCalled();
    c.store.pending.set(false);
    c.confirmRemove({ currentTarget: null, target: document.body } as any, first);
    expect((confirm.calls.mostRecent().args[0] as any).target).toBe(document.body);
    c.confirmRemove(new Event('click'), first);
    expect((confirm.calls.mostRecent().args[0] as any).target).toBeUndefined();
    c.edit(first);
    c.remove(first.id);
    http.expectOne((r) => r.method === 'DELETE').flush({ id: first.id });
    read().flush(page([]));
    expect(c.editing()).toBeUndefined();
  });

  it('resets cached entries when another tab changes storage and skips hidden refreshes', () => {
    read().flush(page());
    window.dispatchEvent(new Event('storage'));
    expect(fixture.componentInstance.store.entries()).toEqual([]);
    read().flush(page());
    const hidden = spyOnProperty(document, 'hidden', 'get').and.returnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectNone((r) => r.url === url);
    hidden.and.returnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    read().flush(page());
  });

  it('merges a day split over API pages and never duplicates an entry', () => {
    read().flush(page([first], 'next'));
    fixture.detectChanges();
    fixture.componentInstance.store.loadMore();
    const more = read();
    expect(more.request.params.get('cursor')).toBe('next');
    more.flush(
      page([first, { ...first, id: 'second', description: 'Obsługa błędów', durationMinutes: 45 }]),
    );
    fixture.detectChanges();
    expect(fixture.componentInstance.groups().length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.day-card').length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.day-entries > li').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('45 min');
  });

  it('keeps the draft on failure and retries the same creation operation', async () => {
    read().flush(page([]));
    fixture.componentInstance.edit(null);
    await render();
    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Nowy krok';
    textarea.dispatchEvent(new Event('input'));
    await render();
    const submit = () =>
      fixture.nativeElement
        .querySelector('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    submit();
    const failed = http.expectOne((request) => request.url === url && request.method === 'POST');
    const operation = failed.request.body.operationId;
    expect(failed.request.body.durationMinutes).toBeNull();
    expect(failed.request.body.workDate).toBe(warsawDate());
    failed.flush({ error: 'Brak połączenia' }, { status: 503, statusText: 'Unavailable' });
    await render();
    expect(fixture.nativeElement.querySelector('textarea').value).toBe('Nowy krok');
    submit();
    const retried = http.expectOne((request) => request.url === url && request.method === 'POST');
    expect(retried.request.body.operationId).toBe(operation);
    retried.flush({ entry: { ...first, description: 'Nowy krok' } });
    read().flush(page([{ ...first, description: 'Nowy krok' }]));
    await render();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Nowy krok');
    const summary = fixture.debugElement.query(By.directive(ResumptionStub))
      .componentInstance as ResumptionStub;
    expect(summary.taskId()).toBe(taskId);
    expect(summary.revision()).toBe(
      fixture.componentInstance.store.contextRevision() +
        fixture.componentInstance.store.entriesRevision(),
    );
    expect(fixture.componentInstance.store.entriesRevision()).toBe(1);
  });

  it('edits the date and clears optional time using the same form', async () => {
    const timed = { ...first, durationMinutes: 90 };
    read().flush(page([timed]));
    fixture.componentInstance.edit(timed);
    await render();
    const date = fixture.nativeElement.querySelector('#progress-work-date') as HTMLInputElement;
    const duration = fixture.nativeElement.querySelector('[name="duration"]') as HTMLInputElement;
    expect(date.readOnly).toBeTrue();
    expect(date.value).toBe('01.09.2026');
    date.click();
    await render();
    (document.querySelector('.p-datepicker-prev-button') as HTMLButtonElement).click();
    await render();
    const day = document.querySelector<HTMLElement>('.p-datepicker-day[data-date="2026-7-1"]');
    expect(day).not.toBeNull();
    day!.click();
    duration.value = '';
    duration.dispatchEvent(new Event('input'));
    await render();
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const update = http.expectOne(
      (request) => request.url === `${url}/first` && request.method === 'PUT',
    );
    expect(update.request.body.workDate).toBe('2026-08-01');
    expect(update.request.body.durationMinutes).toBeNull();
    update.flush({ entry: { ...first, workDate: '2026-08-01' } });
    // The saved day can fall before the newest page, but stays visible on the timeline.
    read().flush(
      page(
        Array.from({ length: 20 }, (_, i) => ({ ...first, id: `newer-${i}` })),
        'older-page',
      ),
    );
    await render();
    expect(fixture.componentInstance.groups()[0].date).toBe('2026-08-01');
  });

  it('removes only the selected entry and reloads the remaining day', () => {
    const second = { ...first, id: 'second', description: 'Drugi krok' };
    read().flush(page([first, second]));
    fixture.componentInstance.remove(first.id);
    http
      .expectOne((request) => request.url === `${url}/first` && request.method === 'DELETE')
      .flush({ id: first.id });
    read().flush(page([second]));
    fixture.detectChanges();
    expect(fixture.componentInstance.groups()[0].entries.map((entry) => entry.id)).toEqual([
      'second',
    ]);
  });

  it('confirms deletion in an overlay and supports cancellation before deleting the selected entry', async () => {
    const second = { ...first, id: 'second', description: 'Drugi krok' };
    read().flush(page([first, second]));
    await render();
    const remove = fixture.nativeElement.querySelector(
      'button[aria-label="Usuń wpis: Drugi krok"]',
    ) as HTMLButtonElement;
    remove.click();
    await render();
    http.expectNone((request) => request.method === 'DELETE');
    expect(fixture.nativeElement.querySelector('.day-card [role="alertdialog"]')).toBeNull();
    const popup = document.querySelector('.p-confirmpopup')!;
    expect(popup.textContent).toContain('Usunąć ten wpis?');
    (popup.querySelector('.p-confirmpopup-reject-button button') as HTMLButtonElement).click();
    await render();
    http.expectNone((request) => request.method === 'DELETE');
    remove.click();
    await render();
    (document.querySelector('.p-confirmpopup-accept-button button') as HTMLButtonElement).click();
    http
      .expectOne((request) => request.url === `${url}/second` && request.method === 'DELETE')
      .flush({ id: second.id });
    read().flush(page([first]));
    await render();
    expect(fixture.componentInstance.store.entries().map((entry) => entry.id)).toEqual([first.id]);
  });

  it('cancels stale reads and clears drafts when integration changes without a new token', async () => {
    const previous = read();
    integrationChanges.next();
    expect(previous.cancelled).toBeTrue();
    read().flush(page());
    fixture.componentInstance.edit(null);
    await render();
    integrationChanges.next();
    await render();
    expect(fixture.componentInstance.editing()).toBeUndefined();
    expect(fixture.componentInstance.store.entries()).toEqual([]);
    const refreshed = read();
    expect(refreshed.request.headers.get('Authorization')).toBe('Bearer account-one');
    token = 'account-two';
    authChanges.next();
    expect(refreshed.cancelled).toBeTrue();
    read().flush(page([]));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain(first.description);
  });

  it('distinguishes provider failure from a removed task and clears inaccessible history', () => {
    read().flush(page());
    fixture.componentInstance.store.refresh();
    read().flush(
      { code: 'INTEGRATION_ERROR', error: 'Sprawdź połączenie' },
      { status: 502, statusText: 'Provider failure' },
    );
    fixture.detectChanges();
    expect(fixture.componentInstance.store.unavailable()).toBeFalse();
    expect(fixture.nativeElement.querySelector('.timeline')).toBeNull();
    fixture.componentInstance.store.refresh();
    read().flush(
      { code: 'TASK_UNAVAILABLE', error: 'Zadanie usunięte' },
      { status: 404, statusText: 'Not found' },
    );
    fixture.detectChanges();
    expect(fixture.componentInstance.store.entries()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.add-progress')).toBeNull();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});
