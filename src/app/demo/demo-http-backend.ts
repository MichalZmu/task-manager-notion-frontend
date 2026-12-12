import {
  HttpBackend,
  HttpErrorResponse,
  HttpEvent,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, of, throwError } from 'rxjs';
import { DemoBoardStore } from './demo-board.store';
import type { CardDraft, TagFieldChange } from '../services/my-tasks.service';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoFocusHandler } from './demo-focus-handler';
import { DemoRoutinesHandler } from './demo-routines-handler';

interface NameBody {
  name: string;
}
interface ColumnBody {
  columnId: string;
}
interface OrderBody {
  columnIds: string[];
}
interface FieldBody {
  action: TagFieldChange['action'];
  name?: string;
  fieldId?: string;
  tagId?: string;
  confirm?: boolean;
}
const errorResponse = (request: HttpRequest<unknown>, status: number, message: string) =>
  new HttpErrorResponse({
    status,
    statusText: message,
    error: { error: message },
    url: request.urlWithParams,
  });

@Injectable()
export class DemoHttpBackend implements HttpBackend {
  private readonly store = inject(DemoBoardStore);
  private readonly habitica = inject(DemoHabiticaHandler);
  private readonly habiticaStore = inject(DemoHabiticaStore);
  private readonly focus = inject(DemoFocusHandler);
  private readonly routines = inject(DemoRoutinesHandler);
  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return defer(() => {
      const url = new URL(request.urlWithParams, 'http://demo.local');
      const path = url.pathname.replace(/\/$/, '');
      try {
        return of(
          new HttpResponse({
            status: 200,
            body: this.cloneResult(this.dispatch(request, path, url.searchParams)),
          }),
        );
      } catch (error) {
        if (error instanceof HttpErrorResponse) return throwError(() => error);
        return throwError(() =>
          errorResponse(request, 400, 'Nieprawidłowe żądanie demonstracyjne.'),
        );
      }
    });
  }

  private dispatch(request: HttpRequest<unknown>, path: string, params: URLSearchParams): unknown {
    const method = request.method;
    const base = '/api/my-tasks';
    const body = request.body;
    if (path === '/api/routines' || path.startsWith('/api/routines/'))
      return this.routines.handle(request, path);
    if (
      path.startsWith('/api/habitica/') ||
      path === '/api/user/habitica' ||
      path === '/api/user/openai' ||
      path === '/api/user/statistics-layout'
    )
      return this.habitica.handle(request, path, params);
    if (path === base && method === 'GET') return { board: this.store.clone(this.store.board) };
    if (path === `${base}/fields` && method === 'GET')
      return { fields: this.store.clone(this.store.fields) };
    if (path === `${base}/fields` && method === 'POST') return this.changeFields(body as FieldBody);
    if (path === `${base}/columns` && method === 'POST') {
      const name = (body as NameBody).name?.trim();
      if (!name) throw errorResponse(request, 400, 'Podaj nazwę kolumny.');
      const column = { id: this.store.id(), name };
      this.store.board.columns.push(column);
      return { column };
    }
    if (path === `${base}/columns/order` && method === 'PUT') {
      const ids = (body as OrderBody).columnIds;
      if (
        !Array.isArray(ids) ||
        ids.length !== this.store.board.columns.length ||
        new Set(ids).size !== ids.length ||
        ids.some((id) => !this.store.board.columns.some((c) => c.id === id))
      )
        throw errorResponse(request, 409, 'Kolejność kolumn jest nieprawidłowa.');
      this.store.board.columns = ids.map(
        (id) => this.store.board.columns.find((column) => column.id === id)!,
      );
      return { columns: this.store.clone(this.store.board.columns) };
    }
    if (path.startsWith(`${base}/columns/`) && method === 'DELETE') {
      const id = decodeURIComponent(path.slice(`${base}/columns/`.length));
      if (!this.store.board.columns.some((column) => column.id === id))
        throw errorResponse(request, 404, 'Nie znaleziono kolumny.');
      if (this.store.board.cards.some((card) => card.columnId === id))
        throw errorResponse(request, 409, 'Kolumna zawiera zadania.');
      this.store.board.columns = this.store.board.columns.filter((column) => column.id !== id);
      if (this.store.board.completedColumnId === id) this.store.board.completedColumnId = null;
      return { completedColumnId: this.store.board.completedColumnId };
    }
    if (path === `${base}/completed-column` && method === 'PUT') {
      const id = (body as { columnId: string | null }).columnId;
      if (id !== null && !this.store.board.columns.some((column) => column.id === id))
        throw errorResponse(request, 404, 'Nie znaleziono kolumny.');
      this.store.board.completedColumnId = id;
      return { completedColumnId: id };
    }
    if (path === `${base}/cards` && method === 'POST') {
      const data = body as { columnId: string; title: string };
      const title = data.title?.trim();
      if (!title || !this.store.board.columns.some((column) => column.id === data.columnId))
        throw errorResponse(request, 400, 'Nieprawidłowe zadanie.');
      const card = { id: this.store.id(), title, columnId: data.columnId };
      this.store.board.cards.push(card);
      return { card };
    }
    if (path === `${base}/archive` && method === 'GET')
      return { cards: this.store.clone(this.store.archive) };
    const match = path.match(/^\/api\/my-tasks\/cards\/([^/]+)(?:\/(.*))?$/);
    if (match)
      return this.cardRequest(request, decodeURIComponent(match[1]), match[2] ?? '', params);
    if (path === '/api/day-plan' && method === 'GET')
      return {
        priorities: this.store.clone(this.habiticaStore.priorities),
        habiticaConfigured: true,
      };
    if (path === '/api/day-plan/priority' && method === 'PUT') {
      const data = body as { source?: 'own' | 'habitica'; id?: string; pinned?: boolean };
      if (
        (data?.source !== 'own' && data?.source !== 'habitica') ||
        !data.id ||
        typeof data.pinned !== 'boolean'
      )
        throw errorResponse(request, 400, 'Nieprawidłowy priorytet.');
      return this.habiticaStore.togglePriority(data.source, data.id, data.pinned);
    }
    if (path === '/api/user/habitica-preferences' && method === 'GET')
      return this.habitica.handle(request, path, params);
    if (path === '/api/user/habitica-preferences' && method === 'PUT')
      return this.habitica.handle(request, path, params);
    if (path.startsWith('/api/focus')) return this.focus.handle(request, path, params);
    throw this.notFound(request);
  }

  private cardRequest(
    request: HttpRequest<unknown>,
    id: string,
    action: string,
    _params: URLSearchParams,
  ): unknown {
    const card = this.store.board.cards.find((item) => item.id === id);
    const archived = this.store.archive.find((item) => item.id === id);
    if (action === 'archive' && request.method === 'POST' && card) {
      this.store.board.cards = this.store.board.cards.filter((item) => item.id !== id);
      const archivedCard = {
        id,
        title: card.title,
        previousColumnId: card.columnId,
        archivedAt: new Date().toISOString(),
      };
      this.store.archive.unshift(archivedCard);
      return { card: this.store.clone(archivedCard) };
    }
    if (action === 'restore' && request.method === 'POST' && archived) {
      const requested = (request.body as { columnId?: string }).columnId;
      const columnId =
        requested && this.store.board.columns.some((item) => item.id === requested)
          ? requested
          : archived.previousColumnId &&
              this.store.board.columns.some((item) => item.id === archived.previousColumnId)
            ? archived.previousColumnId
            : this.store.board.columns[0]?.id;
      if (!columnId) throw this.notFound(request);
      const restored = { id, title: archived.title, columnId };
      this.store.archive = this.store.archive.filter((item) => item.id !== id);
      this.store.board.cards.push(restored);
      return { card: restored };
    }
    if (!card) throw this.notFound(request);
    if (action === 'column' && request.method === 'PUT') {
      const columnId = (request.body as ColumnBody).columnId;
      if (!this.store.board.columns.some((item) => item.id === columnId))
        throw this.notFound(request);
      card.columnId = columnId;
      return { card: this.store.clone(card) };
    }
    if (action === 'complete' && request.method === 'POST') {
      if (!this.store.board.completedColumnId)
        throw errorResponse(request, 409, 'Nie ustawiono kolumny ukończonych.');
      card.columnId = this.store.board.completedColumnId;
      return { card: this.store.clone(card) };
    }
    if (action === 'focus-status' && request.method === 'GET')
      return {
        completed: card.columnId === this.store.board.completedColumnId,
        completionConfigured: this.store.board.completedColumnId !== null,
      };
    if (action === 'content' && request.method === 'GET')
      return { card: this.store.clone(this.store.card(id)!) };
    if (action === 'content' && request.method === 'PUT') {
      try {
        const saved = this.store.save(id, request.body as CardDraft);
        if (!saved) throw this.notFound(request);
        return { card: saved };
      } catch (error) {
        if (error instanceof Error && error.message === 'CONTENT_VERSION_CONFLICT')
          throw errorResponse(request, 409, 'CONTENT_VERSION_CONFLICT');
        throw error;
      }
    }
    if (action === 'images' && request.method === 'POST' && request.body instanceof Blob) {
      const assetId = this.store.id();
      this.store.images.set(`${id}:${assetId}`, request.body);
      return { assetId };
    }
    if (action.startsWith('images/') && request.method === 'GET') {
      const blob = this.store.images.get(`${id}:${decodeURIComponent(action.slice(7))}`);
      if (!blob) throw this.notFound(request);
      return blob;
    }
    throw this.notFound(request);
  }

  private changeFields(change: FieldBody): { fields: unknown[] } {
    const fields = this.store.fields;
    if (change.action === 'addField' && change.name?.trim())
      fields.push({ id: this.store.id(), name: change.name.trim(), tags: [] });
    else if (change.action === 'renameField' && change.fieldId) {
      const field = fields.find((item) => item.id === change.fieldId);
      if (field && change.name?.trim()) field.name = change.name.trim();
    } else if (change.action === 'deleteField' && change.fieldId) {
      this.store.fields = fields.filter((item) => item.id !== change.fieldId);
      for (const [id, detail] of this.store.details) {
        detail.planning = detail.planning
          ? {
              ...detail.planning,
              tags: detail.planning.tags.filter((tag) => tag.fieldId !== change.fieldId),
            }
          : detail.planning;
        this.store.details.set(id, detail);
      }
      for (const [id, planning] of this.store.planning)
        this.store.planning.set(id, {
          ...planning,
          tags: planning.tags.filter((tag) => tag.fieldId !== change.fieldId),
        });
    } else if (change.action === 'addTag' && change.fieldId && change.name?.trim()) {
      const field = fields.find((item) => item.id === change.fieldId);
      if (field) field.tags.push({ id: this.store.id(), name: change.name.trim() });
    } else if (
      (change.action === 'renameTag' || change.action === 'deleteTag') &&
      change.fieldId &&
      change.tagId
    ) {
      const field = fields.find((item) => item.id === change.fieldId);
      if (field)
        field.tags =
          change.action === 'deleteTag'
            ? field.tags.filter((tag) => tag.id !== change.tagId)
            : field.tags.map((tag) =>
                tag.id === change.tagId && change.name?.trim()
                  ? { ...tag, name: change.name.trim() }
                  : tag,
              );
      if (change.action === 'deleteTag') {
        for (const [id, detail] of this.store.details) {
          if (detail.planning)
            detail.planning = {
              ...detail.planning,
              tags: detail.planning.tags.map((tag) =>
                tag.fieldId === change.fieldId
                  ? { ...tag, tagIds: tag.tagIds.filter((tagId) => tagId !== change.tagId) }
                  : tag,
              ),
            };
          this.store.details.set(id, detail);
        }
        for (const [id, planning] of this.store.planning)
          this.store.planning.set(id, {
            ...planning,
            tags: planning.tags.map((tag) =>
              tag.fieldId === change.fieldId
                ? { ...tag, tagIds: tag.tagIds.filter((tagId) => tagId !== change.tagId) }
                : tag,
            ),
          });
      }
    }
    return { fields: this.store.clone(this.store.fields) };
  }
  private cloneResult(result: unknown): unknown {
    return result instanceof Blob
      ? result.slice(0, result.size, result.type)
      : structuredClone(result);
  }
  private notFound(request: HttpRequest<unknown>): HttpErrorResponse {
    return errorResponse(request, 404, 'Nie znaleziono zasobu demonstracyjnego.');
  }
}
