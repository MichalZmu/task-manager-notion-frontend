import type { OutputData } from '@editorjs/editorjs';
import type { CardBlock, CardContent } from '../../../services/my-tasks.service';

function escapeText(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\n', '<br>');
}

function readText(document: Document, html: unknown): string {
  const template = document.createElement('template');
  template.innerHTML = typeof html === 'string' ? html : '';
  for (const br of template.content.querySelectorAll('br')) br.replaceWith('\n');
  return template.content.textContent ?? '';
}

export function toEditorData(content: CardContent, images: Map<string, string>): OutputData {
  return {
    blocks: content.blocks.map((block) => {
      switch (block.type) {
        case 'text':
          return { id: block.id, type: 'paragraph', data: { text: escapeText(block.text) } };
        case 'list':
          return {
            id: block.id,
            type: 'list',
            data: {
              style: block.style,
              meta: {},
              items: block.items.map((item) => ({
                content: escapeText(item),
                items: [],
                meta: {},
              })),
            },
          };
        case 'image':
          return {
            id: block.id,
            type: 'image',
            data: { file: { assetId: block.assetId, url: images.get(block.assetId) } },
          };
      }
    }),
  };
}

export function fromEditorData(document: Document, data: OutputData): CardContent {
  const blocks: CardBlock[] = [];
  for (const { id, type, data: fields } of data.blocks) {
    if (!id) throw new Error('Nie udało się odczytać bloku.');
    if (type === 'paragraph') {
      const text = readText(document, fields.text);
      if (text.trim()) blocks.push({ id, type: 'text', text });
    } else if (type === 'list') {
      const items = readListItems(document, fields.items);
      if (items.some((item) => item.trim())) {
        blocks.push({
          id,
          type: 'list',
          style: fields.style === 'ordered' ? 'ordered' : 'unordered',
          items,
        });
      }
    } else if (type === 'image' && typeof fields.file?.assetId === 'string') {
      blocks.push({ id, type, assetId: fields.file.assetId });
    }
  }
  return { schemaVersion: 1, blocks };
}

function readListItems(document: Document, items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  return items.flatMap((item) =>
    typeof item === 'string'
      ? [readText(document, item)]
      : [readText(document, item?.content), ...readListItems(document, item?.items)],
  );
}
