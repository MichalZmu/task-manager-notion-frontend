import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createFrontendServer } from './e2e/static-server.mjs';
import { browserEnvironment } from './e2e/browser-environment.mjs';
import { run } from './e2e/support.mjs';

// This browser test serves only the frontend artifact. No backend or database is started.
const artifacts = resolve('test-results/demo');
await mkdir(artifacts, { recursive: true });
const server = createFrontendServer(resolve('dist/task-manager-notion-frontend/browser'), 1);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = `http://127.0.0.1:${server.address().port}`;
const session = `standalone-demo-${randomUUID()}`;
const visitorSession = `${session}-visitor`;
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) =>
    /^(PATH|HOME|TMPDIR|TEMP|TMP|SystemRoot|CHROME_BIN|AGENT_BROWSER_EXECUTABLE_PATH)$/.test(key),
  ),
);
const browser = (...args) =>
  run(resolve('node_modules/.bin/agent-browser'), ['--session', session, ...args], {
    env: browserEnvironment(env, process.env),
    timeout: 30000,
  });
const visitor = (...args) =>
  run(resolve('node_modules/.bin/agent-browser'), ['--session', visitorSession, ...args], {
    env: browserEnvironment(env, process.env),
    timeout: 30000,
  });
const fingerprint = createHash('sha256');
const builtDirectory = resolve('dist/task-manager-notion-frontend/browser');
for (const file of (await readdir(builtDirectory)).filter(name => /\.(js|css)$/.test(name)).sort()) {
  fingerprint.update(file);
  fingerprint.update(await readFile(resolve(builtDirectory, file)));
}
const version = { baseCommit: await run('git', ['rev-parse', 'HEAD']), artifactSha256: fingerprint.digest('hex') };
const click = async (name) => {
  await browser('wait', '--fn', `Array.from(document.querySelectorAll('button')).some(e => !e.disabled && (e.textContent.replace(/\\s+/g, ' ').trim().endsWith(${JSON.stringify(name)}) || e.getAttribute('aria-label') === ${JSON.stringify(name)}))`);
  return browser('find', 'role', 'button', 'click', '--name', name, '--exact');
};
const menu = async (name) => {
  await browser('wait', '[role=menuitem]');
  await browser('find', 'role', 'menuitem', 'click', '--name', name, '--exact');
};
const read = async (expression) => {
  const value = JSON.parse(await browser('eval', `JSON.stringify(${expression})`));
  return typeof value === 'string' ? JSON.parse(value) : value;
};
const navigate = async (path) => {
  const drawerTarget = `app-side-navigation nav[aria-label="Nawigacja główna"] a[href="/demo/${path}"]`;
  const isMobile = await read('getComputedStyle(document.querySelector("app-toolbar nav")).display === "none"');
  if (isMobile) {
    await browser('wait', '--fn', '!document.querySelector(".p-drawer-mask")');
    await browser('click', 'button[aria-controls="main-navigation"]');
    await browser('wait', drawerTarget);
    await browser('click', drawerTarget);
    await browser(
      'wait',
      '--fn',
      'document.querySelector("button[aria-controls=main-navigation]")?.getAttribute("aria-expanded") === "false"',
    );
    await browser('wait', '--fn', '!document.querySelector(".p-drawer-mask")');
    return;
  }
  const target = `app-toolbar nav[aria-label="Nawigacja główna"] a[href="/demo/${path}"]`;
  await browser('scrollintoview', target);
  await browser('click', target);
};
const assertIsolated = async () => {
  const result = await read(`({
    alerts: [...document.querySelectorAll('[role=alert]')].map(e=>e.textContent.trim()).filter(Boolean),
    api: performance.getEntriesByType('resource').filter(e=>e.name.includes('/api/')).map(e=>e.name),
    token: JSON.parse(localStorage.getItem('auth_token')).token,
    pathname: location.pathname
  })`);
  assert.deepEqual(result.alerts, [], 'Demo must not show service errors');
  assert.deepEqual(result.api, [], 'Demo must not send real API requests');
  assert.equal(result.token, 'existing-account-fixture', 'Demo must preserve an existing account');
  assert.ok(result.pathname.startsWith('/demo/'), 'Demo navigation must stay in its route tree');
};
const closeCard = async () => {
  await browser(
    'wait',
    '--fn',
    `(() => {
    const panel = document.querySelector('#my-tasks-task-panel');
    return panel && panel.getBoundingClientRect().right <= innerWidth &&
      panel.getAnimations({subtree:true}).every(a=>a.playState==='finished');
  })()`,
  );
  await click('Zamknij panel zadania');
  await browser('wait', '--fn', "!document.querySelector('.p-drawer-mask')");
};
try {
  await browser('open', 'about:blank');
  // Block API requests even if a future regression escapes the in-memory transport.
  await browser('network', 'route', '**/api/**', '--abort');
  await browser('set', 'viewport', '1280', '900');
  await browser('open', `${url}/demo`);
  await browser('wait', '--text', 'Przygotować plan tygodnia');
  await browser('open', `${url}/demo/habitica-tasks/5d5f00aa-63dd-4a1a-8dbe-000000000001/progress`);
  await browser('wait', '--text', 'Przykład demonstracyjny — bez wywoływania OpenAI.');
  await browser('wait', '--text', 'Proponowany następny krok');
  assert.equal(await read("document.querySelector('app-task-resumption button[appButton=primary]').disabled"), true);
  await browser('click', 'app-task-resumption .sources button');
  await browser('wait', '[data-ai-source]');
  assert.ok((await browser('get', 'text', '[data-ai-source]')).includes('Dopracować historię produktu'));
  await browser('screenshot', resolve(artifacts, 'ai-demo.png'));
  await browser('open', `${url}/demo`);
  await browser('wait', '--text', 'Przygotować plan tygodnia');
  await browser(
    'eval',
    `localStorage.setItem('auth_token', JSON.stringify({token:'existing-account-fixture',expirationTime:'2099-01-01T00:00:00Z'}))`,
  );
  await click('Dodaj kolumnę');
  await browser('wait', '#my-tasks-column-name');
  await browser('fill', '#my-tasks-column-name', 'Demo E2E');
  await browser('press', 'Enter');
  await browser('wait', '--text', 'Demo E2E');
  await browser('click', '.lane:last-child .add-card');
  await browser('wait', '#my-tasks-new-task-title');
  await browser('fill', '#my-tasks-new-task-title', 'Zadanie demo E2E');
  await browser('press', 'Enter');
  await browser('wait', '#own-task-title');
  await browser('fill', '#own-task-title', 'Zadanie demo po edycji');
  await closeCard();
  await browser('wait', '--text', 'Zadanie demo po edycji');
  await click('Opcje zadania: Zadanie demo po edycji');
  await menu('Przenieś do: W trakcie');
  await browser('wait', '--fn', "document.querySelector('.lane:nth-child(2)')?.textContent.includes('Zadanie demo po edycji') === true");
  await assertIsolated();

  // A second browser has its own seed, even while the first one keeps edits.
  await visitor('open');
  await visitor('network', 'route', '**/api/**', '--abort');
  await visitor('open', `${url}/demo`);
  await visitor('wait', '--text', 'Przygotować plan tygodnia');
  assert.equal((await visitor('get', 'text', 'body')).includes('Zadanie demo po edycji'), false);
  assert.equal(await visitor('eval', "localStorage.getItem('auth_token')"), 'null');
  assert.equal(await visitor('eval', "performance.getEntriesByType('resource').some(r=>r.name.includes('/api/'))"), 'false');
  await visitor('close');

  await navigate('habitica-tasks');
  await browser('wait', '[role=tab]');
  await click('Dodaj To Do');
  await browser('wait', '[role=dialog] input[formcontrolname=text]');
  await browser('fill', '[role=dialog] input[formcontrolname=text]', 'To Do demo E2E');
  await click('Zapisz To Do');
  await browser('wait', '--text', 'To Do demo E2E');
  await assertIsolated();

  await navigate('routines');
  await browser('wait', 'h1');
  await browser('wait', '--text', 'Poranek');
  await click('Dodaj nawyki do rutyny: Poranek');
  await browser('wait', '.routine-card:first-child p-multiselect');
  await browser('click', '.routine-card:first-child p-multiselect');
  await browser('wait', '.routine-habits-panel [role=option]');
  await browser('fill', '.routine-habits-panel [role=searchbox]', 'kilka stron');
  await browser('click', '.routine-habits-panel [role=option]');
  await browser('click', '.routine-habits-panel [role=searchbox]');
  await browser('press', 'Escape');
  await browser('wait', '--fn', "!document.querySelector('.routine-habits-panel')");
  await browser('click', '.routine-card:first-child .habit-picker > button:first-of-type');
  await browser(
    'wait',
    '--fn',
    "document.querySelector('.routine-card h2')?.closest('.routine-card')?.textContent.includes('Przeczytać kilka stron') === true",
  );
  await browser('scrollintoview', '.routine-card:first-child .habit-list');
  const drag = await read(`(() => {
    const handle = document.querySelector('.routine-card:first-child .habit-drag-handle').getBoundingClientRect();
    const target = document.querySelectorAll('.routine-card:first-child .habit-row')[1].getBoundingClientRect();
    return { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2, targetY: target.y + target.height / 2 };
  })()`);
  await browser('mouse', 'move', String(drag.x), String(drag.y));
  await browser('mouse', 'down');
  await browser('mouse', 'move', String(drag.x), String(drag.targetY), '--steps', '12', '--duration', '350');
  await browser('mouse', 'up');
  await browser(
    'wait',
    '--fn',
    "(() => { const items = [...document.querySelector('.routine-card .habit-list').querySelectorAll('li')].map(e=>e.textContent); return items[0].includes('Rozciąganie') && items[1].includes('Wypić szklankę wody'); })()",
  );
  await browser('click', '[role="checkbox"][aria-checked="false"]');
  await browser('wait', '--fn', "document.querySelectorAll('[role=checkbox][aria-checked=true]').length === 2");
  await browser('wait', '--text', 'Odhaczono');
  await assertIsolated();
  await browser('fill', '#routine-name', 'Rutyna E2E');
  await click('Utwórz rutynę');
  await browser('wait', '--text', 'Rutyna E2E');
  await click('Dodaj nawyki do rutyny: Rutyna E2E');
  await browser('wait', '.routine-card:last-child p-multiselect');
  await browser('click', '.routine-card:last-child p-multiselect');
  await browser('wait', '.routine-habits-panel [role=option]');
  await browser('fill', '.routine-habits-panel [role=searchbox]', 'kilka stron');
  await browser('click', '.routine-habits-panel [role=option]');
  await browser('fill', '.routine-habits-panel [role=searchbox]', 'Rozciąganie');
  await browser('click', '.routine-habits-panel [role=option]');
  await browser('fill', '.routine-habits-panel [role=searchbox]', '');
  await browser('wait', '--fn', "document.querySelectorAll('.routine-habits-panel [role=option][aria-selected=true]').length === 2");
  assert.equal(await read("document.querySelectorAll('.routine-habits-panel [role=option][aria-selected=true]').length"), 2);
  await browser('click', '.routine-habits-panel [role=searchbox]');
  await browser('press', 'Escape');
  await browser('wait', '--fn', "!document.querySelector('.routine-habits-panel')");
  await browser('screenshot', resolve(artifacts, 'routines-multiselect.png'));
  await browser('click', '.routine-card:last-child .habit-picker > button:first-of-type');
  await browser('wait', '--fn', "(() => { const items=document.querySelectorAll('.routine-card:last-child .habit-list li'); return items.length===2 && items[0].textContent.includes('Przeczytać kilka stron') && items[1].textContent.includes('Rozciąganie'); })()");
  await browser('click', '.routine-card:last-child .routine-actions button:last-child');
  await browser('wait', '[role=dialog]');
  await browser('click', '[role=dialog] .dialog-actions button:last-child');
  await browser('wait', '--fn', "![...document.querySelectorAll('.routine-card h2')].some(e=>e.textContent.trim()==='Rutyna E2E')");
  await browser('wait', '--fn', '!document.querySelector(".p-dialog-mask")');
  await assertIsolated();

  await navigate('my-tasks');
  await browser('wait', '--text', 'Zadanie demo po edycji');
  await click('Opcje zadania: Zadanie demo po edycji');
  await menu('Skup się');
  await browser('wait', '.timer');
  await browser('wait', '--fn', "document.querySelector('.timer')?.textContent.trim() !== '25:00'");
  await click('Pauza');
  await browser('wait', '--text', 'Wznów');
  await click('Wznów');
  await click('Zakończ wcześniej');
  await browser('wait', '--text', 'Czas pracy zapisany. Wybierz kolejny krok.');
  await assertIsolated();

  await navigate('statistics');
  await browser(
    'wait',
    '--fn',
    "document.querySelector('.focus-statistics tbody')?.textContent.includes('Zadanie demo po edycji') === true",
  );
  await assertIsolated();
  await click('Dostosuj');
  await browser('wait', '.tile-tools');
  const hiddenTile = await read("document.querySelector('[data-tile]')?.getAttribute('data-tile')");
  assert.ok(hiddenTile);
  await browser('click', `[data-tile="${hiddenTile}"] .tile-tools button:last-child`);
  await click('Zapisz');
  await browser('wait', '--text', 'Dostosuj');
  await assertIsolated();
  assert.equal(await read(`document.querySelector('[data-tile="${hiddenTile}"]') !== null`), false);
  await browser('screenshot', resolve(artifacts, 'statistics.png'));
  await navigate('my-tasks');
  await browser('wait', '.task-title');
  await navigate('statistics');
  await browser('wait', '--text', 'Dostosuj');
  assert.equal(await read(`document.querySelector('[data-tile="${hiddenTile}"]') !== null`), false);

  await navigate('my-tasks');
  await browser('wait', '--text', 'Zadanie demo po edycji');
  await browser('set', 'viewport', '390', '844');
  await navigate('routines');
  await browser('wait', '--text', 'Rutyny');
  await browser('set', 'viewport', '320', '844');
  await click('Dodaj nawyki do rutyny: Wieczór');
  await browser('wait', '.routine-card:last-child p-multiselect');
  await browser('click', '.routine-card:last-child p-multiselect');
  await browser('wait', '.routine-habits-panel [role=option]');
  assert.equal(await read('document.documentElement.scrollWidth > innerWidth'), false, 'Routine picker must fit 320px');
  assert.equal(await read("(() => { const panel=document.querySelector('.routine-habits-panel').getBoundingClientRect(); return panel.left >= 0 && panel.right <= innerWidth; })()"), true);
  await browser('screenshot', resolve(artifacts, 'routines-multiselect-mobile.png'));
  await browser('click', '.routine-habits-panel [role=searchbox]');
  await browser('press', 'Escape');
  await browser('wait', '--fn', "!document.querySelector('.routine-habits-panel')");
  await browser('set', 'viewport', '390', '844');
  await navigate('my-tasks');
  await browser('wait', '.task-title');
  const overflow = await read('document.documentElement.scrollWidth > innerWidth');
  assert.equal(
    overflow,
    false,
    'Mobile page must not overflow; columns may scroll inside the board',
  );
  await browser('screenshot', resolve(artifacts, 'board-mobile.png'));
  await browser('set', 'viewport', '1280', '900');
  await browser('reload');
  await browser('wait', '--text', 'Przygotować plan tygodnia');
  assert.equal(await read("document.body.textContent.includes('Zadanie demo po edycji')"), false);
  assert.equal(await read("document.querySelector('.timer') !== null"), false);
  await assertIsolated();
  await navigate('statistics');
  await browser('wait', `[data-tile="${hiddenTile}"]`);
  await assertIsolated();
  await navigate('routines');
  await browser('wait', '--text', 'Poranek');
  await browser(
    'wait',
    '--fn',
    "(() => { const cards = [...document.querySelectorAll('.routine-card')]; const morning = cards.find(e=>e.querySelector('h2')?.textContent.trim()==='Poranek'); return cards.length===2 && !cards.some(e=>e.querySelector('h2')?.textContent.trim()==='Rutyna E2E') && morning && !morning.querySelector('.habit-list')?.textContent.includes('Przeczytać kilka stron') && morning.querySelector('.habit-list')?.textContent.indexOf('Wypić szklankę wody') < morning.querySelector('.habit-list')?.textContent.indexOf('Rozciąganie'); })()",
  );
  assert.equal(await read("document.querySelectorAll('button[role=checkbox]').length"), 2, 'A full demo reload resets the shared completion');
  await assertIsolated();

  await browser('set', 'viewport', '1280', '633');
  await browser('open', `${url}/demo/routines`);
  await browser('wait', '--text', 'Poranek');
  await browser('eval', "document.querySelector('.routine-list').scrollIntoView({ block: 'start', behavior: 'instant' })");
  const routineDrag = await read(`(() => {
    const handle = document.querySelector('.routine-drag-handle').getBoundingClientRect();
    const target = document.querySelectorAll('.routine-card')[1].getBoundingClientRect();
    return { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2, targetY: target.y + target.height / 2 };
  })()`);
  await browser('mouse', 'move', String(routineDrag.x), String(routineDrag.y));
  await browser('mouse', 'down');
  await browser('mouse', 'move', String(routineDrag.x), String(routineDrag.targetY), '--steps', '16', '--duration', '450');
  await browser('mouse', 'up');
  await browser('wait', '--text', 'Zapisano kolejność rutyn.');
  await browser('wait', '--fn', "document.querySelector('.routine-card h2')?.textContent.trim() === 'Wieczór'");
  await click('Odśwież');
  await browser('wait', '--fn', "document.querySelector('.routine-card h2')?.textContent.trim() === 'Wieczór'");
  assert.equal(await read("document.querySelector('.routine-card .habit-list')?.textContent.includes('Stary nawyk')"), true);
  await browser('screenshot', resolve(artifacts, 'routines-order.png'));

  await browser('eval', "localStorage.removeItem('auth_token')");
  for (const mode of ['', '?mode=register']) {
    await browser('open', `${url}/auth/login${mode}`);
    await browser('wait', '.demo-entry a');
    await browser('click', '.demo-entry a');
    await browser('wait', '--url', '**/demo/my-tasks');
  }
  await writeFile(
    resolve(artifacts, 'result.json'),
    JSON.stringify({ passed: true, apiStarted: false, databaseStarted: false, version }, null, 2),
  );
  console.log(
    'Standalone demo: PASS (board, Habitica, Pomodoro → statistics, reset, session isolation, mobile, both entry links).',
  );
} catch (error) {
  await browser('screenshot', resolve(artifacts, 'failure.png')).catch(() => {});
  await writeFile(
    resolve(artifacts, 'result.json'),
    JSON.stringify({ passed: false, error: error.stack, version }, null, 2),
  );
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser('close').catch(() => {});
  await visitor('close').catch(() => {});
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
