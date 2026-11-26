import { Injectable } from '@angular/core';
import type { ArchivedTaskCard, CardDetails, CardPlanning, CardDraft, MyTasksBoard, TagField } from '../services/my-tasks.service';

const seedBoard = (): MyTasksBoard => ({
  columns: [
    { id: 'a34c8682-62cb-45a2-9385-2e57c1370001', name: 'Do zrobienia' },
    { id: 'a34c8682-62cb-45a2-9385-2e57c1370002', name: 'W trakcie' },
    { id: 'a34c8682-62cb-45a2-9385-2e57c1370003', name: 'Gotowe' },
  ],
  completedColumnId: 'a34c8682-62cb-45a2-9385-2e57c1370003',
  cards: [
    { id: 'b34c8682-62cb-45a2-9385-2e57c1370001', title: 'Przygotować plan tygodnia', columnId: 'a34c8682-62cb-45a2-9385-2e57c1370001' },
    { id: 'b34c8682-62cb-45a2-9385-2e57c1370002', title: 'Dopracować makietę tablicy', columnId: 'a34c8682-62cb-45a2-9385-2e57c1370002' },
    { id: 'b34c8682-62cb-45a2-9385-2e57c1370003', title: 'Uporządkować notatki ze spotkania', columnId: 'a34c8682-62cb-45a2-9385-2e57c1370001' },
  ],
});

@Injectable()
export class DemoBoardStore {
  board = seedBoard();
  fields: TagField[] = [{ id: 'c34c8682-62cb-45a2-9385-2e57c1370001', name: 'Obszar', tags: [{ id: 'd34c8682-62cb-45a2-9385-2e57c1370001', name: 'Projekt' }, { id: 'd34c8682-62cb-45a2-9385-2e57c1370002', name: 'Osobiste' }] }];
  archive: ArchivedTaskCard[] = [];
  details = new Map<string, CardDetails>();
  images = new Map<string, Blob>();
  planning = new Map<string, CardPlanning>();
  private sequence = 4;

  clone<T>(value: T): T { return structuredClone(value); }
  id(): string { return `e34c8682-62cb-45a2-9385-${String(this.sequence++).padStart(12, '0')}`; }
  card(id: string): CardDetails | undefined {
    const card = this.board.cards.find((item) => item.id === id);
    if (!card) return undefined;
    const details = this.details.get(id);
    return { ...(details ? this.clone(details) : { version: 1, content: { schemaVersion: 1, blocks: [{ id: `f${id.slice(1)}`, type: 'text' as const, text: 'Dodaj opis, listę kontrolną lub obraz.' }] } }), ...card, planning: this.planning.get(id) ?? details?.planning ?? { dueDate: null, dueTime: null, priority: null, estimateMinutes: null, tags: [] } };
  }
  save(id: string, draft: CardDraft): CardDetails | undefined {
    const card = this.board.cards.find((item) => item.id === id);
    if (!card) return undefined;
    const current = this.details.get(id) ?? this.card(id)!;
    if (draft.version !== current.version) throw new Error('CONTENT_VERSION_CONFLICT');
    const result = { ...card, ...this.clone(draft), version: current.version + 1 };
    this.details.set(id, result);
    if (result.planning) this.planning.set(id, result.planning);
    card.title = result.title;
    return this.clone(result);
  }
}
