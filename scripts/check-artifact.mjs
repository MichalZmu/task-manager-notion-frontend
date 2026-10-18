import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
export async function checkArtifact(directory, markers = []) {
  const problems = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(path);
        continue;
      }
      if (
        /^\.env(?:\.|$)|^\.DS_Store$/.test(entry.name) ||
        /\.(ts|scss|map)$/.test(entry.name) ||
        entry.name.includes('.spec.') ||
        /^(server|controllers|routes|models)$/.test(basename(dir))
      )
        problems.push('Niedozwolony plik w artefakcie');
      const body = await readFile(path);
      if (markers.some((marker) => marker && body.includes(Buffer.from(marker))))
        problems.push('Poufny znacznik w artefakcie');
      if (
        /\.(js|json|html|txt)$/.test(extname(path)) &&
        /(?:MONGO_URI|JWT_SECRET|NOTION_KEY)\s*[:=]\s*["'][^"']+/.test(body.toString())
      )
        problems.push('Konfiguracja serwera w artefakcie');
    }
  }
  await stat(directory);
  await walk(directory);
  if (problems.length)
    throw new Error(
      `Artefakt odrzucony (${problems.length} problemów). Wartości poufne nie są wypisywane.`,
    );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Read quarantined legacy config only to compare bytes; never print its contents.
  const markers = ['AUDIT_SECRET_FIXTURE_DO_NOT_PUBLISH'];
  try {
    const env = await readFile(
      new URL('../../../task-manager-notion/.env.frontend-quarantine', import.meta.url),
      'utf8',
    );
    for (const line of env.split('\n')) {
      const match = line.match(/^\s*(?:export\s+)?[A-Z_]+\s*=\s*(.+?)\s*$/);
      if (match) {
        const value = match[1].replace(/^['"]|['"]$/g, '');
        if (value.length >= 8) markers.push(value);
      }
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await checkArtifact(
    resolve(process.argv[2] ?? 'dist/task-manager-notion-frontend/browser'),
    markers,
  );
  console.log('Artefakt publikacji sprawdzony.');
}
