import assert from 'node:assert/strict';
import { test } from 'node:test';
import '@angular/compiler';

test('browser and server entry points pass the application configuration and report bootstrap failures', async (t) => {
  const browser = await import('@angular/platform-browser');
  let failure = false;
  const bootstrap = t.mock.fn(async () => {
    if (failure) throw new Error('bootstrap failed');
    return 'application';
  });
  t.mock.module('@angular/platform-browser', {
    namedExports: { ...browser, bootstrapApplication: bootstrap },
  });
  const logged = t.mock.method(console, 'error', () => {});
  await import('../src/main.ts?unit-success');
  await Promise.resolve();
  assert.equal(bootstrap.mock.callCount(), 1);
  assert.ok(bootstrap.mock.calls[0].arguments[0]);
  assert.ok(bootstrap.mock.calls[0].arguments[1].providers.length);
  failure = true;
  await import('../src/main.ts?unit-failure');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(
    logged.mock.calls.filter((call) => call.arguments[0]?.message === 'bootstrap failed').length,
    1,
  );
  failure = false;
  const server = await import('../src/main.server.ts');
  assert.equal(await server.default({ injector: 'context' }), 'application');
  assert.deepEqual(bootstrap.mock.calls.at(-1).arguments[2], { injector: 'context' });
  const routes = await import('../src/app/app.routes.server.ts');
  assert.ok(routes.serverRoutes.length);
});

test('SSR request handling serves rendered responses, forwards missing pages and propagates failures', async (t) => {
  const express = (await import('express')).default;
  const written = t.mock.fn(async () => {});
  const isMainModule = t.mock.fn(() => false);
  const handler = t.mock.fn(async () => ({ status: 200 }));
  t.mock.module('@angular/ssr/node', {
    namedExports: {
      AngularNodeAppEngine: class {
        handle(req) {
          return handler(req);
        }
      },
      createNodeRequestHandler: (app) => app,
      isMainModule,
      writeResponseToNodeResponse: written,
    },
  });
  const listen = t.mock.method(express.application, 'listen', (_port, callback) => {
    callback();
    return {};
  });
  t.mock.method(console, 'log', () => {});
  const { reqHandler: app } = await import('../src/server.ts?unit-request');
  const route = app._router.stack.at(-1).handle;
  const forwarded = [];
  route({ url: '/today' }, {}, (error) => forwarded.push(error));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(written.mock.callCount(), 1);
  assert.equal(forwarded.length, 0);
  handler.mock.mockImplementation(async () => null);
  route({}, {}, (error) => forwarded.push(error));
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(forwarded, [undefined]);
  const failure = new Error('SSR failed');
  handler.mock.mockImplementation(async () => {
    throw failure;
  });
  route({}, {}, (error) => forwarded.push(error));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(forwarded.at(-1), failure);
  isMainModule.mock.mockImplementation(() => true);
  const previousPort = process.env.PORT;
  try {
    delete process.env.PORT;
    await import('../src/server.ts?unit-listen-default');
    assert.equal(listen.mock.calls.at(-1).arguments[0], 4000);
    process.env.PORT = '4555';
    await import('../src/server.ts?unit-listen-configured');
    assert.equal(listen.mock.calls.at(-1).arguments[0], '4555');
  } finally {
    if (previousPort === undefined) delete process.env.PORT;
    else process.env.PORT = previousPort;
  }
});
