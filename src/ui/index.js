'use strict';

// ─── JSDoc typedefs ───────────────────────────────────────────────────────────

/**
 * @typedef {import('../index').RouteEntry}       RouteEntry
 * @typedef {import('../index').NormalizedConfig} NormalizedConfig
 * @typedef {import('../flows').FlowDefinition}   FlowDefinition
 */

const { DEFAULT_THEME, THEME_NAMES } = require('./theme-names');
const { FLOW_GUIDE_HTML, FLOW_CREATOR_HTML } = require('./flow-tools');
const { routesView } = require('./view-model');
const BASE_CSS = require('./client/base-css');

// Client sources, concatenated into one closure. Order matters: themes register
// themselves on the object `core` declares, and `app` boots last.
// Literal `require`s so bundlers can follow them.
const CLIENT_JS = [
  require('./client/core'),
  require('./client/exporters'),
  require('./client/creator'),
  require('./client/request'),
  require('./client/fragments'),
  require('./themes/reference'),
  require('./themes/workbench'),
  require('./themes/contract'),
  require('./themes/tree'),
  require('./themes/path'),
  require('./themes/console'),
  require('./client/app'),
].join('\n');

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * JSON that is safe inside a <script> element: no `</script>` or `<!--` can
 * form, whatever a description or an example contains.
 *
 * @param {any} value
 * @returns {string}
 */
function scriptJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Plain route list for readers without JavaScript (crawlers, text browsers).
 *
 * @param {object[]} routes
 * @returns {string}
 */
function renderFallback(routes) {
  return routes
    .map((r) => `<li><code>${escapeHtml(r.method)} ${escapeHtml(r.path)}</code> ${escapeHtml(r.description || '')}</li>`)
    .join('\n');
}

/**
 * serveDocsUI
 *
 * Builds the self-contained docs page. The server sends data plus one client
 * bundle; the active theme renders it in the browser, so readers can switch
 * themes without a round trip. No external CDN dependencies.
 *
 * @param {RouteEntry[]} routes
 * @param {NormalizedConfig} config
 * @param {{ flows?: FlowDefinition[] }} [options]
 * @returns {string} Full HTML document
 */
function serveDocsUI(routes, config, options) {
  options = options || {};
  const { meta } = config;
  // Merge config-level default errors into each route (route wins per status).
  const merged = require('../internal/errors').applyDefaultErrors(routes, config.defaultErrors);
  const view   = routesView(merged, require('../index')._getNamedSchemas());
  const drift  = config.drift || {};
  const theme  = (config.ui && config.ui.theme) || DEFAULT_THEME;

  const boot = {
    routes: view,
    flows: Array.isArray(options.flows) ? options.flows : [],
    groups: config.groups || {},
    meta: { title: meta.title, version: meta.version, description: meta.description },
    docsPath: config.docsPath,
    generatedAt: new Date().toUTCString(),
    drift: { enabled: Boolean(drift.enabled), sampleRate: drift.sampleRate },
    theme: theme,
    themes: THEME_NAMES,
  };

  return `<!DOCTYPE html>
<html lang="en" data-theme="${escapeHtml(theme)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(meta.title)}</title>
  <style>${BASE_CSS}</style>
  <style id="theme-css"></style>
  ${config.headHtml ? config.headHtml : ''}
</head>
<body>

<div id="app"></div>

<noscript>
  <h1>${escapeHtml(meta.title)}</h1>
  <p>${escapeHtml(meta.description || '')}</p>
  <ul>
${renderFallback(view)}
  </ul>
</noscript>

<template id="tpl-flow-guide">${FLOW_GUIDE_HTML}</template>
<template id="tpl-flow-creator">${FLOW_CREATOR_HTML}</template>

<script>
(function () {
  'use strict';
  var BOOT = ${scriptJson(boot)};
${CLIENT_JS}
})();
</script>

</body>
</html>`;
}

module.exports = { serveDocsUI };
