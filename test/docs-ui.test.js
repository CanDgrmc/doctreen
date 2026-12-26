'use strict';

/**
 * Docs UI themes (v1.21).
 *
 * Covers what the server decides: the configured theme and its fallback, what
 * reaches the page, and that the assembled client bundle parses and registers
 * every theme. That the setting survives all five adapters is asserted in
 * `adapters-smoke.test.js`.
 *
 * Run: node --test test/docs-ui.test.js
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const { z } = require('zod');

const { normalizeConfig, RouteRegistry } = require('../src/index');
const { serveDocsUI } = require('../src/ui');
const { THEME_NAMES, DEFAULT_THEME } = require('../src/ui/theme-names');

function route(extra) {
  return Object.assign({
    method: 'GET', path: '/items', params: [], description: null, requestHeaders: null,
    requestSchema: null, responseSchema: null, errors: null,
  }, extra);
}

function clientScript(html) {
  return html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
}

function bootData(html) {
  return JSON.parse(/var BOOT = (.*);\n/.exec(html)[1]);
}

function captureWarnings(run) {
  const original = console.warn;
  const seen = [];
  console.warn = function (msg) { seen.push(String(msg)); };
  try { return { value: run(), warnings: seen }; } finally { console.warn = original; }
}

test('ui.theme defaults to reference', () => {
  assert.equal(DEFAULT_THEME, 'reference');
  assert.deepEqual(normalizeConfig({}).ui, { theme: 'reference' });
  assert.deepEqual(normalizeConfig({ ui: {} }).ui, { theme: 'reference' });
});

test('every published theme name is accepted without a warning', () => {
  for (const name of THEME_NAMES) {
    const { value, warnings } = captureWarnings(() => normalizeConfig({ ui: { theme: name } }));
    assert.equal(value.ui.theme, name);
    assert.deepEqual(warnings, []);
  }
});

test('an unknown theme warns and falls back instead of throwing', () => {
  const { value, warnings } = captureWarnings(() => normalizeConfig({ ui: { theme: 'referance' } }));
  assert.equal(value.ui.theme, 'reference');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /referance/);
});

test('the client bundle parses and registers every theme', () => {
  const script = clientScript(serveDocsUI([], normalizeConfig({})));
  assert.doesNotThrow(() => new Function(script));
  for (const name of THEME_NAMES) assert.ok(script.includes('THEMES.' + name + ' = {'), name);
});

test('route text cannot close the script element or inject markup', () => {
  const html = serveDocsUI([route({ description: '</script><img src=x onerror=alert(1)><!--' })], normalizeConfig({}));
  assert.equal(html.split('</script>').length - 1, 1);
  assert.ok(!html.includes('<img src=x'));
  assert.equal(bootData(html).routes[0].description, '</script><img src=x onerror=alert(1)><!--');
});

test('validators stay on the server, declared statuses reach the page', () => {
  const boot = bootData(serveDocsUI([route({
    responseSchema: { type: 'object', properties: { id: { type: 'number' } } },
    responses: { 201: { type: 'object', properties: { id: { type: 'number' } } } },
    responseValidator: z.object({ id: z.number() }),
    errors: [{ status: 404, description: 'Gone', schema: null, validator: z.object({}) }],
  })], normalizeConfig({})));
  assert.deepEqual(Object.keys(boot.routes[0].responses), ['201']);
  assert.deepEqual(boot.routes[0].errors, [{ status: 404, description: 'Gone', schema: null }]);
  assert.ok(!('responseValidator' in boot.routes[0]));
});

test('routes stay readable without JavaScript', () => {
  const html = serveDocsUI([route({ method: 'POST', path: '/items/:id', description: 'Update <one>' })], normalizeConfig({}));
  const fallback = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)[1];
  assert.match(fallback, /POST \/items\/:id/);
  assert.match(fallback, /Update &lt;one&gt;/);
});

test('headHtml comes after the built-in styles so it can override them', () => {
  const html = serveDocsUI([], normalizeConfig({ headHtml: '<style id="mine"></style>' }));
  assert.ok(html.indexOf('id="mine"') > html.indexOf('id="theme-css"'));
  assert.ok(html.indexOf('id="mine"') < html.indexOf('</head>'));
});

test('the page works from an empty registry', () => {
  assert.deepEqual(bootData(serveDocsUI(new RouteRegistry().getVisible(), normalizeConfig({}))).routes, []);
});
