import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createCoverageMap } = require('istanbul-lib-coverage');
const { createInstrumenter } = require('istanbul-lib-instrument');
const root = resolve('.');
const map = createCoverageMap(JSON.parse(await readFile('coverage/browser/coverage-final.json', 'utf8')));
const nodeCoverage = JSON.parse(await readFile('coverage/node/coverage-final.json', 'utf8'));
for (const [file, counters] of Object.entries(nodeCoverage)) {
  // Browser and V8 counters use different statement maps. Prefer the browser map
  // for shared modules; use Node counters for server-only and bootstrap modules.
  if (!map.files().includes(file)) map.addFileCoverage(counters);
}
const instrumenter = createInstrumenter({ parserPlugins: ['typescript', 'decorators-legacy'], esModules: true });

async function includeSources(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) await includeSources(path);
    else if (path.endsWith('.ts') && !/\.(spec|d)\.ts$/.test(path) && !map.files().includes(path)) {
      // Generate zero counters for unimported source, without executing application bootstraps.
      instrumenter.instrumentSync(await readFile(path, 'utf8'), path);
      map.addFileCoverage(instrumenter.lastFileCoverage());
    }
  }
}
await includeSources(resolve('src'));
await mkdir('coverage', { recursive: true });
await writeFile('coverage/coverage-final.json', JSON.stringify(map.toJSON()));
const summary = { total: map.getCoverageSummary().toJSON() };
for (const file of map.files()) summary[relative(root, file)] = map.fileCoverageFor(file).toSummary().toJSON();
await writeFile('coverage/coverage-summary.json', JSON.stringify(summary, null, 2));
let failed = false;
for (const metric of ['lines', 'statements', 'functions', 'branches']) {
  const { covered, total, pct } = summary.total[metric];
  console.log(`${metric}: ${pct}% (${covered}/${total}), required: 100%`);
  if (covered !== total) failed = true;
}
if (failed) process.exitCode = 1;
