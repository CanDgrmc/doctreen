'use strict';

/**
 * Console theme: fill the form, send the real request, compare the reply.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here. The CSS travels as a JSON string next to the renderer.
 */
const CSS = String.raw`
:root { color-scheme: light; --size: 14px; --bg: #dfe2e7; --surface: #fff; --ink: #15181d; --muted: #4d545f; --line: #d5d9e0; --edge: #9aa1ad; --accent: #1f3fd6; --accent-ink: #fff;
  --selected: #e4e9fb; --ok: #17633a; --bad: #a81f1f; --bad-soft: #fbe9e6; --warn: #a33a08; --get: #17633a; --post: #1f3fd6; --put: #854200; --delete: #a81f1f; }
#app { min-height: 100vh; padding: 14px 24px 24px; display: flex; flex-direction: column; gap: 14px; }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 26px; } .brand { font-size: 16px; } .nav { gap: 26px; } .nav-link { padding: 8px 0; } .nav-link[aria-current] { font-weight: 650; text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 2px; } .nav .count { margin-left: 6px; color: var(--warn); font-weight: 600; } .tools { margin-left: auto; display: flex; align-items: center; gap: 22px; }
.bigbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding: 8px 8px 8px 20px; background: #fff; border: 2px solid var(--ink); border-radius: 10px; font-size: 19px; } .bigbar .method { font-size: inherit; } .bigbar .url { flex: 1 1 300px; min-width: 0; font-family: var(--mono); overflow-wrap: anywhere; } .url .origin { color: var(--muted); } .bigbar .title { flex: 1 1 300px; font-weight: 650; } .bigbar .title small { font-size: 14px; font-weight: 400; color: var(--muted); margin-left: 8px; }
.bigbar .btn { min-height: 46px; padding: 0 24px; font-size: 16px; }
.cols { flex: 1; min-height: 0; display: grid; gap: 14px; grid-template-columns: 260px minmax(0, 1fr) minmax(0, 1fr); } .cols.even { grid-template-columns: minmax(260px, .75fr) minmax(0, 1fr) minmax(0, 1fr); } .cols.two { grid-template-columns: 260px minmax(0, 1fr); }
.col { min-width: 0; padding: 22px 26px 28px; background: #fff; border-radius: 10px; } .col.bare { background: none; padding: 0 4px 0 0; } .col > h2, .col-head h2 { font-size: 20px; line-height: 1.25; font-weight: 650; } .col-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 16px; }
.sec { margin-top: 24px; } .sec > h2 { font-size: 15px; } .filter { margin-bottom: 4px; } .group { margin-top: 12px; } .group-name { padding: 0 10px 2px; } .group-desc { padding: 0 10px 4px; }
.route { padding: 5px 10px; border-radius: 6px; } .route .method { flex: 0 0 48px; } .route .path { flex: 1; min-width: 0; font-family: var(--mono); font-size: 13px; } .route:hover { background: #d1d5dc; } .route[aria-current] { background: #fff; }
.items { margin: 8px -10px 0; } .item:hover { background: #eef0f3; } .item[aria-current] { background: var(--selected); } .item .path { font-family: var(--mono); font-size: 13px; } .bars { margin-top: 6px; }
.rows .form-field { grid-template-columns: 140px minmax(0, 1fr); align-items: center; gap: 12px; } .rows .hint { display: block; font-size: 13px; } .rows .form { grid-template-columns: minmax(0, 1fr); gap: 10px; margin: 6px 0 0; } textarea.input { font-family: var(--mono); font-size: 13px; min-height: 220px; resize: vertical; }
.code { background: #15181d; color: #e4e7ec; border-radius: 6px; padding: 16px 20px; max-height: 60vh; overflow: auto; } .actions { margin-top: 24px; } .bigbar .actions { margin: 0; } .bigbar .actions .btn:not(.primary) { font-size: 14px; padding: 0 16px; background: #e7e9ed; border-color: #e7e9ed; }
.verdict { font-weight: 600; } .verdict.ok { color: var(--ok); } .verdict.bad { color: var(--bad); } .issues { margin: 10px 0; padding-left: 18px; color: var(--bad); }
.steps { margin: 10px -12px 0; } .step { border: 0; border-radius: 6px; padding: 12px; } .fail { color: var(--bad); font-weight: 600; margin-top: 12px; } .drift-row { grid-template-columns: minmax(0, 1fr) auto; } .drift-kind { display: none; } .drift-text { grid-column: 1; color: var(--muted); } .drift-count { grid-column: 2; grid-row: 1; color: var(--warn); } .drift-field { font-size: 16px; }
@media (min-width: 1101px) { #app { height: 100vh; } .col { overflow-y: auto; } }
@media (max-width: 1100px) { .cols, .cols.even, .cols.two { grid-template-columns: minmax(0, 1fr); } .tools { margin-left: 0; flex-wrap: wrap; } }
@media (max-width: 560px) { #app { padding: 12px; } .col { padding: 18px 16px 24px; } .rows .form-field { grid-template-columns: minmax(0, 1fr); gap: 4px; } }
`;

module.exports = String.raw`
  THEMES.console = {
    label: 'Console',
    css: ` + JSON.stringify(CSS) + String.raw`,

    page: function () {
      var parts = { routes: this.routes, flows: this.flows, drift: this.drift }[state.pane]();
      return '<header class="top">' + brand() + navLinks() + '<div class="tools">' + exportButtons('OpenAPI 3.1', 'Postman') + themePicker() + '</div></header>' +
        (parts.bar ? '<div class="bigbar">' + parts.bar + '</div>' : '') + '<main class="cols ' + (parts.cls || '') + '">' + parts.cols + '</main>';
    },

    col: function (body, name, cls) {
      return '<section class="col ' + (cls || '') + '" data-scroll="' + name + '"' + (name === 'detail' ? ' data-detail' : '') + '>' + body + '</section>';
    },

    control: function (field, values) {
      var attrs = ' class="input" id="req-' + esc(field.key) + '" data-request="' + esc(field.key) + '"';
      var node = field.node;
      var options = Array.isArray(node.enum) ? node.enum.map(String) : node.type === 'boolean' ? ['true', 'false'] : null;
      if (options) {
        return '<select' + attrs + '>' + [''].concat(options).map(function (o) {
          return '<option value="' + esc(o) + '"' + (values[field.key] === o ? ' selected' : '') + '>' + (o === '' ? 'Not set' : esc(o)) + '</option>';
        }).join('') + '</select>';
      }
      return '<input' + attrs + ' value="' + esc(values[field.key]) + '"' + (node.type === 'number' ? ' inputmode="decimal"' : '') + '>';
    },

    fieldset: function (title, fields, values) {
      if (!fields.length) return '';
      return section(title, '<div class="form">' + fields.map(function (f) {
        return formField(f.name, title === 'Headers' ? '' : typeName(f.node) + (f.node.optional ? ', optional' : ''), THEMES.console.control(f, values));
      }).join('') + '</div>', 'rows');
    },

    reply: function (route) {
      var reply = state.reply[routeKey(route)];
      if (!reply) return '<h2>Reply</h2><p class="note">Send the request to see what comes back. It runs for real, against ' + esc(window.location.origin) + '.</p>';
      if (reply.pending) return '<h2>Sending…</h2>';
      if (reply.error) return '<h2>Not sent</h2><p class="fail" role="alert">' + esc(reply.error) + '</p>';
      var verdict = !reply.documented ? ['bad', 'Status not documented'] : !reply.checked ? ['', 'No schema to check'] : reply.issues.length ? ['bad', 'Does not match schema'] : ['ok', 'Matches schema'];
      return '<div class="col-head"><h2>' + esc(reply.status + ' ' + reply.statusText) + '</h2><span><span class="verdict ' + verdict[0] + '" role="status">' + verdict[1] + '</span> <span class="note">' + reply.ms + ' ms</span></span></div>' +
        (reply.issues.length ? '<ul class="issues">' + reply.issues.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' : '') +
        '<div style="margin-top:14px">' + (reply.text ? code(reply.text) : note('Empty body.')) + '</div>';
    },

    routes: function () {
      var self = THEMES.console;
      var route = currentRoute();
      if (!route) return { cls: 'two', cols: self.col('', 'side', 'bare') + self.col(noRoutes(), 'detail') };
      var values = requestValues(route);
      var fields = requestFields(route);
      var body = isBodyMethod(route.method) && !hasFlatBody(route)
        ? section('Body', '<textarea class="input" id="req-json" data-request="json" aria-label="JSON body" spellcheck="false">' + esc(values.json) + '</textarea>')
        : self.fieldset('Body', fields.body, values);
      var pending = (state.reply[routeKey(route)] || {}).pending;
      return {
        bar: methodTag(route.method) + '<span class="url"><span class="origin">' + esc(window.location.origin) + '</span>' + esc(route.path) + '</span>' + button('Send request', 'send', 'primary', pending ? ' disabled' : ''),
        cols: self.col(filterBox('Filter routes') + routeList(function (r) { return methodTag(r.method) + pathText(r.path); }), 'side', 'bare') +
          self.col('<h2>' + esc(route.description || route.path) + '</h2>' + self.fieldset('Path parameters', fields.path, values) + self.fieldset('Query', fields.query, values) + body + self.fieldset('Headers', fields.headers, values) + routeActions(), 'detail') +
          self.col(self.reply(route) + successSections(route) + errorSection(route), 'reply')
      };
    },

    flows: function () {
      var self = THEMES.console;
      var flow = currentFlow();
      if (state.flowView !== 'run') return { cls: 'two', cols: self.col('<h2>Flows</h2>' + flowLinks(), 'side') + self.col(flowTool(), 'detail') };
      var step = currentStep();
      return {
        cls: 'even',
        bar: '<span class="title">' + esc(flow.name) + '<small>' + esc(flow.description || '') + '</small></span>' + flowActions(),
        cols: self.col('<h2>Inputs</h2><div class="one">' + flowForm() + '</div>' + section('Flows', flowLinks()), 'side') +
          self.col('<div class="col-head"><h2>Last run</h2>' + flowStatus() + '</div>' + stepList(), 'detail') +
          self.col(step ? '<div class="col-head"><h2>' + esc(step.name) + '</h2>' + jsonToggle() + '</div>' + stepDetail() : '', 'reply')
      };
    },

    drift: function () {
      var self = THEMES.console;
      var bar = '<span class="title">' + driftHeadline() + '<small>' + driftLead() + '</small></span>' + refreshButton('primary');
      if (driftNotice()) return { bar: bar, cols: '' };
      var entry = currentDrift();
      return {
        cls: 'even',
        bar: bar,
        cols: self.col('<h2>Routes</h2>' + driftLinks(function (r) { return '<span>' + methodTag(r.method) + ' ' + pathText(r.path) + dayBars(r) + '</span>'; }), 'side') +
          self.col('<h2>' + esc(routeKey(entry)) + '</h2><p class="note">' + esc(seenText(entry)) + '</p>' + section('Fields', driftTable(entry)) + (dayBars(entry) ? section('Last 7 days', dayBars(entry, true)) : '') + '<div class="actions">' + openRoute(entry) + '</div>', 'detail') +
          self.col('<h2>Latest samples</h2>' + sampleList(entry), 'reply')
      };
    }
  };
`;
