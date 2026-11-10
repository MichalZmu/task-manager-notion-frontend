type SavedDraft = { title: string; content?: object };

export class DemoStorage {
  private readonly assets = new Map<string, string>();
  private readonly documents = new Map<string, string>();

  upload(file: Blob) {
    const id = crypto.randomUUID();
    const url = URL.createObjectURL(file);
    this.assets.set(id, url);
    return { id, url };
  }

  save(editor: string, draft: SavedDraft) {
    const ids = new Map([...this.assets].map(([id, url]) => [url, id]));
    this.documents.set(editor, JSON.stringify(draft, (key, value) =>
      (key === 'src' || key === 'url') && ids.has(value) ? `asset:${ids.get(value)}` : value, 2));
  }

  read(editor: string): SavedDraft | undefined {
    const json = this.documents.get(editor);
    if (!json) return undefined;
    return JSON.parse(json, (key, value) =>
      (key === 'src' || key === 'url') && typeof value === 'string' && value.startsWith('asset:')
        ? this.assets.get(value.slice(6))
        : value);
  }

  preview(editor: string) {
    return this.documents.get(editor) ?? '';
  }

  destroy() {
    for (const url of this.assets.values()) URL.revokeObjectURL(url);
  }
}
