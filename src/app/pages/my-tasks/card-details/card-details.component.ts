import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type EditorJS from '@editorjs/editorjs';
import type { BlockToolConstructable } from '@editorjs/editorjs';
import { Observable, firstValueFrom, from, map, mergeMap, toArray } from 'rxjs';
import { ButtonComponent } from '../../../components/button/button.component';
import { AuthService } from '../../../services/auth.service';
import { CardDetails, CardDraft, MyTasksService } from '../../../services/my-tasks.service';
import { CardFieldsComponent } from '../card-fields/card-fields.component';
import { CardPlanning, emptyCardPlanning } from '../../../services/my-tasks.service';
import { fromEditorData, toEditorData } from './card-editor.adapter';

const imageTypes = ['image/png', 'image/jpeg', 'image/webp'];
const imageLimit = 5 * 1024 * 1024;
const saveDelay = 550;

@Component({
  selector: 'app-own-card-details',
  imports: [ButtonComponent, CardFieldsComponent],
  templateUrl: './card-details.component.html',
  styleUrl: './card-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OwnCardDetailsComponent {
  readonly cardId = input.required<string>();
  readonly token = input.required<string>();
  readonly confirmed = output<CardDetails>();
  readonly closed = output<void>();

  private readonly document = inject(DOCUMENT);
  private readonly api = inject(MyTasksService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly holder = viewChild.required<ElementRef<HTMLElement>>('holder');
  private readonly imageUrls = new Map<string, string>();
  private editor?: EditorJS;
  private saved?: CardDraft;
  private revision = 0;
  private confirmedRevision = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private inFlight?: Promise<boolean>;
  private destroyed = false;

  private planningError = '';
  readonly title = signal('');
  readonly planning = signal<CardPlanning>(emptyCardPlanning());
  readonly loading = signal(false);
  readonly ready = signal(false);
  readonly loadError = signal('');
  readonly saveError = signal('');
  readonly uploadError = signal('');
  readonly uploading = signal(0);
  readonly closing = signal(false);
  readonly conflict = signal(false);
  readonly status = signal<'saved' | 'dirty' | 'saving' | 'error'>('saved');
  readonly statusMessage = computed(() => {
    switch (this.status()) {
      case 'saved':
        return 'Zapisano';
      case 'dirty':
        return 'Zmiany czekają na zapis';
      case 'saving':
        return 'Zapisywanie zmian…';
      case 'error':
        return 'Zmiany niezapisane';
    }
  });

  constructor() {
    afterNextRender(() => void this.load());
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      clearTimeout(this.timer);
      this.disposeEditor();
    });
  }

  async load() {
    if (this.loading() || this.ready() || !this.active()) return;
    this.loading.set(true);
    this.loadError.set('');
    try {
      const [{ card }, { default: Editor }, { default: List }, { default: Image }] =
        await Promise.all([
          this.request(this.api.getDetails(this.token(), this.cardId())),
          import('@editorjs/editorjs'),
          import('@editorjs/list'),
          import('@editorjs/image'),
        ]);
      if (!this.active()) return;
      const assetIds = [
        ...new Set(
          card.content.blocks.flatMap((block) => (block.type === 'image' ? [block.assetId] : [])),
        ),
      ];
      const images = await this.request(
        from(assetIds).pipe(
          mergeMap(
            (id) =>
              this.api
                .getImage(this.token(), this.cardId(), id)
                .pipe(map((blob) => ({ id, blob }))),
            4,
          ),
          toArray(),
        ),
      );
      if (!this.active()) return;
      for (const { id, blob } of images) this.imageUrls.set(id, URL.createObjectURL(blob));
      this.title.set(card.title);
      this.planning.set(card.planning ?? emptyCardPlanning());
      this.saved = card;
      this.confirmed.emit(card);

      class LocalImage extends Image {
        static override get pasteConfig() {
          return { files: { mimeTypes: imageTypes } };
        }
      }
      class SimpleList extends List {
        override renderSettings() {
          return [];
        }
      }

      this.editor = new Editor({
        holder: this.holder().nativeElement,
        data: toEditorData(card.content, this.imageUrls),
        inlineToolbar: false,
        placeholder: 'Wpisz treść zadania',
        tools: {
          list: {
            class: SimpleList as unknown as BlockToolConstructable,
            config: { maxLevel: 1, defaultStyle: 'unordered', counterTypes: ['numeric'] },
          },
          image: {
            class: LocalImage as unknown as BlockToolConstructable,
            config: {
              types: imageTypes.join(','),
              features: { caption: false, border: false, background: false, stretch: false },
              buttonContent: 'Wybierz plik',
              uploader: { uploadByFile: (file: File) => this.upload(file) },
            },
          },
        },
        i18n: { messages: { toolNames: { Text: 'Tekst', List: 'Lista', Image: 'Obraz' } } },
        onChange: () => this.changed(),
      });
      await this.editor.isReady;
      if (!this.active()) return;
      this.ready.set(true);
    } catch (error) {
      if (!this.active()) return;
      this.disposeEditor();
      this.loadError.set(this.message(error, 'Nie udało się otworzyć szczegółów karty.'));
    } finally {
      if (this.active()) this.loading.set(false);
    }
  }

  setPlanningValidation(error: string) {
    this.planningError = error;
    this.changed();
  }

  setPlanning(value: CardPlanning) {
    this.planning.set(value);
    this.changed();
  }

  setTitle(value: string) {
    this.title.set(value);
    this.changed();
  }

  editorInput() {
    this.changed();
  }

  async revealEditorMenu(event: FocusEvent) {
    if (!(event.target instanceof HTMLElement)) return;
    const openMenu = '.ce-popover--opened > .ce-popover__container';
    const menu = event.target.closest<HTMLElement>(openMenu);
    const scrollArea = menu?.closest<HTMLElement>('.details-body');
    if (!menu || !scrollArea) return;

    menu.style.setProperty('--editor-menu-space', `${scrollArea.clientHeight}px`);
    // Editor.js opens the menu with a shrunken, shifted keyframe. Measuring it mid-animation
    // scrolls too little and leaves the bottom of the menu clipped by the drawer.
    await Promise.allSettled(menu.getAnimations().map((animation) => animation.finished));
    if (menu.matches(openMenu)) menu.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  async close() {
    if (await this.saveBeforeClose()) this.closed.emit();
  }

  async saveBeforeClose(): Promise<boolean> {
    if (this.closing() || this.uploading()) return false;
    this.closing.set(true);
    if (this.ready()) this.revision++;
    try {
      while (this.active() && this.ready() && this.confirmedRevision !== this.revision) {
        if (!(await this.flush())) return false;
      }
      return this.active();
    } finally {
      if (this.active()) this.closing.set(false);
    }
  }

  discard() {
    if (!this.inFlight && !this.uploading()) this.closed.emit();
  }

  flush(): Promise<boolean> {
    clearTimeout(this.timer);
    if (this.inFlight) return this.inFlight;
    if (this.confirmedRevision === this.revision) return Promise.resolve(true);
    if (!this.ready() || !this.active() || this.uploading() || this.conflict())
      return Promise.resolve(false);

    const revision = this.revision;
    const save = this.persist(revision).finally(() => {
      this.inFlight = undefined;
      if (this.active() && revision !== this.revision) this.schedule();
    });
    this.inFlight = save;
    return save;
  }

  private async persist(revision: number): Promise<boolean> {
    if (!this.editor || !this.saved) return false;
    this.status.set('saving');
    this.saveError.set('');
    let draft: CardDraft | undefined;
    try {
      const title = this.title().trim();
      if (!title) throw new Error('Podaj tytuł zadania.');
      if (this.planningError) throw new Error(this.planningError);
      const content = fromEditorData(this.document, await this.editor.save());
      if (!this.active()) return false;
      if (this.uploading()) return false;
      draft = {
        title,
        content,
        planning: structuredClone(this.planning()),
        version: this.saved.version,
      };
      if (this.sameDraft(draft, this.saved)) {
        this.confirmedRevision = revision;
      } else {
        if (new TextEncoder().encode(JSON.stringify(draft)).length > 100 * 1024) {
          throw new Error('Treść karty jest za długa. Skróć tekst i spróbuj ponownie.');
        }
        const { card } = await this.request(
          this.api.saveDetails(this.token(), this.cardId(), draft),
        );
        if (!this.active()) return false;
        this.accept(card, revision);
      }
      this.status.set(revision === this.revision ? 'saved' : 'dirty');
      return true;
    } catch (error) {
      if (!this.active()) return false;
      if (
        draft &&
        error instanceof HttpErrorResponse &&
        error.status === 409 &&
        error.error?.code !== 'TAG_CONFIGURATION_CHANGED'
      ) {
        // The previous attempt may have succeeded even if its response was lost.
        try {
          const { card } = await this.request(this.api.getDetails(this.token(), this.cardId()));
          if (!this.active()) return false;
          if (this.sameDraft(draft, card)) {
            this.accept(card, revision);
            this.status.set(revision === this.revision ? 'saved' : 'dirty');
            return true;
          }
          this.conflict.set(true);
        } catch {
          /* Keep the draft if the current server version cannot be checked. */
        }
      }
      if (!this.active()) return false;
      this.status.set('error');
      this.saveError.set(
        this.conflict()
          ? 'Karta zmieniła się w innym oknie. Zachowaj potrzebny tekst i otwórz kartę ponownie, aby wczytać zapisaną wersję.'
          : this.message(error, 'Nie udało się zapisać zmian. Spróbuj ponownie.'),
      );
      return false;
    }
  }

  private changed() {
    if (!this.ready() || !this.active()) return;
    this.revision++;
    if (!this.inFlight && !this.conflict()) {
      this.status.set('dirty');
      this.saveError.set('');
    }
    this.schedule();
  }

  private schedule() {
    clearTimeout(this.timer);
    if (
      !this.inFlight &&
      !this.uploading() &&
      !this.conflict() &&
      this.revision !== this.confirmedRevision
    ) {
      this.timer = setTimeout(() => void this.flush(), saveDelay);
    }
  }

  private async upload(file: File) {
    if (!this.active()) return { success: 0 } as const;
    this.uploadError.set('');
    if (!imageTypes.includes(file.type) || !file.size || file.size > imageLimit) {
      this.uploadError.set('Wybierz obraz PNG, JPEG lub WebP o wielkości do 5 MB.');
      return { success: 0 } as const;
    }

    this.uploading.update((count) => count + 1);
    clearTimeout(this.timer);
    try {
      const { assetId } = await this.request(
        this.api.uploadImage(this.token(), this.cardId(), file),
      );
      if (!this.active()) return { success: 0 } as const;
      const url = URL.createObjectURL(file);
      this.imageUrls.set(assetId, url);
      return { success: 1, file: { assetId, url } } as const;
    } catch (error) {
      if (this.active()) this.uploadError.set(this.message(error, 'Nie udało się wysłać obrazu.'));
      return { success: 0 } as const;
    } finally {
      if (this.active()) {
        this.uploading.update((count) => count - 1);
        this.schedule();
      }
    }
  }

  private accept(card: CardDetails, revision: number) {
    this.saved = card;
    this.confirmedRevision = revision;
    this.confirmed.emit(card);
  }

  private sameDraft(a: CardDraft, b: CardDraft) {
    return (
      a.title === b.title &&
      JSON.stringify(a.content) === JSON.stringify(b.content) &&
      JSON.stringify(a.planning ?? emptyCardPlanning()) ===
        JSON.stringify(b.planning ?? emptyCardPlanning())
    );
  }

  private message(error: unknown, fallback: string) {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        if (this.active()) this.auth.logout();
        return 'Sesja wygasła. Zaloguj się ponownie.';
      }
      return typeof error.error?.error === 'string' ? error.error.error : fallback;
    }
    return error instanceof Error ? error.message : fallback;
  }

  private active() {
    return !this.destroyed && this.auth.getToken() === this.token();
  }

  private request<T>(response: Observable<T>) {
    return firstValueFrom(response.pipe(takeUntilDestroyed(this.destroyRef)));
  }

  private disposeEditor() {
    const editor = this.editor;
    this.editor = undefined;
    if (editor)
      void editor.isReady.then(
        () => editor.destroy(),
        () => undefined,
      );
    for (const url of this.imageUrls.values()) URL.revokeObjectURL(url);
    this.imageUrls.clear();
  }
}
