import { HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { DemoBoardStore } from './demo-board.store';
import { DemoHttpBackend } from './demo-http-backend';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoFocusStore } from './demo-focus.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { DemoRoutinesStore } from './demo-routines.store';
import { DemoRoutinesHandler } from './demo-routines-handler';

describe('DemoHttpBackend', () => {
  let backend: DemoHttpBackend;
  let store: DemoBoardStore;
  const send = async (method: string, url: string, body?: unknown) =>
    firstValueFrom(backend.handle(new HttpRequest(method, url, body)));
  const body = async (method: string, url: string, payload?: unknown) =>
    ((await send(method, url, payload)) as { body: any }).body;
  const root = '/api/my-tasks';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        DemoBoardStore,
        DemoHabiticaStore,
        DemoHabiticaHandler,
        DemoFocusStore,
        DemoFocusHandler,
        DemoRoutinesStore,
        DemoRoutinesHandler,
        DemoHttpBackend,
      ],
    });
    backend = TestBed.inject(DemoHttpBackend);
    store = TestBed.inject(DemoBoardStore);
  });

  it('serves cloned board/fields, day plan and local preferences/focus dependencies', async () => {
    const board = await body('GET', root);
    board.board.columns.pop();
    expect((await body('GET', root)).board.columns.length).toBe(3);
    expect((await body('GET', `${root}/fields`)).fields.length).toBe(1);
    expect((await body('GET', '/api/day-plan')).habiticaConfigured).toBeTrue();
    expect((await body('GET', '/api/user/openai')).generationEnabled).toBeFalse();
    const priority = store.board.cards[0].id;
    expect(
      (await body('PUT', '/api/day-plan/priority', { source: 'own', id: priority, pinned: true }))
        .priorities,
    ).toEqual([{ source: 'own', id: priority }]);
    expect(
      (await body('GET', '/api/user/habitica-preferences')).preferences.pomodoro.workMinutes,
    ).toBe(25);
    expect(
      (await body('PUT', '/api/user/habitica-preferences', { pomodoro: { workMinutes: 30 } }))
        .preferences.pomodoro.workMinutes,
    ).toBe(30);
    expect((await body('GET', '/api/focus')).session).toBeNull();
    expect((await body('GET', '/api/focus/summary?date=2026-11-25')).date).toBe('2026-11-25');
  });

  it('routes Habitica through the isolated handler and preserves local pin limits', async () => {
    const todos = await body('GET', '/api/habitica/tasks?type=todos');
    expect(todos.length).toBe(2);
    const taskId = todos[0].id;
    expect((await body('POST', `/api/habitica/tasks/${taskId}/complete`, {})).completed).toBeTrue();
    expect((await body('GET', '/api/user/habitica')).integration.habiticaUserId).toBe('demo-user');
    expect((await body('PUT', '/api/user/habitica', {})).integration.configured).toBeTrue();
    const ids = ['a', 'b', 'c'];
    for (const id of ids)
      await body('PUT', '/api/day-plan/priority', { source: 'habitica', id, pinned: true });
    expect(
      (
        await body('PUT', '/api/day-plan/priority', {
          source: 'habitica',
          id: 'overflow',
          pinned: true,
        })
      ).priorities.length,
    ).toBe(3);
    await expectAsync(
      body('PUT', '/api/day-plan/priority', { source: 'invalid', id: 'x', pinned: true }),
    ).toBeRejected();
    await expectAsync(
      body('PUT', '/api/day-plan/priority', { source: 'own', id: 'x', pinned: 'yes' }),
    ).toBeRejected();
  });

  it('routes Pomodoro operations through the local history and summarizes saved work', async () => {
    let now = Date.parse('2026-11-25T10:00:00.000Z');
    spyOn(Date, 'now').and.callFake(() => now);
    const taskId = store.board.cards[0].id;
    const started = await body('POST', '/api/focus', {
      taskId,
      taskType: 'own',
      phase: 'work',
      operationId: 'backend-start',
    });
    expect(started.session.state).toBe('running');
    expect(started.session.taskName).toBe(store.board.cards[0].title);
    now += 15_250;
    const paused = await body('POST', `/api/focus/${started.session.id}/action`, {
      action: 'pause',
      version: 1,
      operationId: 'backend-pause',
    });
    expect(paused.session.state).toBe('paused');
    const finished = await body('POST', `/api/focus/${started.session.id}/action`, {
      action: 'finish',
      version: 2,
      operationId: 'backend-finish',
    });
    expect(finished.session.state).toBe('finished');
    expect((await body('GET', '/api/focus')).session).toEqual(finished.session);
    const summary = await body('GET', '/api/focus/summary?date=2026-11-25');
    expect(summary.sessions[0].id).toBe(started.session.id);
    expect(summary.seconds).toBe(15.25);
    await expectAsync(body('POST', '/api/focus', null)).toBeRejected();
    await expectAsync(
      body('POST', '/api/focus', {
        taskId: store.board.cards[0].id,
        phase: 'work',
        operationId: 'missing-type',
      }),
    ).toBeRejected();
    await expectAsync(body('POST', `/api/focus/${started.session.id}/action`, null)).toBeRejected();
    await expectAsync(
      body('POST', `/api/focus/${started.session.id}/action`, {
        action: 'nonsense',
        version: 1,
        operationId: 'bad-action',
      }),
    ).toBeRejected();
    await expectAsync(
      body('POST', `/api/focus/${started.session.id}/action`, {
        version: 1,
        operationId: 'missing-action',
      }),
    ).toBeRejected();
    await expectAsync(body('GET', '/api/focus/summary?date=bad')).toBeRejected();
    await expectAsync(body('GET', '/api/focus/summary')).toBeRejected();
    await expectAsync(body('DELETE', '/api/focus')).toBeRejected();
  });

  it('lets unexpected focus handler errors bubble to the backend error boundary', () => {
    const focus = TestBed.inject(DemoFocusHandler);
    const focusStore = TestBed.inject(DemoFocusStore);
    spyOn(focusStore, 'getState').and.throwError('unexpected focus failure');
    expect(() =>
      focus.handle(new HttpRequest('GET', '/api/focus'), '/api/focus', new URLSearchParams()),
    ).toThrowError('unexpected focus failure');
  });

  it('creates, orders, configures and deletes columns with validation', async () => {
    const added = (await body('POST', `${root}/columns`, { name: '  Review  ' })).column;
    expect(added.name).toBe('Review');
    await body('POST', `${root}/cards`, {
      columnId: added.id,
      title: 'Nie można usunąć zajętej kolumny',
    });
    await expectAsync(body('POST', `${root}/columns`, { name: ' ' })).toBeRejected();
    await expectAsync(body('PUT', `${root}/columns/order`, { columnIds: ['bad'] })).toBeRejected();
    const columns = (await body('GET', root)).board.columns;
    const reordered = (
      await body('PUT', `${root}/columns/order`, {
        columnIds: columns.map((item: { id: string }) => item.id).reverse(),
      })
    ).columns;
    expect(reordered[0].id).toBe(added.id);
    await expectAsync(body('DELETE', `${root}/columns/missing`)).toBeRejected();
    await expectAsync(body('DELETE', `${root}/columns/${added.id}`)).toBeRejected();
    const empty = (await body('POST', `${root}/columns`, { name: 'Usuwalna' })).column;
    await body('PUT', `${root}/completed-column`, { columnId: empty.id });
    expect((await body('DELETE', `${root}/columns/${empty.id}`)).completedColumnId).toBeNull();
    await expectAsync(
      body('PUT', `${root}/completed-column`, { columnId: 'unknown' }),
    ).toBeRejected();
    expect(
      (await body('PUT', `${root}/completed-column`, { columnId: null })).completedColumnId,
    ).toBeNull();
  });

  it('creates, moves, completes, archives, restores and reads cards', async () => {
    const columnId = store.board.columns[0].id;
    const card = (await body('POST', `${root}/cards`, { columnId, title: ' New ' })).card;
    await expectAsync(
      body('POST', `${root}/cards`, { columnId: 'bad', title: 'x' }),
    ).toBeRejected();
    const target = store.board.columns[1].id;
    expect(
      (await body('PUT', `${root}/cards/${card.id}/column`, { columnId: target })).card.columnId,
    ).toBe(target);
    await expectAsync(
      body('PUT', `${root}/cards/${card.id}/column`, { columnId: 'bad' }),
    ).toBeRejected();
    await body('PUT', `${root}/completed-column`, { columnId: null });
    await expectAsync(body('POST', `${root}/cards/${card.id}/complete`, {})).toBeRejected();
    expect((await body('GET', `${root}/cards/${card.id}/focus-status`)).completed).toBeFalse();
    await body('PUT', `${root}/completed-column`, { columnId: target });
    expect((await body('POST', `${root}/cards/${card.id}/complete`, {})).card.columnId).toBe(
      target,
    );
    const archived = (await body('POST', `${root}/cards/${card.id}/archive`, {})).card;
    expect((await body('GET', `${root}/archive`)).cards[0].id).toBe(card.id);
    expect((await body('POST', `${root}/cards/${card.id}/restore`, {})).card.columnId).toBe(target);
    expect((await body('POST', `${root}/cards/${card.id}/archive`, {})).card.id).toBe(card.id);
    expect(
      (await body('POST', `${root}/cards/${card.id}/restore`, { columnId })).card.columnId,
    ).toBe(columnId);
    await expectAsync(body('POST', `${root}/cards/absent/restore`, {})).toBeRejected();
    await expectAsync(body('GET', `${root}/cards/absent/content`)).toBeRejected();
    expect(archived.previousColumnId).toBe(target);
    store.board.columns = [];
    store.archive = [
      {
        id: 'stranded',
        title: 'Zadanie bez kolumn',
        previousColumnId: null,
        archivedAt: '2026-11-25',
      },
    ];
    await expectAsync(body('POST', `${root}/cards/stranded/restore`, {})).toBeRejected();
  });

  it('saves details, planning, fields and image blobs in memory', async () => {
    const cardId = store.board.cards[0].id;
    const initial = (await body('GET', `${root}/cards/${cardId}/content`)).card;
    const saved = (
      await body('PUT', `${root}/cards/${cardId}/content`, {
        ...initial,
        title: 'Zmieniony',
        planning: {
          dueDate: '2026-12-01',
          dueTime: null,
          priority: 'high',
          estimateMinutes: 30,
          tags: [],
        },
      })
    ).card;
    expect(saved.title).toBe('Zmieniony');
    expect((await body('GET', root)).board.cards[0].title).toBe('Zmieniony');
    const file = new Blob(['obraz'], { type: 'image/png' });
    const image = (await body('POST', `${root}/cards/${cardId}/images`, file)).assetId;
    expect(
      (await body('GET', `${root}/cards/${cardId}/images/${image}`)) instanceof Blob,
    ).toBeTrue();
    await expectAsync(body('GET', `${root}/cards/${cardId}/images/missing`)).toBeRejected();
    await expectAsync(
      body('PUT', `${root}/cards/${cardId}/content`, {
        ...saved,
        version: initial.version,
        title: 'Konflikt',
      }),
    ).toBeRejected();
    await expectAsync(body('PUT', `${root}/cards/${cardId}/content`, null)).toBeRejected();
    const addedField = (
      await body('POST', `${root}/fields`, { action: 'addField', name: 'Rodzaj' })
    ).fields.at(-1);
    await body('POST', `${root}/fields`, {
      action: 'renameField',
      fieldId: addedField.id,
      name: 'Typ',
    });
    await body('POST', `${root}/fields`, {
      action: 'addTag',
      fieldId: addedField.id,
      name: 'Praca',
    });
    const tag = store.fields.at(-1)!.tags[0];
    await body('POST', `${root}/fields`, {
      action: 'renameTag',
      fieldId: addedField.id,
      tagId: tag.id,
      name: 'Zawodowe',
    });
    await body('POST', `${root}/fields`, {
      action: 'renameTag',
      fieldId: addedField.id,
      tagId: tag.id,
    });
    await body('POST', `${root}/fields`, {
      action: 'renameTag',
      fieldId: addedField.id,
      tagId: 'missing',
      name: 'Zawodowe',
    });
    const referencedPlanning = {
      dueDate: null,
      dueTime: null,
      priority: null,
      estimateMinutes: null,
      tags: [
        { fieldId: addedField.id, tagIds: [tag.id] },
        { fieldId: 'unrelated-field', tagIds: ['unrelated-tag'] },
      ],
    };
    store.planning.set(cardId, referencedPlanning);
    store.save(cardId, {
      ...saved,
      version: store.card(cardId)!.version,
      planning: referencedPlanning,
    });
    expect(
      (
        await body('POST', `${root}/fields`, {
          action: 'deleteTag',
          fieldId: addedField.id,
          tagId: tag.id,
        })
      ).fields.at(-1).tags,
    ).toEqual([]);
    expect(store.card(cardId)?.planning?.tags[0].tagIds).toEqual([]);
    await body('POST', `${root}/fields`, {
      action: 'addTag',
      fieldId: addedField.id,
      name: 'Do usunięcia',
    });
    const anotherTag = store.fields.at(-1)!.tags[0];
    const secondReference = {
      ...referencedPlanning,
      tags: [{ fieldId: addedField.id, tagIds: [anotherTag.id] }],
    };
    store.planning.set(cardId, secondReference);
    store.save(cardId, { ...store.card(cardId)!, planning: secondReference });
    const cardWithoutPlanning = store.card(store.board.cards[1].id)!;
    delete cardWithoutPlanning.planning;
    store.details.set(cardWithoutPlanning.id, cardWithoutPlanning);
    await body('POST', `${root}/fields`, { action: 'deleteField', fieldId: addedField.id });
    expect(store.card(cardId)?.planning?.tags).toEqual([]);
    expect(
      (await body('POST', `${root}/fields`, { action: 'deleteField', fieldId: addedField.id }))
        .fields.length,
    ).toBe(1);
    await body('POST', `${root}/fields`, {
      action: 'renameTag',
      fieldId: 'unknown',
      tagId: 'unknown',
      name: 'x',
    });
    await body('POST', `${root}/fields`, {
      action: 'deleteTag',
      fieldId: 'unknown',
      tagId: 'unknown',
    });
    await body('POST', `${root}/fields`, { action: 'renameField', fieldId: 'unknown', name: 'x' });
    await body('POST', `${root}/fields`, { action: 'renameField', fieldId: 'unknown' });
    await body('POST', `${root}/fields`, { action: 'addTag', fieldId: 'unknown', name: 'x' });
    await body('POST', `${root}/fields`, { action: 'addTag', fieldId: 'unknown' });
    await body('POST', `${root}/fields`, { action: 'unknown' });
    spyOn(store, 'save').and.returnValue(undefined);
    await expectAsync(body('PUT', `${root}/cards/${cardId}/content`, initial)).toBeRejected();
  });

  it('returns finite errors for unknown routes and safely isolates board instances', async () => {
    const independent = new DemoBoardStore();
    independent.board.cards.length = 0;
    expect(store.board.cards.length).toBe(3);
    await expectAsync(send('GET', '/api/unknown')).toBeRejected();
    await expectAsync(
      send('GET', `${root}/cards/${store.board.cards[0].id}/archive`),
    ).toBeRejected();
    await expectAsync(send('POST', `${root}/fields`, null)).toBeRejected();
    await expectAsync(send('GET', `${root}/cards/${store.board.cards[0].id}`)).toBeRejected();
  });
});
