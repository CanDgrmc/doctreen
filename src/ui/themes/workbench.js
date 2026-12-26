'use strict';

/**
 * Workbench theme: dark, dense list beside a fixed detail pane.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here. The CSS travels as a JSON string next to the renderer.
 */
const CSS = String.raw`
:root { color-scheme: dark; --size: 14px; --bg: #1d1f25; --surface: #1d1f25; --ink: #e6e8ee; --muted: #b0b4c1; --line: #353842; --edge: #5c6170; --accent: #a9b8ff; --accent-ink: #171a2b;
  --selected: #393d4d; --ok: #8fd6a5; --bad: #f59a9a; --bad-soft: #3a2a30; --warn: #f0b476; --get: #9cc3f5; --post: #8fd6a5; --put: #f0b476; --delete: #f59a9a; }
body { color: #d5d8e0; }
.bench { display: grid; grid-template-columns: 176px minmax(380px, 1fr) minmax(0, 1.45fr); min-height: 100vh; }
.rail { padding: 16px 12px; display: flex; flex-direction: column; gap: 2px; }
.brand { padding: 4px 10px 18px; } .brand strong { display: block; color: #fff; font-weight: 600; overflow-wrap: anywhere; } .version { font-size: 13px; }
.nav { flex-direction: column; gap: 2px; margin-bottom: 20px; } .nav-link { display: flex; justify-content: space-between; padding: 9px 10px; border-radius: 6px; } .nav-link:hover { background: #282b33; }
.nav-link[aria-current] { background: #31343e; color: #fff; } .count { color: #b7bbc7; }
.rail .link { padding: 9px 10px; } .rail .theme-select { margin-top: auto; width: 100%; }
.list { background: #24262d; border: solid var(--line); border-width: 0 1px; min-width: 0; }
.list-head { padding: 16px; } .list-head h2 { font-size: 16px; font-weight: 600; color: #fff; }
.filter { height: 58px; padding: 0 16px; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; background: transparent; } .filter:focus-visible { outline-offset: -2px; }
.group { margin-top: 12px; } .group-name { padding: 0 16px 4px; color: #a9adba; font-family: var(--mono); font-size: 13px; font-weight: 400; } .group-desc { padding: 0 16px 6px; } .no-match { padding: 16px; }
.route { display: grid; grid-template-columns: 62px minmax(120px, 180px) minmax(0, 1fr) auto; align-items: center; min-height: 42px; padding: 0 16px; gap: 0 10px; }
.route:hover, .item:hover { background: #2c2f38; } .route[aria-current], .item[aria-current] { background: var(--selected); }
.route .path { font-family: var(--mono); font-size: 13px; color: #fff; } .route-label { color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.items { border-bottom: 1px solid var(--line); } .item { min-height: 44px; align-items: center; padding: 6px 16px; border-radius: 0; border-top: 1px solid var(--line); } .item .path { font-family: var(--mono); font-size: 13px; color: #fff; }
.detail { min-width: 0; } .detail-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding: 20px 28px 18px; border-bottom: 1px solid var(--line); }
.detail-head h1 { font-size: 20px; font-weight: 600; color: #fff; } .mono { font-family: var(--mono); } .detail-head .method { font-size: inherit; }
.detail-body { padding: 0 28px 40px; } .detail-body > .tool { padding-top: 24px; } .sec { margin-top: 26px; } .sec > h2 { font-size: 15px; font-weight: 600; color: #fff; }
.field, .pairs { font-family: var(--mono); font-size: 13px; } .field { padding: 7px 0; } .field-name, .pair-key { color: #fff; font-weight: 400; } .field-note { font-family: var(--font); }
.t-string { color: #a5dcb5; } .t-number { color: #a9c8f7; } .t-boolean { color: #f0c088; }
.split { display: flex; justify-content: space-between; gap: 12px; } .run-line .link { padding: 0; } .run-line { display: flex; justify-content: space-between; padding: 10px 16px; border-top: 1px solid var(--line); }
.step { grid-template-columns: 26px minmax(0, 1fr) auto; padding: 10px 16px; } .step .check, .step .save { display: none; } .step[aria-current] { background: var(--selected); } .step-name { color: #fff; }
.bars { width: 70px; margin-left: auto; } .bars.labelled { margin: 0; } p.step-error { margin-top: 24px; padding: 12px 16px; border-radius: 6px; background: #43292e; color: #ffd0d0; }
@media (min-width: 901px) { .bench { height: 100vh; min-height: 0; } .rail, .list, .detail { overflow-y: auto; } .list > .filter { position: sticky; top: 0; background: #24262d; z-index: 1; } }
@media (min-width: 901px) and (max-width: 1240px) { .bench { grid-template-columns: 160px minmax(280px, 1fr) minmax(0, 1.4fr); } .route { grid-template-columns: 58px minmax(0, 1fr) auto; } .route-label { display: none; } }
@media (max-width: 900px) { .bench { grid-template-columns: minmax(0, 1fr); } .nav { flex-direction: row; margin-bottom: 0; } .nav-link { gap: 8px; } .brand { padding-bottom: 4px; } .list { border-width: 1px 0; } .route { grid-template-columns: 62px minmax(0, 1fr) auto; } .route-label { display: none; } .detail-head, .detail-body { padding-left: 16px; padding-right: 16px; } }
`;

module.exports = String.raw`
  THEMES.workbench = {
    label: 'Workbench',
    css: ` + JSON.stringify(CSS) + String.raw`,

    page: function () {
      var parts = { routes: this.routes, flows: this.flows, drift: this.drift }[state.pane]();
      return '<div class="bench"><div class="rail">' + brand() + navLinks({ counts: true }) + exportButtons('Export OpenAPI', 'Export Postman') + themePicker() + '</div>' +
        '<section class="list" aria-label="List" data-scroll="list">' + parts.list + '</section>' +
        '<main class="detail" data-scroll="detail" data-detail>' + parts.detail + '</main></div>';
    },

    head: function (title, sub, actions) {
      return '<div class="detail-head"><div><h1>' + title + '</h1><div class="note">' + sub + '</div></div>' + (actions || '') + '</div>';
    },

    routes: function () {
      var self = THEMES.workbench;
      var route = currentRoute();
      if (!route) return { list: '', detail: self.head('No routes found', 'Define your routes before the docs endpoint is first requested.') };
      return {
        list: filterBox('Filter by path, method or description') + routeList(function (r) {
          return methodTag(r.method) + pathText(r.path) + '<span class="route-label">' + esc(r.description || '') + '</span>';
        }),
        detail: self.head('<span class="mono">' + methodTag(route.method) + ' ' + pathText(route.path) + '</span>', esc(route.description || ''), routeActions()) +
          '<div class="detail-body">' + requestSections(route) + successSections(route) + errorSection(route, true) + footer() + '</div>'
      };
    },

    flows: function () {
      var self = THEMES.workbench;
      var flow = currentFlow();
      var step = currentStep();
      if (state.flowView !== 'run') return { list: flowLinks(), detail: '<div class="detail-body">' + flowTool() + '</div>' };
      return {
        list: flowLinks() + '<div class="list-head"><h2>' + esc(flow.name) + '</h2><p class="note">' + esc(flow.description || '') + '</p>' + flowForm() + flowActions() + '</div>' +
          '<div class="run-line">' + flowStatus() + jsonToggle() + '</div>' + stepList(),
        detail: step ? self.head(esc(step.name), '<span class="mono">' + methodTag(step.method) + ' ' + esc(step.path) + '</span>', '<span class="tone-' + step.tone + '"><b class="step-status">' + esc(step.status) + '</b></span>') +
          '<div class="detail-body">' + (step.checks.length ? section('Checks', step.checks.map(function (c) { return '<div class="check">' + esc(c) + '</div>'; }).join('')) : '') + stepDetail() + '</div>' : ''
      };
    },

    drift: function () {
      var self = THEMES.workbench;
      var entry = currentDrift();
      var head = '<div class="list-head"><div class="split"><h2>' + driftHeadline() + '</h2>' + refreshButton() + '</div><p class="note">' + driftLead() + '</p></div>';
      if (driftNotice()) return { list: head, detail: '' };
      return {
        list: head + driftLinks(function (r) { return '<span>' + methodTag(r.method) + ' ' + pathText(r.path) + '</span>' + dayBars(r); }),
        detail: self.head('<span class="mono">' + methodTag(entry.method) + ' ' + pathText(entry.path) + '</span>', esc(seenText(entry)), openRoute(entry)) +
          '<div class="detail-body">' + driftDetail(entry) + '</div>'
      };
    }
  };
`;
