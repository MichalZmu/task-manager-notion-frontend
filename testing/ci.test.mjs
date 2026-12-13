import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
const tokenCheck = workflow.match(/      - name: Check companion checkout token\n([\s\S]*?)(?=      - )/)[1];
const script = tokenCheck.split('        run: |\n')[1].replace(/^          /gm, '');

test('private backend checkout fails early with actionable instructions when the secret is absent', () => {
  const result = spawnSync('bash', ['-e', '-c', script], { env: {}, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /::error::Set E2E_COMPANION_TOKEN as an Actions secret for regular runs/);
  assert.match(result.stdout, /as a Dependabot secret for Dependabot pull requests/);
  assert.match(result.stdout, /Contents: read/);
  assert.match(result.stdout, /Secrets are unavailable to pull requests from external forks/);
});

test('private backend checkout accepts a configured secret without printing it', () => {
  const result = spawnSync('bash', ['-e', '-c', script], {
    env: { COMPANION_REPO_TOKEN: 'test-only-token-never-log' }, encoding: 'utf8',
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});

test('CI uses the companion secret for pinned backend checkout and removes credentials', () => {
  const checkout = workflow.match(/      - name: Checkout private backend\n([\s\S]*?)(?=      - )/)[1];
  assert.match(tokenCheck, /COMPANION_REPO_TOKEN: \$\{\{ secrets\.E2E_COMPANION_TOKEN \}\}/);
  assert.match(checkout, /uses: actions\/checkout@v6/);
  assert.match(checkout, /repository: \$\{\{ steps\.companion\.outputs\.repository \}\}/);
  assert.match(checkout, /ref: \$\{\{ steps\.companion\.outputs\.ref \}\}/);
  assert.match(checkout, /token: \$\{\{ secrets\.E2E_COMPANION_TOKEN \}\}/);
  assert.match(checkout, /path: backend/);
  assert.match(checkout, /persist-credentials: false/);
  assert.ok(workflow.indexOf('name: Check companion checkout token') < workflow.indexOf('name: Checkout private backend'));
  assert.equal(workflow.match(/secrets\.E2E_COMPANION_TOKEN/g).length, 2);
  assert.doesNotMatch(workflow, /pull_request_target|secrets: inherit/);
  assert.match(workflow, /permissions:\n  contents: read\n/);
});
