import { Component, ElementRef, OnDestroy, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type EditorJS from '@editorjs/editorjs';
import type { BlockToolConstructable, OutputData } from '@editorjs/editorjs';
import { Editor, NgxEditorComponent } from 'ngx-editor';
import { schema as defaultSchema } from 'ngx-editor/schema';
import { Schema, type Node as ProseMirrorNode } from 'prosemirror-model';
import { DemoStorage } from './demo-storage';

type Candidate = 'editorjs' | 'ngx';
type BlockType = 'text' | 'list' | 'image';

const blockSchema = new Schema({
  nodes: defaultSchema.spec.nodes.update('image', {
    ...defaultSchema.spec.nodes.get('image')!,
    inline: false,
    group: 'block',
    atom: true,
  }),
  marks: defaultSchema.spec.marks,
});

@Component({
  selector: 'app-root',
  imports: [FormsModule, NgxEditorComponent],
  templateUrl: './block-editor-demo.html',
})
export class BlockEditorDemo implements OnDestroy {
  readonly holder = viewChild.required<ElementRef<HTMLElement>>('holder');
  private readonly storage = new DemoStorage();
  private js?: EditorJS;
  private saveTimer?: ReturnType<typeof setTimeout>;
  private revision = 0;
  private savedRevision = 0;

  candidate: Candidate = 'editorjs';
  opened = false;
  loading = false;
  title = '';
  blockIndex = 0;
  blocks: number[] = [];
  ngx?: Editor;
  rejectNext = false;
  status = '';
  error = false;

  get savedJson() {
    return this.storage.preview(this.candidate);
  }

  async open() {
    if (this.opened) return;
    this.opened = true;
    this.loading = true;
    this.error = false;
    this.blockIndex = 0;
    this.revision = this.savedRevision = 0;
    const saved = this.storage.read(this.candidate);
    this.status = saved ? 'Wczytano zapis' : '';
    this.title = saved?.title ?? 'Próba edytora';
    try {
      if (this.candidate === 'editorjs') {
        const [{ default: EditorJs }, { default: List }, { default: Image }] = await Promise.all([
          import('@editorjs/editorjs'), import('@editorjs/list'), import('@editorjs/image'),
        ]);
        const editor = new EditorJs({
          holder: this.holder().nativeElement,
          data: (saved?.content as OutputData | undefined) ?? {
            blocks: [{ type: 'paragraph', data: { text: 'Przykładowy akapit' } }],
          },
          tools: {
            list: List as unknown as BlockToolConstructable,
            image: {
              class: Image as unknown as BlockToolConstructable,
              config: {
                uploader: { uploadByFile: async (file: File) => ({ success: 1, file: this.storage.upload(file) }) },
              },
            },
          },
          onChange: () => this.changed(),
        });
        this.js = editor;
        await editor.isReady;
      } else {
        this.ngx = new Editor({
          schema: blockSchema,
          features: { resizeImage: false },
          content: (saved?.content as Record<string, unknown> | undefined) ?? {
            type: 'doc',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Przykładowy akapit' }] }],
          },
        });
        this.ngx.view.setProps({
          handlePaste: (_view, event) => {
            const image = Array.from(event.clipboardData?.files ?? []).find(file => file.type.startsWith('image/'));
            if (!image) return false;
            this.insert('image', image);
            return true;
          },
        });
        this.ngx.valueChanges.subscribe(() => this.changed());
      }
      this.updateBlocks();
    } catch {
      this.destroyEditors();
      this.opened = false;
      this.error = true;
      this.status = 'Nie udało się uruchomić edytora';
    } finally {
      this.loading = false;
    }
  }

  async close() {
    if (this.revision !== this.savedRevision && !await this.save()) return;
    this.destroyEditors();
    this.opened = false;
  }

  changed() {
    if (this.loading || !this.opened) return;
    this.updateBlocks();
    this.revision++;
    this.error = false;
    this.status = 'Zapisywanie…';
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.save(), 350);
  }

  async save(): Promise<boolean> {
    clearTimeout(this.saveTimer);
    const version = this.revision;
    const title = this.title;
    try {
      const content = this.js ? await this.js.save() : this.ngx?.view.state.doc.toJSON();
      if (version !== this.revision) return false;
      if (this.rejectNext) {
        this.rejectNext = false;
        throw new Error('Symulowany błąd zapisu');
      }
      this.storage.save(this.candidate, { title, content });
      this.savedRevision = version;
      this.error = false;
      this.status = 'Zapisano';
      return true;
    } catch {
      this.error = true;
      this.status = 'Błąd zapisu. Szkic pozostał w edytorze.';
      return false;
    }
  }

  addFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (file) this.insert('image', file);
    input.value = '';
  }

  insert(type: BlockType, file?: File) {
    if (type === 'image' && !file) return;
    const asset = file ? this.storage.upload(file) : undefined;
    if (this.js) {
      const count = this.js.blocks.getBlocksCount();
      if (asset) this.js.blocks.insert('image', { file: asset, caption: '' }, undefined, count, false);
      else if (type === 'list') {
        this.js.blocks.insert('list', {
          style: 'unordered', meta: {}, items: [{ content: 'Element listy', items: [], meta: {} }],
        }, undefined, count, false);
      } else this.js.blocks.insert('paragraph', { text: 'Nowy akapit' }, undefined, count, false);
    } else if (this.ngx) {
      const { view } = this.ngx;
      const { doc, schema } = view.state;
      const node = asset
        ? schema.nodes['image'].create({ src: asset.url })
        : type === 'list'
          ? schema.node('bullet_list', null, [schema.node('list_item', null, [
            schema.node('paragraph', null, [schema.text('Element listy')]),
          ])])
          : schema.node('paragraph', null, [schema.text('Nowy akapit')]);
      view.dispatch(view.state.tr.insert(doc.content.size, node));
    }
    this.changed();
  }

  move(offset: number) {
    const target = this.blockIndex + offset;
    if (target < 0 || target >= this.blocks.length) return;
    if (this.js) this.js.blocks.move(target, this.blockIndex);
    else this.changeNgxBlocks(nodes => {
      const [block] = nodes.splice(this.blockIndex, 1);
      nodes.splice(target, 0, block);
    });
    this.blockIndex = target;
    this.changed();
  }

  remove() {
    if (!this.blocks.length) return;
    if (this.js) this.js.blocks.delete(this.blockIndex);
    else this.changeNgxBlocks(nodes => nodes.splice(this.blockIndex, 1));
    this.changed();
  }

  private updateBlocks() {
    const count = this.js?.blocks.getBlocksCount() ?? this.ngx?.view.state.doc.childCount ?? 0;
    this.blocks = Array.from({ length: count }, (_, index) => index);
    this.blockIndex = Math.min(this.blockIndex, Math.max(0, count - 1));
  }

  private changeNgxBlocks(change: (nodes: ProseMirrorNode[]) => void) {
    if (!this.ngx) return;
    const { view } = this.ngx;
    const { doc, schema } = view.state;
    const nodes: ProseMirrorNode[] = [];
    doc.forEach(node => nodes.push(node));
    change(nodes);
    if (!nodes.length) nodes.push(schema.node('paragraph'));
    view.dispatch(view.state.tr.replaceWith(0, doc.content.size, nodes));
  }

  private destroyEditors() {
    clearTimeout(this.saveTimer);
    this.js?.destroy?.();
    this.js = undefined;
    this.ngx?.destroy();
    this.ngx = undefined;
  }

  ngOnDestroy() {
    this.destroyEditors();
    this.storage.destroy();
  }
}
