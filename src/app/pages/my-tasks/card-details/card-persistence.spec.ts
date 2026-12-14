import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { OwnCardDetailsComponent } from './card-details.component';
import { AuthService } from '../../../services/auth.service';
import { MyTasksService, emptyCardPlanning } from '../../../services/my-tasks.service';

describe('Card draft persistence and image lifecycle', () => {
  function setup() {
    let token = 'owner';
    const auth = { getToken: () => token, logout: jasmine.createSpy('logout') };
    const original = {
      id: 'card',
      columnId: 'todo',
      title: 'Original',
      version: 0,
      content: { schemaVersion: 1, blocks: [] },
    };
    const api = jasmine.createSpyObj('MyTasksService', [
      'getDetails',
      'saveDetails',
      'uploadImage',
    ]);
    api.getDetails.and.returnValue(of({ card: original }));
    api.saveDetails.and.callFake((_token: string, _id: string, draft: any) =>
      of({ card: { ...original, ...draft, version: draft.version + 1 } }),
    );
    api.uploadImage.and.returnValue(of({ assetId: 'asset' }));
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: MyTasksService, useValue: api },
      ],
    }).overrideComponent(OwnCardDetailsComponent, { set: { template: '' } });
    const fixture = TestBed.createComponent(OwnCardDetailsComponent),
      component = fixture.componentInstance as any;
    fixture.componentRef.setInput('token', 'owner');
    fixture.componentRef.setInput('cardId', 'card');
    component.saved = original;
    component.title.set('Original');
    component.ready.set(true);
    const editor = {
      save: jasmine.createSpy().and.resolveTo({ blocks: [] }),
      isReady: Promise.resolve(),
      destroy: jasmine.createSpy('destroy'),
    };
    component.editor = editor;
    return { fixture, component, api, auth, editor, changeAccount: () => (token = 'other') };
  }

  it('skips unchanged drafts, validates titles, planning and byte size, and blocks unsafe flushes', async () => {
    const { component: c, editor, api } = setup();
    expect(await c.flush()).toBeTrue();
    c.editorInput();
    expect(await c.flush()).toBeTrue();
    expect(api.saveDetails).not.toHaveBeenCalled();
    c.setTitle(' ');
    expect(await c.flush()).toBeFalse();
    expect(c.saveError()).toBe('Podaj tytuł zadania.');
    c.setTitle('Original');
    c.setPlanningValidation('Invalid planning');
    expect(await c.flush()).toBeFalse();
    expect(c.saveError()).toBe('Invalid planning');
    c.setPlanningValidation('');
    c.setPlanning({ ...emptyCardPlanning(), estimateMinutes: 30 });
    expect(await c.flush()).toBeTrue();
    c.setTitle('Large');
    editor.save.and.resolveTo({
      blocks: [{ id: 'large', type: 'paragraph', data: { text: 'x'.repeat(110 * 1024) } }],
    });
    expect(await c.flush()).toBeFalse();
    expect(c.saveError()).toContain('Treść karty jest za długa');
    c.uploading.set(1);
    expect(await c.flush()).toBeFalse();
    c.uploading.set(0);
    c.conflict.set(true);
    expect(await c.flush()).toBeFalse();
    c.conflict.set(false);
    c.ready.set(false);
    expect(await c.flush()).toBeFalse();
    c.ready.set(true);
    c.editor = undefined;
    expect(await c.flush()).toBeFalse();
  });

  it('shares in-flight writes, preserves edits made during a request and confirms the latest revision', async () => {
    const { component: c, api } = setup();
    const pending = new Subject<any>();
    api.saveDetails.and.returnValue(pending);
    c.setTitle('First');
    const first = c.flush();
    expect(c.flush()).toBe(first);
    await Promise.resolve();
    expect(c.status()).toBe('saving');
    expect(c.statusMessage()).toBe('Zapisywanie zmian…');
    c.setTitle('Second');
    pending.next({
      card: {
        id: 'card',
        columnId: 'todo',
        title: 'First',
        version: 1,
        content: { schemaVersion: 1, blocks: [] },
      },
    });
    expect(await first).toBeTrue();
    expect(c.status()).toBe('dirty');
    expect(c.statusMessage()).toBe('Zmiany czekają na zapis');
    api.saveDetails.and.callFake((_token: string, _id: string, draft: any) =>
      of({ card: { ...draft, id: 'card', columnId: 'todo', version: 2 } }),
    );
    expect(await c.flush()).toBeTrue();
    expect(c.saved.title).toBe('Second');
    expect(c.statusMessage()).toBe('Zapisano');
  });

  it('recognizes a previously accepted request after a lost response and retains divergent conflicts', async () => {
    const { component: c, api } = setup();
    api.saveDetails.and.returnValue(
      throwError(
        () => new HttpErrorResponse({ status: 409, error: { code: 'CONTENT_VERSION_CONFLICT' } }),
      ),
    );
    c.setTitle('Recovered');
    api.getDetails.and.returnValue(
      of({ card: { title: 'Recovered', version: 1, content: { schemaVersion: 1, blocks: [] } } }),
    );
    expect(await c.flush()).toBeTrue();
    expect(c.saved.version).toBe(1);
    expect(c.conflict()).toBeFalse();
    c.setTitle('Unsaved');
    expect(await c.flush()).toBeFalse();
    expect(c.conflict()).toBeTrue();
    expect(c.saveError()).toContain('Karta zmieniła się');
    expect(c.statusMessage()).toBe('Zmiany niezapisane');
    c.conflict.set(false);
    api.getDetails.and.returnValue(throwError(() => new Error('offline')));
    expect(await c.flush()).toBeFalse();
    expect(c.conflict()).toBeFalse();
    api.saveDetails.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { code: 'TAG_CONFIGURATION_CHANGED', error: 'Tags changed' },
          }),
      ),
    );
    const reads = api.getDetails.calls.count();
    expect(await c.flush()).toBeFalse();
    expect(api.getDetails.calls.count()).toBe(reads);
    expect(c.saveError()).toBe('Tags changed');
  });

  it('does not accept writes or surface failures from a previous account', async () => {
    const { component: c, api, changeAccount } = setup();
    const pending = new Subject<any>();
    api.saveDetails.and.returnValue(pending);
    c.setTitle('Old account');
    const request = c.flush();
    await Promise.resolve();
    changeAccount();
    pending.next({
      card: { title: 'Old account', version: 2, content: { schemaVersion: 1, blocks: [] } },
    });
    expect(await request).toBeFalse();
    expect(c.saved.title).toBe('Original');
    expect(await c.saveBeforeClose()).toBeFalse();
    expect(await c.flush()).toBeFalse();
  });

  it('waits for saves before closing, blocks uploads or concurrent closing, and supports explicit discard', async () => {
    const { component: c, api } = setup();
    let closed = 0;
    c.closed.subscribe(() => closed++);
    c.closing.set(true);
    expect(await c.saveBeforeClose()).toBeFalse();
    c.closing.set(false);
    c.uploading.set(1);
    expect(await c.saveBeforeClose()).toBeFalse();
    c.discard();
    expect(closed).toBe(0);
    c.uploading.set(0);
    c.inFlight = Promise.resolve(true);
    c.discard();
    expect(closed).toBe(0);
    c.inFlight = undefined;
    c.setTitle('Saved');
    await c.close();
    expect(closed).toBe(1);
    expect(c.closing()).toBeFalse();
    c.discard();
    expect(closed).toBe(2);
    c.setTitle('Failed');
    api.saveDetails.and.returnValue(throwError(() => new Error('offline')));
    expect(await c.saveBeforeClose()).toBeFalse();
    expect(c.closing()).toBeFalse();
  });

  it('uploads only bounded supported images and revokes temporary URLs during disposal', async () => {
    const { component: c, api, fixture, editor } = setup();
    const create = spyOn(URL, 'createObjectURL').and.returnValue('blob:local');
    const revoke = spyOn(URL, 'revokeObjectURL');
    for (const file of [
      new File([], 'empty.png', { type: 'image/png' }),
      new File(['svg'], 'image.svg', { type: 'image/svg+xml' }),
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }),
    ]) {
      expect((await c.upload(file)).success).toBe(0);
    }
    const file = new File(['image'], 'image.png', { type: 'image/png' });
    expect(await c.upload(file)).toEqual({
      success: 1,
      file: { assetId: 'asset', url: 'blob:local' },
    });
    expect(c.uploading()).toBe(0);
    for (const error of [
      new Error('offline'),
      new HttpErrorResponse({ status: 503 }),
      new HttpErrorResponse({ status: 503, error: { error: 'Provider error' } }),
    ]) {
      api.uploadImage.and.returnValue(throwError(() => error));
      expect((await c.upload(file)).success).toBe(0);
      expect(c.uploading()).toBe(0);
    }
    expect(create).toHaveBeenCalledTimes(1);
    expect(c.uploadError()).toBe('Provider error');
    fixture.destroy();
    await Promise.resolve();
    expect(revoke).toHaveBeenCalledWith('blob:local');
    expect(editor.destroy).toHaveBeenCalledTimes(1);
  });

  it('drops late upload responses, handles authentication errors and scrolls open menus into view', async () => {
    const { component: c, api, auth, changeAccount } = setup();
    const file = new File(['image'], 'image.png', { type: 'image/png' });
    api.uploadImage.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    await c.upload(file);
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(c.uploadError()).toContain('Sesja wygasła');
    await c.revealEditorMenu({ target: null });
    await c.revealEditorMenu({ target: document.createElement('div') });
    const area = document.createElement('div');
    area.className = 'details-body';
    area.innerHTML =
      '<div class="ce-popover--opened"><div class="ce-popover__container"><button>Choice</button></div></div>';
    const menu = area.querySelector<HTMLElement>('.ce-popover__container')!;
    const scroll = spyOn(menu, 'scrollIntoView');
    let finishOpening!: () => void;
    spyOn(menu, 'getAnimations').and.returnValue([
      {
        finished: new Promise<void>((resolve) => (finishOpening = resolve)),
      } as unknown as Animation,
    ]);
    const revealed = c.revealEditorMenu({ target: area.querySelector('button') });
    expect(menu.style.getPropertyValue('--editor-menu-space')).toBe('0px');
    await Promise.resolve();
    expect(scroll).not.toHaveBeenCalled();
    finishOpening();
    await revealed;
    expect(scroll).toHaveBeenCalledOnceWith({ block: 'nearest', inline: 'nearest' });
    scroll.calls.reset();
    const closing = c.revealEditorMenu({ target: area.querySelector('button') });
    area.firstElementChild!.classList.remove('ce-popover--opened');
    await closing;
    expect(scroll).not.toHaveBeenCalled();
    const pending = new Subject<any>();
    api.uploadImage.and.returnValue(pending);
    const upload = c.upload(file);
    changeAccount();
    pending.next({ assetId: 'obsolete' });
    expect((await upload).success).toBe(0);
    expect((await c.upload(file)).success).toBe(0);
  });

  it('reports load errors and rejects an obsolete load before accessing the editor holder', async () => {
    const { component: c, api, changeAccount } = setup();
    c.ready.set(false);
    api.getDetails.and.returnValue(throwError(() => new Error('Unable to read card')));
    await c.load();
    expect(c.loadError()).toBe('Unable to read card');
    const pending = new Subject<any>();
    api.getDetails.and.returnValue(pending);
    const load = c.load();
    changeAccount();
    pending.next({ card: { title: 'Old', version: 0, content: { schemaVersion: 1, blocks: [] } } });
    await load;
    expect(c.ready()).toBeFalse();
  });
  it('ignores cancelled image and card loads and disposes an editor whose initialization failed', async () => {
    const { component: c, api, editor, changeAccount } = setup();
    await c.load();
    c.loading.set(true);
    c.ready.set(false);
    await c.load();
    c.loading.set(false);
    const image = new Subject<Blob>();
    api.getImage = jasmine.createSpy().and.returnValue(image);
    api.getDetails.and.returnValue(
      of({
        card: {
          title: 'Image',
          version: 0,
          content: { blocks: [{ id: 'image', type: 'image', assetId: 'asset' }] },
        },
      }),
    );
    const load = c.load();
    for (let attempt = 0; attempt < 50 && !api.getImage.calls.count(); attempt++)
      await new Promise((resolve) => setTimeout(resolve, 5));
    changeAccount();
    image.next(new Blob(['image']));
    image.complete();
    await load;
    expect(c.ready()).toBeFalse();
    const revision = c.revision;
    c.setTitle('Ignored');
    expect(c.revision).toBe(revision);
    editor.isReady = Promise.reject(new Error('initialization failed'));
    c.editor = editor;
    c.disposeEditor();
    await Promise.resolve();
    expect(editor.destroy).not.toHaveBeenCalled();
  });

  it('stops serialization or conflict recovery when account or upload state changes mid-save', async () => {
    const { component: c, editor, api, changeAccount } = setup();
    c.setTitle('Changed');
    editor.save.and.callFake(async () => {
      c.uploading.set(1);
      return { blocks: [] };
    });
    expect(await c.flush()).toBeFalse();
    c.uploading.set(0);
    editor.save.and.callFake(async () => {
      changeAccount();
      return { blocks: [] };
    });
    expect(await c.flush()).toBeFalse();
    expect(api.saveDetails).not.toHaveBeenCalled();
    expect(
      c.sameDraft({ title: 'T', content: {}, planning: undefined }, { title: 'T', content: {} }),
    ).toBeTrue();
    expect(c.message({}, 'Fallback')).toBe('Fallback');
  });
  it('drops load failures and all conflict recovery responses from an old account', async () => {
    for (const stage of ['load', 'save', 'read', 'read-error', 'edited']) {
      TestBed.resetTestingModule();
      const { component: c, api, changeAccount } = setup();
      const pending = new Subject<any>();
      if (stage === 'load') {
        c.ready.set(false);
        api.getDetails.and.returnValue(pending);
        const result = c.load();
        changeAccount();
        pending.error(new Error('late'));
        await result;
        expect(c.loadError()).toBe('');
        continue;
      }
      c.setTitle('First');
      if (stage === 'save') {
        api.saveDetails.and.returnValue(pending);
        const result = c.flush();
        await Promise.resolve();
        changeAccount();
        pending.error(new Error('late'));
        expect(await result).toBeFalse();
        continue;
      }
      api.saveDetails.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
      api.getDetails.and.returnValue(pending);
      const result = c.flush();
      await Promise.resolve();
      await Promise.resolve();
      if (stage === 'edited') c.setTitle('Second');
      else changeAccount();
      if (stage === 'read-error') pending.error(new Error('late'));
      else pending.next({ card: { title: 'First', content: { schemaVersion: 1, blocks: [] } } });
      expect(await result).toBe(stage === 'edited');
      if (stage === 'edited') expect(c.status()).toBe('dirty');
      else expect(c.conflict()).toBeFalse();
    }
  });
});
