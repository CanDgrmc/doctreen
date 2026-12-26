'use strict';

/**
 * Reference theme (default): three columns, prose in the middle, examples on the right.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here. The CSS travels as a JSON string next to the renderer.
 */
const CSS = String.raw`
:root { color-scheme: light; --bg: #fff; --surface: #fff; --ink: #17202e; --muted: #5c6878; --line: #e3e7ed; --edge: #9aa5b4; --accent: #0b5c8a; --accent-ink: #fff;
  --selected: #e8f0f6; --ok: #1c6b41; --bad: #b02a2a; --bad-soft: #fbf0ef; --warn: #9a4a06; --get: #0b5c8a; --post: #1c6b41; --put: #8a5200; --delete: #b02a2a; }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 28px; padding: 8px 28px; border-bottom: 1px solid var(--line); font-size: 14px; }
.brand { font-size: 16px; } .version { font-size: 14px; margin-left: 4px; }
.nav { gap: 22px; } .nav-link { padding: 10px 0; border-bottom: 2px solid transparent; }
.nav-link[aria-current] { font-weight: 600; border-color: var(--accent); }
.nav .count { margin-left: 6px; color: var(--warn); font-weight: 600; }
.tools { margin-left: auto; display: flex; align-items: center; gap: 18px; }
.cols { display: grid; grid-template-columns: 270px minmax(0, 1fr) minmax(340px, 410px); }
.cols.two { grid-template-columns: 270px minmax(0, 1fr); }
.side { padding: 20px 14px 32px 28px; font-size: 14px; }
.main { padding: 36px 48px 56px; } .main > * { max-width: 660px; } .main > .tool { max-width: 980px; }
.main h1 { font-size: 30px; line-height: 1.2; font-weight: 680; letter-spacing: -.015em; }
.endpoint { margin-top: 10px; font-family: var(--mono); } .endpoint .method { font-size: inherit; }
.route, .item { justify-content: space-between; margin-left: -10px; padding: 5px 10px; border-radius: 5px; line-height: 1.4; }
.route .method { margin-left: auto; } .route .drift-badge { order: 3; } .route:hover, .item:hover { background: #f3f6f9; }
.route[aria-current], .item[aria-current] { background: var(--selected); font-weight: 600; }
.route-label { min-width: 0; overflow-wrap: anywhere; }
.sec > h2 { font-size: 18px; } .main .field-type { color: #4c586a; }
.panel { background: #18212f; color: #dbe2ec; padding: 36px 32px 48px; --muted: #b3bfce; --line: #334055; --edge: #4a586d; --surface: transparent; --ink: #dbe2ec; --bad: #ffb4a8; --warn: #f0b476; --accent: #7cc0e8; }
.panel .sec { margin-top: 28px; } .panel .sec:first-child { margin-top: 0; } .panel .sec > h2 { font-size: 15px; font-weight: 600; margin-bottom: 10px; }
.panel-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; }
.panel-head h2 { font-size: 15px; font-weight: 600; } .panel hr { border: 0; border-top: 1px solid var(--line); margin: 28px 0 22px; }
.panel .btn { min-height: 34px; padding: 0 12px; font-size: 13px; font-weight: 400; }
.tabs { display: flex; flex-wrap: wrap; gap: 4px; } .tab { min-height: 34px; padding: 0 12px; border: 0; border-radius: 6px; background: none; color: #fff; font-size: 13px; } .tab[aria-pressed=true] { background: #3c4b62; }
.split { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 6px 16px; }
.drift-route { margin-top: 32px; } .drift-route .split { align-items: flex-end; margin-bottom: 8px; } .drift-route h2 { font-size: 16px; font-family: var(--mono); font-weight: 600; } .drift-route h2 .method { font-size: inherit; }
.steps { margin: 0 -12px; }
@media (min-width: 901px) {
  #app { height: 100vh; display: flex; flex-direction: column; } .cols { flex: 1; min-height: 0; }
  .side, .main, .panel { overflow-y: auto; }
}
@media (min-width: 901px) and (max-width: 1180px) { .cols:not(.two) { grid-template-columns: 230px minmax(0, 1fr) 320px; } .main { padding: 32px 28px 48px; } .panel { padding: 32px 22px; } }
@media (max-width: 900px) { .cols, .cols.two { grid-template-columns: minmax(0, 1fr); } .side { padding: 20px; } .main { padding: 24px 20px 40px; border-top: 1px solid var(--line); } .panel { padding: 24px 20px 40px; } .top { padding: 8px 20px; } .tools { margin-left: 0; flex-wrap: wrap; } }
`;

module.exports = String.raw`
  THEMES.reference = {
    label: 'Reference',
    css: ` + JSON.stringify(CSS) + String.raw`,

    page: function () {
      var parts = { routes: this.routes, flows: this.flows, drift: this.drift }[state.pane]();
      return '<header class="top">' + brand() + navLinks() + '<div class="tools">' + exportButtons('OpenAPI 3.1', 'Postman') + themePicker() + '</div></header>' +
        '<div class="cols' + (parts.panel ? '' : ' two') + '">' +
        '<aside class="side" data-scroll="side">' + parts.side + '</aside>' +
        '<main class="main" data-scroll="detail" data-detail>' + parts.main + footer() + '</main>' +
        (parts.panel ? '<section class="panel" aria-label="Examples" data-scroll="panel">' + parts.panel + '</section>' : '') + '</div>';
    },

    routes: function () {
      var route = currentRoute();
      if (!route) return { side: '', main: noRoutes() };
      var all = responsesOf(route);
      var shown = all.filter(function (r) { return r.label === state.responseTab; })[0] || all[0];
      return {
        side: filterBox('Filter routes') + routeList(function (r) {
          return '<span class="route-label">' + esc(r.description || r.path) + '</span>' + methodTag(r.method);
        }),
        main: '<h1>' + esc(route.description || route.path) + '</h1><div class="endpoint">' + methodTag(route.method) + ' ' + pathText(route.path) + '</div>' +
          requestSections(route) + successSections(route) + errorSection(route),
        panel: '<div class="panel-head"><h2>Request</h2>' + routeActions() + '</div>' + code(curlFor(route)) +
          (shown ? '<hr><div class="panel-head"><h2>Response</h2><div class="tabs">' + all.map(function (r) {
            return '<button type="button" class="tab" data-act="response-tab" data-index="' + esc(r.label) + '" data-value="' + esc(r.label) + '" aria-pressed="' + (r === shown) + '">' + esc(r.label) + '</button>';
          }).join('') + '</div></div>' + (shown.schema ? code(pretty(schemaToExample(shown.schema))) : note(esc(shown.description || 'No response body documented.'))) : '')
      };
    },

    flows: function () {
      if (state.flowView !== 'run') return { side: flowLinks(), main: flowTool() };
      var flow = currentFlow();
      var step = currentStep();
      return {
        side: flowLinks(),
        main: '<h1>' + esc(flow.name) + '</h1><p class="lead">' + esc(flow.description || '') + '</p>' +
          section('Inputs', flowForm() + flowActions()) +
          section('<span class="split"><span>Last run</span>' + flowStatus() + '</span>', stepList()),
        panel: step ? '<div class="panel-head"><h2>Step ' + (step.index + 1) + ', ' + esc(step.name) + '</h2>' + jsonToggle() + '</div>' + stepDetail() : null
      };
    },

    drift: function () {
      var entry = currentDrift();
      var head = '<div class="split"><h1>' + driftHeadline() + '</h1>' + refreshButton() + '</div><p class="lead">' + driftLead() + '</p>';
      if (driftNotice()) return { side: '', main: head };
      return {
        side: '<div class="group-name">Routes with drift</div>' + driftLinks(),
        main: head + driftRoutes().map(function (r) {
          return '<section class="drift-route"><div class="split"><h2><a href="' + esc(routeHref('routes', r)) + '">' + methodTag(r.method) + ' ' + pathText(r.path) + '</a></h2>' + dayBars(r) + '</div>' + driftTable(r) + '</section>';
        }).join(''),
        panel: section('Latest samples, ' + esc(routeKey(entry)), '<p class="note">' + esc(seenText(entry)) + '</p>' + sampleList(entry)) +
          driftParts(entry).filter(function (p) { return p.schema; }).map(function (p) { return section('Declared ' + esc(partLabel(p.part)), schemaTable(p.schema)); }).join('')
      };
    }
  };
`;
