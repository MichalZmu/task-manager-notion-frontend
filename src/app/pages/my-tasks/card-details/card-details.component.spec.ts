import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';
import { of, Subject, throwError } from 'rxjs';
import MyPreset from '../../../../assets/scss/myPreset';
import { AuthService } from '../../../services/auth.service';
import { CardDetails, MyTasksService } from '../../../services/my-tasks.service';
import { TaskSidebarComponent } from '../task-sidebar.component';
import { OwnCardDetailsComponent } from './card-details.component';

@Component({
  imports: [TaskSidebarComponent, OwnCardDetailsComponent],
  template: `
    <app-task-sidebar heading="Szczegóły zadania">
      <app-own-card-details cardId="task" token="test" />
    </app-task-sidebar>
  `,
})
class TaskEditorHost {}

describe('OwnCardDetailsComponent', () => {
  it('loads owned images once and configures constrained editor tools and upload callbacks', async () => {
    let token = 'test';
    const card: CardDetails = {
      id: 'task',
      columnId: 'todo',
      title: 'Images',
      version: 0,
      content: { schemaVersion: 1, blocks: [{ id: 'image', type: 'image', assetId: 'asset' }] },
    };
    const getImage = jasmine
      .createSpy()
      .and.returnValue(of(new Blob(['image'], { type: 'image/png' })));
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { getToken: () => token } },
        { provide: MyTasksService, useValue: { getDetails: () => of({ card }), getImage } },
      ],
    }).overrideComponent(OwnCardDetailsComponent, { set: { template: '<div #holder></div>' } });
    const fixture = TestBed.createComponent(OwnCardDetailsComponent),
      c = fixture.componentInstance as any;
    fixture.componentRef.setInput('cardId', 'task');
    fixture.componentRef.setInput('token', 'test');
    fixture.detectChanges();
    for (let attempt = 0; attempt < 150 && !c.ready(); attempt++)
      await new Promise((resolve) => setTimeout(resolve, 10));
    expect(c.ready()).toBeTrue();
    expect(getImage).toHaveBeenCalledOnceWith('test', 'task', 'asset');
    const config = c.editor.configuration;
    expect(config.tools.image.class.pasteConfig.files.mimeTypes).toEqual([
      'image/png',
      'image/jpeg',
      'image/webp',
    ]);
    expect(config.tools.list.class.prototype.renderSettings.call({})).toEqual([]);
    const upload = spyOn(c, 'upload').and.resolveTo({ success: 0 });
    const file = new File(['data'], 'new.png', { type: 'image/png' });
    await config.tools.image.config.uploader.uploadByFile(file);
    expect(upload).toHaveBeenCalledOnceWith(file);
    config.onChange();
    expect(c.status()).toBe('dirty');
    c.disposeEditor();
    await Promise.resolve();
    c.ready.set(false);
    c.confirmed.subscribe(() => (token = 'other'));
    await c.load();
    expect(c.ready()).toBeFalse();
    fixture.destroy();
  }, 15000);
  it('fills the drawer, scrolls when space runs out and keeps the full block picker visible', async () => {
    const card: CardDetails = {
      id: 'task',
      columnId: 'todo',
      title: 'Zadanie',
      version: 1,
      content: {
        schemaVersion: 1,
        blocks: [
          { id: 'first', type: 'text', text: 'Pierwszy blok' },
          { id: 'last', type: 'list', style: 'unordered', items: ['Drugi blok'] },
        ],
      },
    };
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        providePrimeNG({ theme: { preset: MyPreset } }),
        { provide: AuthService, useValue: { getToken: () => 'test' } },
        {
          provide: MyTasksService,
          useValue: {
            getDetails: () => of({ card }),
            getTagFields: () => of({ fields: [] }),
            fieldChanges$: new Subject(),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(TaskEditorHost);
    const host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();

    for (
      let attempt = 0;
      attempt < 100 && !host.querySelector('.editor:not([hidden])');
      attempt++
    ) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      fixture.detectChanges();
    }

    const drawer = host.querySelector<HTMLElement>('#my-tasks-task-panel')!;
    await Promise.allSettled(drawer.getAnimations().map((animation) => animation.finished));
    const editor = host.querySelector<HTMLElement>('.editor:not([hidden])')!;
    const editorRoot = editor.querySelector<HTMLElement>('.codex-editor')!;
    const content = host.querySelector<HTMLElement>('.details-body')!;
    const footer = host.querySelector<HTMLElement>('.details-footer')!;
    drawer.style.height = '38rem';
    expect(host.querySelector('.tools')).toBeNull();
    expect(editorRoot.getBoundingClientRect().height).toBeCloseTo(editor.clientHeight, 0);
    content.scrollTop = content.scrollHeight;
    expect(editor.getBoundingClientRect().bottom).toBeCloseTo(
      content.getBoundingClientRect().bottom - parseFloat(getComputedStyle(content).paddingBottom),
      0,
    );

    drawer.style.height = '15rem';
    const footerTop = footer.getBoundingClientRect().top;
    expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
    content.scrollTop = content.scrollHeight;
    expect(content.scrollTop).toBeGreaterThan(0);
    expect(footer.getBoundingClientRect().top).toBe(footerTop);

    drawer.style.height = 'min(28rem, 80dvh)';
    const lastBlock = host.querySelector<HTMLElement>('.ce-block:last-child .ce-block__content')!;
    content.scrollTop = content.scrollHeight;
    lastBlock.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    host.querySelector<HTMLElement>('.ce-toolbar__plus')!.click();

    const panel = host.querySelector<HTMLElement>(
      '.ce-toolbox .ce-popover--opened > .ce-popover__container',
    )!;
    await Promise.allSettled(panel.getAnimations().map((animation) => animation.finished));

    const choices = Array.from(panel.querySelectorAll<HTMLElement>('[data-item-name]'));
    expect(choices.map((choice) => choice.dataset['itemName'])).toEqual(
      jasmine.arrayContaining(['paragraph', 'list', 'image']),
    );
    const visibleArea = content.getBoundingClientRect();
    const menuBox = panel.getBoundingClientRect();
    // Scroll offsets snap to whole pixels while the drawer height may be fractional.
    expect(menuBox.top).toBeGreaterThan(visibleArea.top - 1);
    expect(menuBox.bottom).toBeLessThan(visibleArea.bottom + 1);
    const list = panel.querySelector<HTMLElement>('.ce-popover__items')!;
    for (const choice of choices) {
      const overflow = choice.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
      if (overflow > 0) list.scrollTop += Math.ceil(overflow);
      const { x, y, width, height } = choice.getBoundingClientRect();
      const hit = document.elementFromPoint(x + width / 2, y + height / 2);
      expect(choice.contains(hit)).withContext(choice.textContent).toBeTrue();
    }
  }, 15000);
  it('autosaves planning with the card content, keeps failed edits and clears optional values', async () => {
    let stored: CardDetails = {
      id: 'task',
      columnId: 'todo',
      title: 'Zadanie',
      version: 0,
      content: {
        schemaVersion: 1,
        blocks: [{ id: 'note', type: 'text', text: 'Zachowana treść' }],
      },
    };
    let rejectWrites = false;
    const saveDetails = jasmine.createSpy('saveDetails').and.callFake((_token, _id, draft) => {
      if (rejectWrites) return throwError(() => new Error('Brak połączenia'));
      stored = { ...stored, ...structuredClone(draft), version: stored.version + 1 };
      return of({ card: structuredClone(stored) });
    });
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        providePrimeNG({ theme: { preset: MyPreset } }),
        { provide: AuthService, useValue: { getToken: () => 'test' } },
        {
          provide: MyTasksService,
          useValue: {
            getDetails: () => of({ card: structuredClone(stored) }),
            getTagFields: () =>
              of({
                fields: [
                  {
                    id: 'project',
                    name: 'Projekt',
                    tags: [
                      { id: 'home', name: 'Dom' },
                      { id: 'work', name: 'Praca' },
                    ],
                  },
                ],
              }),
            fieldChanges$: new Subject(),
            saveDetails,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(TaskEditorHost);
    const host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    for (
      let attempt = 0;
      attempt < 100 && !host.querySelector('.editor:not([hidden])');
      attempt++
    ) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      fixture.detectChanges();
    }
    const change = (selector: string, value: string) => {
      const control = host.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      control.value = value;
      control.dispatchEvent(
        new Event(
          control instanceof HTMLInputElement && control.type === 'number' ? 'input' : 'change',
          { bubbles: true },
        ),
      );
      fixture.detectChanges();
    };
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve, 700));
      fixture.detectChanges();
    };
    change('input[type=date]', '2026-12-01');
    change('input[type=time]', '14:30');
    change('select', 'high');
    change('input[id$="-estimate"]', '45 min');
    for (
      let attempt = 0;
      attempt < 100 && host.querySelectorAll('input[type=checkbox]').length < 2;
      attempt++
    ) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      fixture.detectChanges();
    }
    const checkboxes = host.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    checkboxes[0].click();
    fixture.detectChanges();
    checkboxes[1].click();
    fixture.detectChanges();
    await settle();
    expect(stored.planning).toEqual({
      dueDate: '2026-12-01',
      dueTime: '14:30',
      priority: 'high',
      estimateMinutes: 45,
      tags: [{ fieldId: 'project', tagIds: ['home', 'work'] }],
    });
    expect(stored.content.blocks).toEqual([{ id: 'note', type: 'text', text: 'Zachowana treść' }]);
    rejectWrites = true;
    change('input[id$="-estimate"]', '1h 30min');
    await settle();
    expect(host.querySelector('.save-state')?.textContent).toContain('Zmiany niezapisane');
    expect(stored.planning?.estimateMinutes).toBe(45);
    expect(host.querySelector<HTMLInputElement>('input[id$="-estimate"]')!.value).toBe('1h 30min');
    rejectWrites = false;
    Array.from(host.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Ponów zapis'))!
      .click();
    await settle();
    expect(stored.planning?.estimateMinutes).toBe(90);
    change('input[type=time]', '');
    await settle();
    expect(stored.planning?.dueDate).toBe('2026-12-01');
    expect(stored.planning?.dueTime).toBeNull();
    change('input[type=date]', '');
    change('select', '');
    Array.from(host.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Wyczyść estymatę'))!
      .click();
    await settle();
    expect(stored.planning).toEqual({
      dueDate: null,
      dueTime: null,
      priority: null,
      estimateMinutes: null,
      tags: [{ fieldId: 'project', tagIds: ['home', 'work'] }],
    });
  });
});
