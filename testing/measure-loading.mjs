import { once } from 'node:events';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { createFrontendServer } from './e2e/static-server.mjs';
import { browserEnvironment } from './e2e/browser-environment.mjs';
import { run } from './e2e/support.mjs';

const label = process.argv[2];
if (!['before', 'after'].includes(label)) throw new Error('Usage: node testing/measure-loading.mjs before|after');
const directory = resolve('docs/implementations/prezentacja-projektu-i-demo/performance');
await mkdir(directory, { recursive: true });
const dist = resolve('dist/task-manager-notion-frontend/browser');
const index = await readFile(resolve(dist, 'index.html'), 'utf8');
const initialNames = [...index.matchAll(/(?:src|href)="([^"/]+\.(?:js|css))"/g)].map(match => match[1]);
// Follow static JS imports; dynamic import() screens stay outside the initial closure.
for (let index = 0; index < initialNames.length; index++) {
  const name = initialNames[index];
  if (!name.endsWith('.js')) continue;
  const source = await readFile(resolve(dist, name), 'utf8');
  for (const match of source.matchAll(/\b(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) {
    if (!initialNames.includes(match[1])) initialNames.push(match[1]);
  }
}
const files = [];
for (const name of (await readdir(dist)).filter(name => /\.(js|css)$/.test(name)).sort()) {
  const bytes = await readFile(resolve(dist, name));
  files.push({ name, bytes: bytes.length, gzipBytes: gzipSync(bytes).length, initial: initialNames.includes(name) });
}
const fingerprint = createHash('sha256');
async function hashSources(path) {
  for (const item of (await readdir(path, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = resolve(path, item.name);
    if (item.isDirectory()) await hashSources(file);
    else { fingerprint.update(file.replace(process.cwd(), '')); fingerprint.update(await readFile(file)); }
  }
}
await hashSources(resolve('src'));
const initScript = resolve(tmpdir(), `task-manager-ready-${randomUUID()}.js`);
await writeFile(initScript, `(() => {
  const observer = new MutationObserver(() => {
    if (document.querySelector('.demo-entry a') || document.querySelector('.board-viewport .task-title')) {
      window.__taskManagerReady = performance.now(); observer.disconnect();
    }
  }); observer.observe(document, {subtree:true,childList:true});
})();`);
const server = createFrontendServer(dist, 1);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(PATH|HOME|TMPDIR|TEMP|TMP|SystemRoot|CHROME_BIN|AGENT_BROWSER_EXECUTABLE_PATH)$/.test(key)));
const samples = [];
const parse = value => { const parsed = JSON.parse(value); return typeof parsed === 'string' ? JSON.parse(parsed) : parsed; };
try {
  for (const [profile, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    for (const path of ['/auth/login', '/demo']) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        const session = `loading-${label}-${randomUUID()}`;
        const browser = (...args) => run(resolve('node_modules/.bin/agent-browser'), ['--session', session, ...args], { env: browserEnvironment(env, process.env), timeout: 30000 });
        try {
          await browser('open', '--init-script', initScript);
          await browser('set', 'viewport', String(width), String(height));
          await browser('vitals', `${origin}${path}`, '--json');
          await browser('wait', '--fn', 'typeof window.__taskManagerReady === "number"');
          const vitals = JSON.parse(await browser('vitals', '--json')).data;
          const details = parse(await browser('eval', `JSON.stringify({
            readyMs: window.__taskManagerReady, userAgent:navigator.userAgent,
            navigation:performance.getEntriesByType('navigation')[0].toJSON(),
            resources:performance.getEntriesByType('resource').map(r=>({name:r.name.replace(location.origin,''),type:r.initiatorType,duration:r.duration,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize,decodedBodySize:r.decodedBodySize})),
            overflow:document.documentElement.scrollWidth>innerWidth
          })`));
          samples.push({ profile, width, height, path, attempt, vitals, ...details });
          console.log(`${label} ${profile} ${path} ${attempt}: ready=${details.readyMs.toFixed(1)}ms FCP=${vitals.fcp}ms LCP=${vitals.lcp?.startTime}ms`);
        } finally { await browser('close').catch(() => {}); }
      }
    }
  }
  const median = numbers => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];
  const medians = [];
  for (const profile of ['desktop', 'mobile']) for (const path of ['/auth/login', '/demo']) {
    const group = samples.filter(sample => sample.profile === profile && sample.path === path);
    medians.push({ profile, path, readyMs:median(group.map(s=>s.readyMs)), fcpMs:median(group.map(s=>s.vitals.fcp)), lcpMs:median(group.map(s=>s.vitals.lcp.startTime)), cls:median(group.map(s=>s.vitals.cls.score)), ttfbMs:median(group.map(s=>s.vitals.ttfb)), inpMs:group.every(s=>s.vitals.inp===null)?null:median(group.map(s=>s.vitals.inp).filter(Number.isFinite)) });
  }
  const report = { label, date:new Date().toISOString(), node:process.version, agentBrowser:await run(resolve('node_modules/.bin/agent-browser'), ['--version']), baseCommit:await run('git',['rev-parse','HEAD']), sourceSha256:fingerprint.digest('hex'), conditions:'Production static frontend; localhost; no API or MongoDB; new browser session per sample; no-store HTTP; default CPU/network; mobile viewport without throttling; INP null when no interactions.', initial:{bytes:files.filter(f=>f.initial).reduce((n,f)=>n+f.bytes,0),gzipBytes:files.filter(f=>f.initial).reduce((n,f)=>n+f.gzipBytes,0)}, files, medians, samples };
  await writeFile(resolve(directory, `${label}.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ initial:report.initial, medians }, null, 2));
} finally { server.closeAllConnections(); await new Promise(resolve=>server.close(resolve)); }
