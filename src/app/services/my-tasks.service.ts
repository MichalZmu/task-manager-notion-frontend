import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Subject, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TaskColumn {
  id: string;
  name: string;
}

export interface OwnTaskCard {
  id: string;
  title: string;
  columnId: string;
}

export interface ArchivedTaskCard {
  id: string;
  title: string;
  previousColumnId: string | null;
  archivedAt: string;
}

export interface MyTasksBoard {
  columns: TaskColumn[];
  completedColumnId: string | null;
  cards: OwnTaskCard[];
}

export type CardBlock =
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'list'; style: 'ordered' | 'unordered'; items: string[] }
  | { id: string; type: 'image'; assetId: string };

export interface CardContent {
  schemaVersion: 1;
  blocks: CardBlock[];
}

export interface TagField {
  id: string;
  name: string;
  tags: { id: string; name: string }[];
}
export interface CardPlanning {
  dueDate: string | null;
  dueTime: string | null;
  priority: 'low' | 'medium' | 'high' | null;
  estimateMinutes: number | null;
  tags: { fieldId: string; tagIds: string[] }[];
}
export const emptyCardPlanning = (): CardPlanning => ({
  dueDate: null,
  dueTime: null,
  priority: null,
  estimateMinutes: null,
  tags: [],
});
export type TagFieldChange =
  | { action: 'addField'; name: string }
  | { action: 'renameField'; fieldId: string; name: string }
  | { action: 'deleteField'; fieldId: string; confirm?: boolean }
  | { action: 'addTag'; fieldId: string; name: string }
  | { action: 'renameTag'; fieldId: string; tagId: string; name: string }
  | { action: 'deleteTag'; fieldId: string; tagId: string; confirm?: boolean };

export interface CardDetails extends OwnTaskCard {
  planning?: CardPlanning;
  version: number;
  content: CardContent;
}

export type CardDraft = Pick<CardDetails, 'title' | 'version' | 'content' | 'planning'>;

@Injectable({ providedIn: 'root' })
export class MyTasksService {
  private readonly http = inject(HttpClient);
  private readonly focusChanges = new Subject<{
    token: string;
    cardId?: string;
    completed?: boolean;
  }>();
  private readonly fieldChanges = new Subject<{ token: string; fields: TagField[] }>();
  readonly fieldChanges$ = this.fieldChanges.asObservable();
  readonly focusChanges$ = this.focusChanges.asObservable();
  private readonly base = `${environment.apiUrl}/api/my-tasks`;

  getTagFields(token: string) {
    return this.http.get<{ fields: TagField[] }>(`${this.base}/fields`, this.options(token));
  }
  changeTagFields(token: string, change: TagFieldChange) {
    return this.http
      .post<{ fields: TagField[] }>(`${this.base}/fields`, change, this.options(token))
      .pipe(tap(({ fields }) => this.fieldChanges.next({ token, fields })));
  }

  load(token: string) {
    return this.http.get<{ board: MyTasksBoard }>(this.base, this.options(token));
  }

  addColumn(token: string, name: string) {
    return this.http.post<{ column: TaskColumn }>(
      `${this.base}/columns`,
      { name },
      this.options(token),
    );
  }

  reorderColumns(token: string, columnIds: string[]) {
    return this.http.put<{ columns: TaskColumn[] }>(
      `${this.base}/columns/order`,
      { columnIds },
      this.options(token),
    );
  }

  deleteColumn(token: string, id: string) {
    return this.http
      .delete<{
        completedColumnId: string | null;
      }>(`${this.base}/columns/${encodeURIComponent(id)}`, this.options(token))
      .pipe(tap(() => this.focusChanges.next({ token })));
  }

  setCompletedColumn(token: string, columnId: string | null) {
    return this.http
      .put<{
        completedColumnId: string | null;
      }>(`${this.base}/completed-column`, { columnId }, this.options(token))
      .pipe(tap(() => this.focusChanges.next({ token })));
  }

  addCard(token: string, columnId: string, title: string) {
    return this.http.post<{ card: OwnTaskCard }>(
      `${this.base}/cards`,
      { columnId, title },
      this.options(token),
    );
  }

  moveCard(token: string, id: string, columnId: string) {
    return this.http
      .put<{
        card: OwnTaskCard;
      }>(`${this.base}/cards/${encodeURIComponent(id)}/column`, { columnId }, this.options(token))
      .pipe(tap(() => this.focusChanges.next({ token, cardId: id })));
  }

  getArchive(token: string) {
    return this.http.get<{ cards: ArchivedTaskCard[] }>(
      `${this.base}/archive`,
      this.options(token),
    );
  }

  archiveCard(token: string, id: string) {
    return this.http
      .post<{ card: ArchivedTaskCard }>(`${this.cardUrl(id)}/archive`, {}, this.options(token))
      .pipe(tap(() => this.focusChanges.next({ token, cardId: id })));
  }

  restoreCard(token: string, id: string, columnId?: string) {
    return this.http
      .post<{
        card: OwnTaskCard;
      }>(`${this.cardUrl(id)}/restore`, columnId ? { columnId } : {}, this.options(token))
      .pipe(tap(() => this.focusChanges.next({ token, cardId: id })));
  }

  completeCard(token: string, id: string) {
    return this.http
      .post<{ card: OwnTaskCard }>(`${this.cardUrl(id)}/complete`, {}, this.options(token))
      .pipe(tap(() => this.focusChanges.next({ token, cardId: id, completed: true })));
  }

  getFocusStatus(token: string, id: string) {
    return this.http.get<{ completed: boolean; completionConfigured: boolean }>(
      `${this.cardUrl(id)}/focus-status`,
      this.options(token),
    );
  }

  getDetails(token: string, id: string) {
    return this.http.get<{ card: CardDetails }>(`${this.cardUrl(id)}/content`, this.options(token));
  }

  saveDetails(token: string, id: string, draft: CardDraft) {
    return this.http.put<{ card: CardDetails }>(
      `${this.cardUrl(id)}/content`,
      draft,
      this.options(token),
    );
  }

  uploadImage(token: string, id: string, file: File) {
    return this.http.post<{ assetId: string }>(`${this.cardUrl(id)}/images`, file, {
      headers: { ...this.options(token).headers, 'Content-Type': file.type },
    });
  }

  getImage(token: string, id: string, assetId: string) {
    return this.http.get(`${this.cardUrl(id)}/images/${encodeURIComponent(assetId)}`, {
      ...this.options(token),
      responseType: 'blob',
    });
  }

  private cardUrl(id: string) {
    return `${this.base}/cards/${encodeURIComponent(id)}`;
  }

  private options(token: string) {
    return { headers: { Authorization: `Bearer ${token}` } };
  }
}
