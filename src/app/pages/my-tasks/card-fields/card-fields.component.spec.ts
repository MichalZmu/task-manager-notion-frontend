import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { CardFieldsComponent } from './card-fields.component';
import { MyTasksService, emptyCardPlanning } from '../../../services/my-tasks.service';
import { AuthService } from '../../../services/auth.service';

describe('Shared card planning fields', () => {
  const catalog = [
    {
      id: 'team',
      name: 'Team',
      tags: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
    },
  ];
  async function setup() {
    let token = 'owner';
    const events = new Subject<any>();
    const api = jasmine.createSpyObj('MyTasksService', ['getTagFields', 'changeTagFields']);
    api.fieldChanges$ = events;
    api.getTagFields.and.returnValue(of({ fields: catalog }));
    api.changeTagFields.and.returnValue(of({ fields: catalog }));
    const auth = { getToken: () => token, logout: jasmine.createSpy('logout') };
    TestBed.configureTestingModule({
      providers: [
        { provide: MyTasksService, useValue: api },
        { provide: AuthService, useValue: auth },
      ],
    }).overrideComponent(CardFieldsComponent, { set: { template: '' } });
    const fixture = TestBed.createComponent(CardFieldsComponent),
      component = fixture.componentInstance as any;
    fixture.componentRef.setInput('token', 'owner');
    fixture.componentRef.setInput('planning', emptyCardPlanning());
    component.planningChange.subscribe((planning: any) =>
      fixture.componentRef.setInput('planning', planning),
    );
    fixture.detectChanges();
    await Promise.resolve();
    return { fixture, component, api, events, auth, changeAccount: () => (token = 'other') };
  }

  it('updates dates, times, priorities, estimates and selections while preserving unrelated fields', async () => {
    const { fixture, component: c } = await setup();
    const validation: string[] = [];
    c.validationChange.subscribe((value: string) => validation.push(value));
    expect(c.loaded()).toBeTrue();
    expect(c.fields()).toEqual(catalog);
    c.date('2026-11-23');
    expect(c.planning().dueDate).toBe('2026-11-23');
    c.update({ dueTime: '10:00' });
    c.date('');
    expect(c.planning().dueTime).toBeNull();
    expect(c.planning().dueDate).toBeNull();
    for (const priority of ['low', 'medium', 'high', '']) {
      c.priority(priority);
      expect(c.planning().priority).toBe(priority || null);
    }
    c.priority('invalid');
    expect(c.planning().priority).toBeNull();
    c.estimate('bad');
    expect(validation.at(-1)).toContain('Wpisz czas');
    c.estimate('1h 30min');
    expect(c.planning().estimateMinutes).toBe(90);
    expect(c.estimateValue()).toBe('1h 30min');
    c.estimate('');
    expect(c.planning().estimateMinutes).toBeNull();
    expect(validation.at(-1)).toBe('');
    expect(c.selected('team', 'a')).toBeFalse();
    c.toggle('team', 'a');
    c.toggle('team', 'b');
    expect(c.selected('team', 'a')).toBeTrue();
    c.update({ tags: [...c.planning().tags, { fieldId: 'other', tagIds: ['x'] }] });
    c.toggle('team', 'a');
    expect(c.selected('team', 'a')).toBeFalse();
    expect(c.selected('team', 'b')).toBeTrue();
    c.toggle('team', 'b');
    expect(c.planning().tags).toEqual([{ fieldId: 'other', tagIds: ['x'] }]);
    fixture.componentRef.setInput('disabled', true);
    c.date('2026-11-24');
    expect(c.planning().dueDate).toBeNull();
    fixture.componentRef.setInput('disabled', false);
    c.busy.set(true);
    c.priority('high');
    expect(c.planning().priority).toBeNull();
    c.busy.set(false);
    fixture.componentRef.setInput('planning', null);
    c.toggle('team', 'a');
    c.date('2026-11-24');
    expect(c.estimateValue()).toBe('');
    expect(c.selected('team', 'a')).toBeFalse();
  });

  it('accepts only current catalog events and removes deleted field and tag assignments', async () => {
    const { fixture, component: c, events } = await setup();
    fixture.componentRef.setInput('planning', {
      ...emptyCardPlanning(),
      tags: [
        { fieldId: 'team', tagIds: ['a', 'gone'] },
        { fieldId: 'gone', tagIds: ['x'] },
      ],
    });
    events.next({ token: 'other', fields: [] });
    expect(c.fields()).toEqual(catalog);
    events.next({ token: 'owner', fields: catalog });
    expect(c.planning().tags).toEqual([{ fieldId: 'team', tagIds: ['a'] }]);
    events.next({ token: 'owner', fields: catalog });
    expect(c.planning().tags).toEqual([{ fieldId: 'team', tagIds: ['a'] }]);
    events.next({ token: 'owner', fields: [] });
    expect(c.planning().tags).toEqual([]);
    fixture.componentRef.setInput('planning', null);
    events.next({ token: 'owner', fields: catalog });
    expect(c.loaded()).toBeTrue();
  });

  it('confirms deletions, clears successful input drafts and reports authenticated provider errors', async () => {
    const { fixture, component: c, api, auth } = await setup();
    const input = document.createElement('input');
    input.value = 'Team';
    await c.change({ action: 'addField', name: 'Team' }, input);
    expect(input.value).toBe('');
    expect(c.message()).toBe('Zapisano konfigurację pól.');
    c.busy.set(true);
    await c.change({ action: 'addField', name: 'Blocked' });
    c.busy.set(false);
    fixture.componentRef.setInput('disabled', true);
    await c.change({ action: 'addField', name: 'Blocked' });
    fixture.componentRef.setInput('disabled', false);
    expect(api.changeTagFields).toHaveBeenCalledTimes(1);
    api.changeTagFields.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { code: 'CONFIRM_DELETE' } })),
    );
    await c.change({ action: 'deleteTag', fieldId: 'team', tagId: 'a' });
    expect(c.pendingDelete()).toEqual({
      action: 'deleteTag',
      fieldId: 'team',
      tagId: 'a',
      confirm: true,
    });
    fixture.detectChanges();
    for (const error of [
      new Error('offline'),
      new HttpErrorResponse({ status: 401, error: { error: 'Expired' } }),
    ]) {
      api.changeTagFields.and.returnValue(throwError(() => error));
      await c.change({ action: 'addField', name: 'Team' });
      expect(c.busy()).toBeFalse();
    }
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(c.error()).toBe('Expired');
  });

  it('ignores delayed loads superseded by catalog events and responses for another account', async () => {
    const { fixture, component: c, api, events, changeAccount } = await setup();
    const pending = new Subject<any>();
    api.getTagFields.and.returnValue(pending);
    const old = c.load();
    events.next({ token: 'owner', fields: [] });
    pending.next({ fields: catalog });
    await old;
    expect(c.fields()).toEqual([]);
    const second = new Subject<any>();
    api.getTagFields.and.returnValue(second);
    const obsolete = c.load();
    fixture.componentRef.setInput('token', 'other');
    second.next({ fields: catalog });
    await obsolete;
    expect(c.fields()).toEqual([]);
    fixture.componentRef.setInput('token', 'owner');
    api.getTagFields.and.returnValue(throwError(() => new Error('offline')));
    await c.load();
    expect(c.error()).toContain('Nie udało się');
    changeAccount();
    c.error.set('');
    await c.load();
    expect(c.error()).toBe('');
    events.next({ token: 'other', fields: catalog });
    expect(c.fields()).toEqual([]);
  });

  it('ignores confirmed and failed configuration changes after switching accounts', async () => {
    const { component: c, api, changeAccount } = await setup();
    const pending = new Subject<any>();
    api.changeTagFields.and.returnValue(pending);
    const saving = c.change({ action: 'addField', name: 'Old account' });
    changeAccount();
    pending.next({ fields: [] });
    await saving;
    expect(c.fields()).toEqual(catalog);
    api.changeTagFields.and.returnValue(throwError(() => new Error('obsolete')));
    await c.change({ action: 'addField', name: 'Old account' });
    expect(c.error()).toBe('');
  });
});

describe('Card planning priority select', () => {
  it('renders the saved priority, emits changes and inherits fieldset disabling', async () => {
    const fields = new Subject<any>();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MyTasksService,
          useValue: {
            fieldChanges$: fields,
            getTagFields: () => of({ fields: [] }),
          },
        },
        { provide: AuthService, useValue: { getToken: () => 'owner' } },
      ],
    });
    const fixture = TestBed.createComponent(CardFieldsComponent);
    fixture.componentRef.setInput('token', 'owner');
    fixture.componentRef.setInput('planning', {
      ...emptyCardPlanning(),
      priority: 'high',
      dueDate: '2026-11-23',
    });
    fixture.componentInstance.planningChange.subscribe((planning) => {
      fixture.componentRef.setInput('planning', planning);
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(select.value).toBe('high');
    expect(select.options.length).toBe(4);
    expect(select.labels?.[0]?.textContent).toBe('Priorytet');
    expect(document.getElementById(select.getAttribute('aria-describedby')!)).toBeTruthy();
    for (const value of ['low', ''] as const) {
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(fixture.componentInstance.planning()?.priority).toBe(value || null);
      expect(fixture.componentInstance.planning()?.dueDate).toBe('2026-11-23');
    }
    fixture.componentRef.setInput('planning', { ...emptyCardPlanning(), priority: 'medium' });
    fixture.detectChanges();
    expect(select.value).toBe('medium');
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(select.matches(':disabled')).toBeTrue();
  });
});
