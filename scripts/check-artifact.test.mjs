import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkArtifact } from './check-artifact.mjs';
test('accepts a clean publication and rejects dot env, source and secrets embedded in bundles', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'audit-artifact-'));
  try {
    await writeFile(join(dir, 'index.html'), '<h1>App</h1>');
    await checkArtifact(dir, ['test-secret']);
    for (const [name, value] of [
      ['.env', 'test-secret'],
      ['server.ts', 'source'],
      ['main.js', 'const key = "test-secret"'],
    ]) {
      await writeFile(join(dir, name), value);
      await assert.rejects(checkArtifact(dir, ['test-secret']));
      await rm(join(dir, name));
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
