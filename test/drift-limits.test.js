'use strict';

/**
 * Drift limits (v1.21).
 *
 * Field names in a drift event come from request payloads, so a client decides
 * how many there are and how long they get. These tests pin that nothing the
 * store or an event keeps grows with that choice, and that ordinary drift is
 * reported exactly as before.
 *
 * Run: node --test test/drift-limits.test.js
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const { createMemoryStore, makeEvent, _resetWarnDedup } = require('../src/internal/drift-store');

let clock = Date.UTC(2026, 4, 27, 14, 0, 0);

function unexpected(prefix, n) {
  return Array.from({ length: n }, (_, i) => ({ kind: 'unexpected-field', field: prefix + i, got: 'string' }));
}

/** Records past the dedup window each time. */
function record(store, issues, count) {
  const event = makeEvent('POST', '/users', 'body', issues, count);
  event.sampledAt = clock += 1000;
  store.record(event);
}

function silentStore(extra) {
  return createMemoryStore(Object.assign({ logLevel: 'silent' }, extra));
}

test('an ordinary event passes through untouched', () => {
  const issues = [{ kind: 'missing-required', field: 'email' }].concat(unexpected('x', 20));
  assert.equal(makeEvent('POST', '/users', 'body', issues).issues, issues);
});

test('an event names at most 20 undeclared fields and keeps every other issue', () => {
  const missing = Array.from({ length: 30 }, (_, i) => ({ kind: 'missing-required', field: 'm' + i }));
  const { issues } = makeEvent('POST', '/users', 'body', unexpected('x', 5000).concat(missing));
  assert.equal(issues.filter((i) => i.kind === 'unexpected-field').length, 20);
  assert.equal(issues.filter((i) => i.kind === 'missing-required').length, 30);
});

test('long field names are cut without mutating the caller\'s issue', () => {
  const issue = { kind: 'unexpected-field', field: 'a'.repeat(50000), got: 'string' };
  const [cut] = makeEvent('POST', '/users', 'body', [issue]).issues;
  assert.equal(cut.field.length, 128);
  assert.equal(cut.got, 'string');
  assert.equal(issue.field.length, 50000);
});

test('a route tracks 200 undeclared names and folds the rest into otherFields', () => {
  const store = silentStore();
  for (let i = 0; i < 50; i++) record(store, unexpected('n' + i + '_', 20));
  const [route] = store.report().routes;
  assert.equal(Object.keys(route.fields).length, 200);
  assert.equal(route.otherFields, 800);
  assert.equal(route.total, 1000);
  assert.equal(route.kinds['unexpected-field'], 1000);
});

test('a flood of undeclared names does not hide a declared field', () => {
  const store = silentStore();
  for (let i = 0; i < 50; i++) record(store, unexpected('n' + i + '_', 20));
  record(store, [{ kind: 'missing-required', field: 'email', expected: 'string' }], 3);
  assert.equal(store.report().routes[0].fields.email, 3);
});

test('known fields keep counting after the limit is reached', () => {
  const store = silentStore();
  for (let i = 0; i < 20; i++) record(store, unexpected('n' + i + '_', 20));
  record(store, [{ kind: 'unexpected-field', field: 'n0_0', got: 'string' }], 5);
  assert.equal(store.report().routes[0].fields.n0_0, 6);
});

test('ordinary drift reports no otherFields', () => {
  const store = silentStore();
  record(store, unexpected('x', 2));
  const [route] = store.report().routes;
  assert.deepEqual(route.fields, { x0: 1, x1: 1 });
  assert.equal(route.otherFields, 0);
});

test('a hand-built event is bounded on the way into the store', () => {
  const store = silentStore();
  store.record({ route: { method: 'POST', path: '/users' }, part: 'body', issues: unexpected('x', 5000), sampledAt: clock += 1000 });
  assert.equal(store.report().routes[0].total, 20);
});

test('a field named after an Object.prototype member counts as a number', () => {
  const store = silentStore();
  record(store, [{ kind: 'unexpected-field', field: 'constructor', got: 'string' }]);
  record(store, [{ kind: 'unexpected-field', field: 'constructor', got: 'string' }]);
  assert.equal(store.report().routes[0].fields.constructor, 2);
});

test('a field named __proto__ is counted like any other and does not use up the limit', () => {
  const store = silentStore();
  for (let i = 0; i < 250; i++) record(store, [{ kind: 'unexpected-field', field: '__proto__', got: 'number' }]);
  record(store, [{ kind: 'unexpected-field', field: 'legacy_field', got: 'string' }]);
  const [route] = store.report().routes;
  assert.deepEqual(Object.entries(route.fields), [['__proto__', 250], ['legacy_field', 1]]);
  assert.deepEqual(Object.keys(route.fieldDetails), ['__proto__', 'legacy_field']);
  assert.equal(route.otherFields, 0);
  assert.equal(Object.getPrototypeOf(route.fieldDetails), Object.prototype);
});

test('console warnings stop at a fixed number and say so once', () => {
  _resetWarnDedup();
  const store = createMemoryStore({ logLevel: 'warn' });
  const warn = console.warn;
  const lines = [];
  console.warn = function (m) { lines.push(m); };
  try {
    for (let i = 0; i < 1500; i++) record(store, unexpected('w' + i + '_', 1));
  } finally {
    console.warn = warn;
    _resetWarnDedup();
  }
  assert.equal(lines.length, 1001);
  assert.match(lines[1000], /only counted in the drift report/);
});

test('fieldDetails keeps the latest issue after its sample is gone', () => {
  const store = silentStore({ maxSamples: 1 });
  record(store, [{ kind: 'missing-required', field: 'email', expected: 'string' }]);
  record(store, [{ kind: 'type-mismatch', field: 'role', expected: 'string', got: 'number' }]);
  const [route] = store.report().routes;
  assert.equal(route.samples.length, 1);
  assert.deepEqual(route.fieldDetails.email, { kind: 'missing-required', part: 'body', expected: 'string' });
  assert.deepEqual(Object.keys(route.fieldDetails), Object.keys(route.fields));
});
