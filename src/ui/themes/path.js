'use strict';

/**
 * Path theme: what you send on the left, every way it can end on the right.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here. The CSS travels as a JSON string next to the renderer.
 */
const CSS = String.raw`
:root { color-scheme: light; --font: 'Bricolage Grotesque', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; --radius: 10px; --bg: #f1eff6; --surface: #fff; --ink: #231a3d; --muted: #564b72; --line: #d8d2e6; --edge: #9c90bd; --accent: #4b2fb3; --accent-ink: #fff;
  --selected: #4b2fb3; --ok: #0f4a5f; --bad: #7d3603; --bad-soft: #fbe9d9; --warn: #7d3603; --get: inherit; --post: inherit; --put: inherit; --delete: inherit; }
.frame { display: grid; grid-template-columns: 264px minmax(0, 1fr); min-height: 100vh; }
.side { display: flex; flex-direction: column; background: #2a1f4d; color: #e9e4f7; padding: 26px 20px 24px; --muted: #c5bbe2; --warn: #ffc79a; --edge: #7a6ba8; --surface: #3a2d66; }
.side > * { flex: none; } .brand { padding: 0 10px; } .brand strong { display: block; font-size: 19px; color: #fff; overflow-wrap: anywhere; }
.nav { gap: 4px; margin: 18px 0; } .nav-link { flex: 1; padding: 8px 0; text-align: center; border-radius: 8px; } .nav-link[aria-current] { background: #f1eff6; color: #2a1f4d; font-weight: 600; --warn: #7d3603; } .nav .count { margin-left: 5px; color: var(--warn); font-weight: 600; font-size: 13px; }
.side .filter { background: #3a2d66; border-color: transparent; } .group { margin-top: 14px; } .group-name { padding: 0 10px; font-weight: 400; font-size: 14px; color: var(--muted); } .group-desc { padding: 0 10px 4px; }
.route { padding: 5px 10px; border-radius: 8px; font-size: 14px; color: #fff; } .route .method { flex: 0 0 52px; font-weight: 400; color: #d3c8f3; } .route .path { flex: 1; min-width: 0; } .route:hover, .side .item:hover { background: #3a2d66; } .route[aria-current], .side .item[aria-current] { background: var(--accent); color: #fff; }
.side > .side-foot { margin-top: auto; padding-top: 24px; display: grid; gap: 6px; } .side-foot .link { padding: 4px 10px; } .theme-select { width: 100%; }
.main { padding: 34px 44px 48px; min-width: 0; } .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; } .main h1 { font-size: 36px; line-height: 1.1; font-weight: 700; letter-spacing: -.02em; } .main h1 .method { font-size: inherit; } .lead { font-size: 18px; margin-top: 6px; }
.btn { min-height: 42px; } .head .actions .btn:first-child:not(.quiet) { background: var(--accent); border-color: var(--accent); color: #fff; }
.lanes { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 110px; margin-top: 32px; align-items: center; } .lanes > svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } .lanes path { fill: none; stroke: #b4540a; stroke-width: 3; } .lanes path.ok { stroke: #1f6f8b; stroke-width: 6; }
.card { background: #fff; border-radius: 16px; padding: 22px 26px; min-width: 0; } .card > h2 { font-size: 21px; line-height: 1.3; font-weight: 700; } .card .sec { margin-top: 18px; } .card .sec > h2 { font-size: 16px; } .ends { display: grid; gap: 20px; min-width: 0; }
.card.ok { background: #dcecf1; --line: #b3d2dc; --muted: #2f5665; } .card.ok > h2 { color: #0f4a5f; } .card.bad { background: #fbe9d9; --line: #efcfb2; --muted: #6d4526; } .card.bad > h2 { color: #7d3603; } .card .fields { margin-top: 12px; }
.field { --field-cols: minmax(90px, 140px) minmax(70px, auto) minmax(0, 1fr); } .field:last-child { border-bottom: 0; }
.track { display: flex; align-items: stretch; overflow-x: auto; padding-bottom: 8px; margin-top: 14px; } .stopcard { display: flex; flex-direction: column; justify-content: flex-start; align-items: stretch; flex: 1 0 230px; padding: 20px 22px; border: 0; border-radius: 16px; background: #fff; text-align: left; line-height: inherit; --line: #d8d2e6; } .stopcard > * { display: block; } .stopcard.tone-ok { background: #dcecf1; --line: #b3d2dc; } .stopcard.tone-bad { background: #fbe9d9; } .stopcard[aria-current] { box-shadow: inset 0 0 0 3px var(--accent); }
.stopcard .step-name { font-size: 20px; font-weight: 700; } .stopcard .step-path { font-family: var(--font); font-size: 15px; } .stopcard .big { font-size: 30px; line-height: 1; font-weight: 700; margin: 14px 0 12px; } .stopcard .big small { font-size: 15px; font-weight: 500; } .stopcard .check, .stopcard .save { padding: 5px 0; border-top: 1px solid var(--line); color: inherit; font-size: 15px; }
.link-line { flex: 0 0 84px; align-self: center; position: relative; height: 34px; display: flex; align-items: center; justify-content: center; } .link-line::before { content: ''; position: absolute; left: 0; right: 0; top: 14px; height: 6px; background: #1f6f8b; } .link-line.idle::before { background: #9c90bd; } .link-line b { position: relative; max-width: 78px; overflow: hidden; text-overflow: ellipsis; background: #231a3d; color: #fff; border-radius: 12px; padding: 3px 9px; font-size: 13px; }
.twin { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 0 32px; background: #fff; border-radius: 16px; padding: 4px 26px 22px; margin-top: 22px; } .twin .sec { margin-top: 18px; } .status-line { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: 28px; font-size: 18px; } .status-line .link { font-size: 15px; padding: 0; }
.pair { display: grid; grid-template-columns: minmax(0, 1fr) 120px minmax(0, 1fr); margin-top: 12px; } .pair.legend { margin-top: 26px; font-weight: 600; color: var(--muted); }
.end { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 12px; min-height: 54px; padding: 6px 20px; border-radius: 12px; background: #fff; overflow-wrap: anywhere; } .end.ok { background: #dcecf1; color: #0f4a5f; } .end.bad { background: #fbe9d9; color: #7d3603; } .end.gap { background: none; border: 2px dashed #c9966e; color: #7d3603; font-weight: 600; }
.wire { align-self: center; height: 5px; background: #b4540a; position: relative; } .wire.ok { height: 3px; background: #1f6f8b; } .wire.lost { margin-right: 38px; } .wire.new { margin-left: 38px; } .wire.lost::after, .wire.new::after { content: ''; position: absolute; top: -12px; width: 5px; height: 29px; background: inherit; } .wire.lost::after { right: 0; } .wire.new::after { left: 0; }
.drift-route { margin-top: 26px; scroll-margin-top: 20px; } .drift-route > .head { align-items: baseline; } .drift-route h2 { font-size: 20px; font-weight: 700; } .drift-route h2 .method { font-size: inherit; } .drift-route h2 span.what { font-weight: 400; font-size: 16px; color: var(--muted); margin-left: 6px; } .warn-text { color: var(--warn); font-weight: 600; }
@media (min-width: 901px) { .frame { height: 100vh; min-height: 0; } .side, .main { overflow-y: auto; } }
@media (max-width: 1180px) { .lanes { grid-template-columns: minmax(0, 1fr); gap: 20px; } .lanes > svg { display: none; } }
@media (max-width: 900px) { .frame { grid-template-columns: minmax(0, 1fr); } .main { padding: 26px 20px 40px; } .main h1 { font-size: 28px; } .pair { grid-template-columns: minmax(0, 1fr) 40px minmax(0, 1fr); } .wire.lost { margin-right: 12px; } .wire.new { margin-left: 12px; } .end { padding: 6px 12px; } }
`;

module.exports = String.raw`
  THEMES.path = {
    label: 'Path',
    css: ` + JSON.stringify(CSS) + String.raw`,

    page: function () {
      var parts = { routes: this.routes, flows: this.flows, drift: this.drift }[state.pane]();
      return '<div class="frame"><aside class="side" data-scroll="side">' + brand() + navLinks() + parts.side +
        '<div class="side-foot">' + exportButtons('Export OpenAPI', 'Export Postman') + themePicker() + '</div></aside>' +
        '<main class="main" data-scroll="detail" data-detail>' + parts.main + footer() + '</main></div>';
    },

    head: function (title, lead, actions) {
      return '<div class="head"><div><h1>' + title + '</h1><p class="lead">' + lead + '</p></div>' + (actions || '') + '</div>';
    },

    /** Curves from the request card to each response card. */
    after: function (root) {
      var lanes = root.querySelector('.lanes');
      if (!lanes) return;
      var svg = lanes.querySelector('svg');
      var box = lanes.getBoundingClientRect();
      var from = lanes.querySelector('[data-from]').getBoundingClientRect();
      var x1 = from.right - box.left;
      var y1 = from.top - box.top + from.height / 2;
      var paths = Array.prototype.map.call(lanes.querySelectorAll('[data-to]'), function (el) {
        var to = el.getBoundingClientRect();
        var x2 = to.left - box.left;
        var y2 = to.top - box.top + to.height / 2;
        var mid = (x1 + x2) / 2;
        return '<path class="' + el.getAttribute('data-to') + '" d="M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ' ' + mid + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>';
      });
      svg.innerHTML = paths.reverse().join('');
    },

    routes: function () {
      var route = currentRoute();
      if (!route) return { side: '', main: noRoutes() };
      var ends = responsesOf(route).map(function (r) {
        var title = r.label === 'Success' ? 'You get ' + (r.schema && r.schema.ref ? esc(typeName(r.schema)) : 'back') : esc(r.label) + (r.ok && r.schema && r.schema.ref ? ', ' + esc(typeName(r.schema)) : '');
        return '<section class="card ' + (r.ok ? 'ok' : 'bad') + '" data-to="' + (r.ok ? 'ok' : 'bad') + '"><h2>' + title + '</h2>' + (r.description ? '<div>' + esc(r.description) + '</div>' : '') + (r.schema ? schemaTable(r.schema) : '') + '</section>';
      }).join('');
      return {
        side: filterBox('Filter routes') + routeList(function (r) { return methodTag(r.method) + pathText(r.path); }),
        main: THEMES.path.head(methodTag(route.method) + ' ' + pathText(route.path), esc(route.description || ''), routeActions()) +
          '<div class="lanes"><svg aria-hidden="true"></svg><section class="card" data-from><h2>You send</h2>' + (requestSections(route) || note('Nothing beyond the request itself.')) + '</section>' +
          '<div class="ends">' + (ends || '<section class="card" data-to="bad"><h2>No response documented</h2></section>') + '</div></div>'
      };
    },

    flows: function () {
      if (state.flowView !== 'run') return { side: flowLinks(), main: flowTool() };
      var flow = currentFlow();
      var steps = flowSteps();
      return {
        side: flowLinks(),
        main: THEMES.path.head(esc(flow.name), esc(flow.description || ''), flowActions()) + flowForm() +
          '<div class="status-line">' + flowStatus() + jsonToggle() + '</div><div class="track" data-scroll="track">' + steps.map(function (s, i) {
            var next = steps[i + 1];
            return '<button type="button" class="stopcard tone-' + s.tone + '" data-act="step" data-index="' + i + '"' + (state.step === i ? ' aria-current="true"' : '') + '><span class="step-name">' + esc(s.name) + '</span>' +
              '<span class="step-path">' + esc(s.method) + ' ' + esc(s.path) + '</span>' + (s.status ? '<span class="big step-status">' + esc(s.status) + ' <small>' + s.time + '</small></span>' : '<span class="big">' + (i + 1) + '</span>') + stepBody(s) + '</button>' +
              (next ? '<span class="link-line ' + (next.tone === 'idle' ? 'idle' : '') + '">' + (next.uses.length ? '<b title="' + esc(next.uses.join(', ')) + '">' + esc(next.uses[0]) + (next.uses.length > 1 ? ' +' + (next.uses.length - 1) : '') + '</b>' : '') + '</span>' : '');
          }).join('') + '</div><div class="twin">' + stepDetail() + '</div>'
      };
    },

    /** One field as declared, a wire, and the same field as received. */
    pairRow: function (name, node, row) {
      var declared = node ? '<div class="end"><b>' + esc(name) + '</b><span>' + esc(typeName(node)) + (node.optional ? ', optional' : '') + '</span></div>' : '<div class="end gap">Not declared</div>';
      if (!row) return '<div class="pair">' + declared + '<span class="wire ok"></span><div class="end ok"><b>' + esc(name) + '</b><span>' + esc(typeName(node)) + '</span></div></div>';
      var times = row.count + (row.count === 1 ? ' time' : ' times');
      if (row.kind === 'missing-required') return '<div class="pair">' + declared + '<span class="wire lost"></span><div class="end gap">Missing ' + times + '</div></div>';
      if (!row.kind) return '<div class="pair">' + declared + '<span class="wire"></span><div class="end bad"><b>' + esc(row.field) + '</b><span>' + mismatches(row.count) + '</span></div></div>';
      return '<div class="pair">' + declared + '<span class="wire ' + (row.kind === 'unexpected-field' ? 'new' : '') + '"></span><div class="end bad"><b>' + esc(row.field) + '</b><span>' + esc(row.got || 'other type') + ', ' + times + '</span></div></div>';
    },

    drift: function () {
      var self = THEMES.path;
      if (driftNotice()) return { side: '', main: self.head(driftHeadline(), driftLead(), '<div class="actions">' + refreshButton('quiet') + '</div>') };
      var entry = currentDrift();
      return {
        side: driftLinks(),
        main: self.head('What you declared, what arrived', driftLead(), '<div class="actions">' + refreshButton('quiet') + '</div>') +
          driftParts(entry).map(function (part, i) {
            var host = fieldHost(part.schema);
            var props = host ? host.properties : {};
            var rows = {};
            part.rows.forEach(function (r) { rows[r.field.replace(/^(\[\])+\./, '')] = r; });
            var calm = Object.keys(props).filter(function (n) { return !rows[n]; });
            return '<section class="drift-route"><div class="head"><h2>' + methodTag(entry.method) + ' ' + pathText(entry.path) + '<span class="what">' + esc(partLabel(part.part)) + '</span></h2>' + (i === 0 ? openRoute(entry) : '') + '</div>' +
              (i === 0 ? '<p class="note">' + esc(seenText(entry)) + '</p>' : '') +
              '<div class="pair legend"><span>Declared</span><span></span><span>Received</span></div>' +
              Object.keys(rows).map(function (n) { return self.pairRow(n, props[n], rows[n]); }).join('') +
              calm.map(function (n) { return self.pairRow(n, props[n], null); }).join('') + '</section>';
          }).join('') + otherFields(entry) + '<div class="twin">' + (dayBars(entry) ? section('Last 7 days', dayBars(entry, true)) : '') + section('Latest samples', sampleList(entry)) + '</div>'
      };
    }
  };
`;
