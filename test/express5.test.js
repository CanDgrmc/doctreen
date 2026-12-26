'use strict';

/**
 * Express 5 router introspection (v1.21).
 *
 * Express 5 dropped the `layer.regexp` the adapter read mount paths from. The
 * same app is built on both majors and must document the same routes. `router`
 * before 2.3 also lacks `rawPath`, and most Express 5 lockfiles still pin it,
 * so that shape is covered by deleting the property.
 *
 * Run: node --test test/express5.test.js
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const express4 = require('express');
const express5 = require('express5');
const { getOpenApiDocument, expressAdapter } = require('../src/adapters/express');
const { mountPathOf, normalizeOptionalSegments } = require('../src/internal/express5-mount');

const ok = function (_req, res) { res.json({ ok: true }); };

function buildApp(express) {
  const app = express();
  app.use(express.json());
  app.get('/', ok);
  app.get('/users/:id', ok);

  const members = express.Router({ mergeParams: true });
  members.get('/', ok);
  members.delete('/:memberId', ok);
  const orgs = express.Router();
  orgs.get('/list', ok);
  orgs.use('/:orgId/members', members);
  app.use('/api/v1.0/orgs', orgs);

  const root = express.Router();
  root.post('/login', ok);
  app.use(root);
  return app;
}

function documented(app) {
  const paths = getOpenApiDocument(app, {}).paths;
  return Object.keys(paths).reduce(function (acc, p) {
    return acc.concat(Object.keys(paths[p]).map(function (m) { return m + ' ' + p; }));
  }, []).sort();
}

/** Turns every layer into what router < 2.3 produces. */
function dropRawPaths(stack) {
  stack.forEach(function (layer) {
    delete layer.rawPath;
    if (layer.handle && layer.handle.stack) dropRawPaths(layer.handle.stack);
  });
}

test('the fixture really runs two majors', () => {
  assert.match(require('express/package.json').version, /^4\./);
  assert.match(require('express5/package.json').version, /^5\./);
});

test('Express 5 documents the same routes as Express 4', () => {
  const four = documented(buildApp(express4));
  assert.ok(four.includes('delete /api/v1.0/orgs/{orgId}/members/{memberId}'));
  assert.deepEqual(documented(buildApp(express5)), four);
});

test('mount paths survive router versions without rawPath', () => {
  const app = buildApp(express5);
  dropRawPaths(app.router.stack);
  assert.deepEqual(documented(app), documented(buildApp(express4)));
});

test('a mount path is recovered from its matcher alone', () => {
  for (const path of ['/admin', '/a-b/c.d', '/orgs/:orgId', '/x/:a/y/:b', '/files/*rest', '/']) {
    const app = express5();
    app.use(path, express5.Router());
    dropRawPaths(app.router.stack);
    assert.equal(mountPathOf(app.router.stack[0]), path);
  }
});

test('reading a matcher leaves RegExp.prototype.exec untouched', () => {
  const before = RegExp.prototype.exec;
  mountPathOf({ matchers: [function () { throw new Error('boom'); }] });
  assert.equal(RegExp.prototype.exec, before);
});

test('optional segments keep the Express 4 spelling', () => {
  assert.equal(normalizeOptionalSegments('/users{/:id}'), '/users/:id?');
  assert.equal(normalizeOptionalSegments('/users/:id'), '/users/:id');
});

test('an unreadable mount path warns and still lists the routes', () => {
  const app = express5();
  const router = express5.Router();
  router.get('/deep', ok);
  app.use(/^\/re/, router);
  const warn = console.warn;
  const seen = [];
  console.warn = function (m) { seen.push(m); };
  let routes;
  try { routes = documented(app); } finally { console.warn = warn; }
  assert.deepEqual(routes, ['get /deep']);
  assert.match(seen[0], /mounted Express router/);
});

test('validation with writeback works although Express 5 makes req.query read-only', async () => {
  const { z } = require('zod');
  const { defineRoute } = require('../src/adapters/express');
  const app = express5();
  app.get('/search', defineRoute(function (req, res) { res.json({ page: req.query.page }); }, {
    request: { query: z.object({ page: z.coerce.number().default(1) }) },
  }));
  app.use(expressAdapter(app, { enabled: true, validate: { writeback: true }, drift: false }));
  const server = await new Promise(function (resolve) { const s = app.listen(0, '127.0.0.1', function () { resolve(s); }); });
  try {
    await new Promise(setImmediate);
    const base = 'http://127.0.0.1:' + server.address().port;
    assert.deepEqual(await (await fetch(base + '/search?page=3')).json(), { page: 3 });
    assert.deepEqual(await (await fetch(base + '/search')).json(), { page: 1 });
  } finally {
    server.closeAllConnections();
    await new Promise(function (resolve) { server.close(resolve); });
  }
});
