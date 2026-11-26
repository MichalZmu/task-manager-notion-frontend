import { DemoBoardStore } from './demo-board.store';

describe('DemoBoardStore', () => {
  it('seeds useful independent board copies and creates deterministic unique IDs', () => {
    const first = new DemoBoardStore();
    const second = new DemoBoardStore();
    expect(first.board.columns.length).toBeGreaterThanOrEqual(3);
    expect(first.board.cards.length).toBeGreaterThanOrEqual(3);
    expect(first.clone(first.board)).not.toBe(first.board);
    first.board.cards.pop();
    expect(second.board.cards.length).toBe(3);
    expect(first.id()).not.toBe(first.id());
  });

  it('returns details, saves the expected version and tracks current card metadata', () => {
    const store = new DemoBoardStore();
    const cardId = store.board.cards[0].id;
    expect(store.card('missing')).toBeUndefined();
    const original = store.card(cardId)!;
    expect(store.save('missing', original)).toBeUndefined();
    const draft = { ...original, title: 'Updated' };
    const saved = store.save(cardId, draft)!;
    expect(saved.version).toBe(original.version + 1);
    expect(store.card(cardId)?.title).toBe('Updated');
    expect(() => store.save(cardId, draft)).toThrowError('CONTENT_VERSION_CONFLICT');
    store.board.cards[0].columnId = store.board.columns[1].id;
    expect(store.card(cardId)?.columnId).toBe(store.board.columns[1].id);
  });
});
