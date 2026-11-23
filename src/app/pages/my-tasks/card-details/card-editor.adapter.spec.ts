import { fromEditorData, toEditorData } from './card-editor.adapter';
import { CardContent } from '../../../services/my-tasks.service';

describe('Editor content adapter', () => {
  it('treats unavailable document text as empty', () => {
    const template = document.createElement('template');
    spyOnProperty(template.content as any, 'textContent', 'get').and.returnValue(null);
    const doc = { createElement: () => template } as unknown as Document;
    expect(
      fromEditorData(doc, { blocks: [{ id: 'text', type: 'paragraph', data: { text: '' } }] })
        .blocks,
    ).toEqual([]);
  });
  it('round-trips plain text, ordered lists and owned images without interpreting markup', () => {
    const content: CardContent = {
      schemaVersion: 1,
      blocks: [
        { id: 'text', type: 'text', text: '<b>literal</b> & text\nNext line' },
        { id: 'list', type: 'list', style: 'ordered', items: ['<tag>', 'two\nlines'] },
        { id: 'image', type: 'image', assetId: 'asset' },
      ],
    };
    const data = toEditorData(content, new Map([['asset', 'blob:owned-image']]));
    expect(data.blocks[0].data.text).toContain('&lt;b&gt;');
    expect(data.blocks[2].data.file.url).toBe('blob:owned-image');
    expect(fromEditorData(document, data)).toEqual(content);
    expect(toEditorData(content, new Map()).blocks[2].data.file.url).toBeUndefined();
  });

  it('flattens nested lists, keeps nonempty text and ignores incomplete or unsupported blocks', () => {
    const result = fromEditorData(document, {
      blocks: [
        { id: 'plain', type: 'paragraph', data: { text: '  ' } },
        { id: 'invalid-text', type: 'paragraph', data: { text: 12 } },
        {
          id: 'list',
          type: 'list',
          data: {
            items: ['first', { content: 'second', items: [{ content: 'third' }, null] }],
            style: 'unsupported',
          },
        },
        { id: 'empty-list', type: 'list', data: { items: [' '] } },
        { id: 'invalid-list', type: 'list', data: { items: 'invalid' } },
        { id: 'image', type: 'image', data: { file: {} } },
        { id: 'missing-file', type: 'image', data: {} },
        { id: 'unsupported', type: 'video', data: {} },
      ],
    });
    expect(result).toEqual({
      schemaVersion: 1,
      blocks: [
        { id: 'list', type: 'list', style: 'unordered', items: ['first', 'second', 'third', ''] },
      ],
    });
    expect(() =>
      fromEditorData(document, { blocks: [{ type: 'paragraph', data: { text: 'missing ID' } }] }),
    ).toThrowError('Nie udało się odczytać bloku.');
  });
});
