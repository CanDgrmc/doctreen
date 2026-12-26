'use strict';

/**
 * Contract theme: routes read as type signatures, drift reads as a diff.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here. The CSS travels as a JSON string next to the renderer.
 */
const CSS = String.raw`
:root { color-scheme: light; --size: 13px; --font: 'Martian Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace; --mono: var(--font); --radius: 0;
  --bg: #f3f6fb; --surface: #fff; --ink: #14306e; --muted: #46598c; --line: #b9c5de; --edge: #14306e; --accent: #14306e; --accent-ink: #fff;
  --selected: #fff; --ok: #14306e; --bad: #b32112; --bad-soft: #fff; --warn: #b32112; --get: #14306e; --post: #14306e; --put: #14306e; --delete: #14306e; }
:focus-visible { outline-color: #c02616; }
body { line-height: 1.7; }
#app { padding: 24px 40px 48px; }
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 32px; padding-bottom: 14px; border-bottom: 2px solid var(--ink); }
.brand { font-size: 21px; letter-spacing: -.03em; line-height: 1.3; } .version { color: inherit; }
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 24px; } .nav { gap: 24px; flex-wrap: wrap; } .nav-link { padding: 8px 0; }
.nav-link[aria-current] { font-weight: 700; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; } .nav .count { margin-left: 8px; color: var(--warn); }
.cols { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 0 48px; }
.side { padding-top: 24px; } .side .pairs { grid-template-columns: minmax(0, 1fr) auto; } .side h2 { font-size: 13px; margin-top: 26px; } .side .filter { border-width: 0 0 1px; background: none; padding: 0; }
.jump { display: flex; justify-content: space-between; gap: 8px; width: 100%; padding: 5px 0; border: 0; background: none; text-align: left; overflow-wrap: anywhere; } .jump:hover { color: #c02616; }
.item { padding: 5px 0; } .item[aria-current] { text-decoration: underline; text-underline-offset: 5px; } .item .method { display: inline; }
.main { padding-top: 24px; min-width: 0; } .main h1 { font-size: 18px; font-weight: 700; letter-spacing: -.03em; }
.group { margin: 0 0 28px; } .group > h2 { font-size: 17px; font-weight: 700; letter-spacing: -.03em; margin-bottom: 8px; scroll-margin-top: 16px; } .group > h2 + .group-desc { margin: -6px 0 8px; }
.sig { display: grid; grid-template-columns: 76px minmax(0, 1fr) auto; padding: 7px 0; border-top: 1px solid var(--line); overflow-wrap: anywhere; } a.sig:hover { background: #e9eef8; } .method { font-size: inherit; }
.dim { color: var(--muted); } .red { color: var(--bad); } .ref { text-decoration: underline; text-underline-offset: 3px; }
.open { margin: 0 -20px; padding: 10px 20px 22px; background: #fff; border: solid var(--ink); border-width: 2px 0; }
.split { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 24px; }
.open h2 { display: grid; grid-template-columns: 76px minmax(0, 1fr); font-size: 16px; overflow-wrap: anywhere; } .open > p, .halves { padding-left: 76px; }
.halves { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 48px; margin-top: 14px; } .src { margin: 0 0 1.7em; font: inherit; white-space: pre-wrap; overflow-wrap: anywhere; } .src:last-child { margin-bottom: 0; }
.btn { min-height: 38px; font-size: 12px; }
.form-field { grid-template-columns: minmax(80px, auto) minmax(0, 1fr); align-items: center; gap: 10px; } .form { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); } .form .input { border-width: 0 0 1px; background: none; padding: 8px 0; }
.fstep { display: grid; grid-template-columns: 40px minmax(0, 1fr); margin: 0 -20px; padding: 14px 20px 16px; border-top: 1px solid var(--line); } .fstep.tone-bad { background: #fff; border-top: 2px solid var(--bad); } .fstep h3 { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; } .fstep .src { margin-top: 6px; }
.fstep details { margin-top: 10px; } .fstep summary { cursor: pointer; color: var(--muted); } .fstep .code { margin-top: 8px; padding: 12px 14px; border: 1px solid var(--line); background: #fff; font-size: 12px; }
.diff-block { margin-top: 26px; border-top: 2px solid var(--ink); } .diff-block .split { padding: 8px 0; align-items: flex-end; } .diff-block h2 { font-size: 15px; } .diff-block h2 span { font-weight: 400; }
.diff { background: #fff; padding: 8px 0; margin-bottom: 8px; } .diff-line { display: flex; justify-content: space-between; gap: 16px; padding: 2px 12px; color: var(--muted); } .diff-line span:first-child { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; } .diff-line span:last-child { text-align: right; }
.minus { background: #fbe3e0; color: #8f190d; } .plus { background: #dde8fb; color: #123f9c; } .legend { padding: 0 6px; } .bar { background: var(--ink); }
.tool h1 { font-size: 18px; } .tool .flow-info-pre, .tool .creator-step-textarea { font-size: 12px; }
@media (max-width: 900px) { #app { padding: 18px 20px 40px; } .cols, .halves { grid-template-columns: minmax(0, 1fr); } .open > p, .halves { padding-left: 0; } }
`;

module.exports = String.raw`
  THEMES.contract = {
    label: 'Contract',
    css: ` + JSON.stringify(CSS) + String.raw`,

    page: function () {
      var parts = { routes: this.routes, flows: this.flows, drift: this.drift }[state.pane]();
      return '<header class="top">' + brand() + '<div class="tools">' +
        navLinks({ routes: plural(ROUTES.length, 'route'), flows: plural(FLOWS.length, 'flow') }) + exportButtons('openapi.json', 'postman.json') + themePicker() + '</div></header>' +
        '<div class="cols"><aside class="side">' + parts.side + '</aside><main class="main">' + parts.main + footer() + '</main></div>';
    },

    /** One-line type of a schema: a name, or its field names. */
    brief: function (node) {
      if (!node) return 'unknown';
      if (node.type === 'array') return THEMES.contract.brief(node.items) + '[]';
      if (node.ref) return '<span class="ref">' + esc(node.ref) + '</span>';
      if (node.type !== 'object' || !has(node.properties)) return esc(node.type);
      return '{ ' + Object.keys(node.properties).map(function (k) {
        var child = node.properties[k];
        var named = child && (child.ref || (child.type === 'array' && child.items && child.items.ref));
        return esc(k) + (named ? ': ' + THEMES.contract.brief(child) : '');
      }).join(', ') + ' }';
    },

    args: function (route) {
      var req = route.requestSchema || {};
      var names = [req.query, req.body].reduce(function (acc, node) {
        var host = fieldHost(node);
        return acc.concat(host ? Object.keys(host.properties).map(function (k) { return k + (host.properties[k].optional ? '?' : ''); }) : []);
      }, []);
      return names.length ? ' <span class="dim">(' + esc(names.join(', ')) + ')</span>' : '';
    },

    /** Schema as an indented type literal. Output is escaped HTML. */
    literal: function (node, indent) {
      indent = indent || '';
      var self = THEMES.contract;
      if (!node) return 'unknown';
      if (node.type === 'array') return self.literal(node.items, indent) + '[]';
      if (node.type !== 'object' || !has(node.properties)) return esc(node.type);
      var keys = Object.keys(node.properties);
      var width = Math.max.apply(null, keys.map(function (k) { return k.length + (node.properties[k].optional ? 1 : 0); }));
      return '{\n' + keys.map(function (k) {
        var child = node.properties[k];
        var name = k + (child.optional ? '?' : '') + ':';
        var facets = facetsOf(child).filter(function (f) { return f !== 'optional'; }).join(', ');
        return indent + '  ' + esc(name.padEnd(width + 2)) + (indent && child.ref ? '<span class="ref">' + esc(child.ref) + '</span>' : self.literal(child, indent + '  ')) +
          (facets ? '  <span class="dim">// ' + esc(facets) + '</span>' : '');
      }).join('\n') + '\n' + indent + '}';
    },

    block: function (keyword, node) {
      return '<pre class="src"><b>' + keyword + '</b> ' + (node && node.ref ? '<span class="ref">' + esc(node.ref) + '</span> ' : '') + THEMES.contract.literal(node) + '</pre>';
    },

    signature: function (route) {
      var all = responsesOf(route);
      var ok = all.filter(function (r) { return r.ok; });
      return '<a class="sig"' + routeAttrs(route) + '>' + methodTag(route.method) + '<span>' + pathText(route.path) + THEMES.contract.args(route) +
        (ok.length ? ' : ' + ok.map(function (r) { return THEMES.contract.brief(r.schema); }).join(' | ') : '') +
        '<span class="red">' + all.filter(function (r) { return !r.ok; }).map(function (r) { return ' | ' + esc(r.label); }).join('') + '</span></span>' + driftBadge(route) + '</a>';
    },

    opened: function (route) {
      var self = THEMES.contract;
      var req = route.requestSchema || {};
      var headers = route.requestHeaders || {};
      var names = Object.keys(headers);
      var width = Math.max.apply(null, names.map(function (n) { return n.length; }).concat(0));
      var left = (names.length ? '<pre class="src"><b>headers</b> {\n' + names.map(function (n) { return '  ' + esc((n + ':').padEnd(width + 2) + JSON.stringify(headers[n])); }).join('\n') + '\n}</pre>' : '') +
        (route.params.length ? self.block('params', req.params || { type: 'object', properties: route.params.reduce(function (acc, p) { acc[p] = { type: 'string' }; return acc; }, {}) }) : '') +
        (req.query ? self.block('query', req.query) : '') + (req.body ? self.block('body', req.body) : '');
      var all = responsesOf(route);
      var errors = all.filter(function (r) { return !r.ok; });
      var right = all.filter(function (r) { return r.ok; }).map(function (r) {
        return self.block(r.label === 'Success' ? 'returns' : 'returns ' + esc(r.label), r.schema);
      }).join('') + (errors.length ? '<pre class="src red"><b>throws</b>\n' + errors.map(function (r) {
        return '  ' + esc(r.label) + '  ' + esc(r.description || '') + (r.schema ? '\n       ' + self.literal(r.schema, '       ') : '');
      }).join('\n') + '</pre>' : '');
      return '<section class="open" data-detail data-search="' + searchText(route) + '"><div class="split"><h2>' + methodTag(route.method) + pathText(route.path) + '</h2>' + routeActions() + '</div>' +
        (route.description ? '<p class="dim">// ' + esc(route.description) + '</p>' : '') +
        (isObserved(route) ? '<div class="halves"><div>' + left + '</div><div>' + right + '</div></div>' : '<p class="dim">// No schema yet. Declare one, or send this route a request and reload.</p>') + '</section>';
    },

    routes: function () {
      var self = THEMES.contract;
      if (!ROUTES.length) return { side: '', main: noRoutes() };
      return {
        side: filterBox('Filter routes') + '<h2>Routes</h2>' + routeGroups().map(function (g) {
          return '<button type="button" class="jump" data-act="scroll" data-target="group-' + esc(g.name) + '"><span>' + esc(g.name) + '</span><span>' + g.routes.length + '</span></button>';
        }).join(''),
        main: routeGroups().map(function (g) {
          return '<div class="group" data-filter-group><h2 id="group-' + esc(g.name) + '">' + esc(g.name) + '</h2>' + (g.description ? '<div class="group-desc">// ' + esc(g.description) + '</div>' : '') +
            g.routes.map(function (r) { return r === currentRoute() ? self.opened(r) : self.signature(r); }).join('') + '</div>';
        }).join('') + '<p class="note no-match" hidden>No route matches this filter.</p>'
      };
    },

    flowStep: function (s) {
      var lines = s.checks.map(function (c) { return 'assert  ' + esc(c); });
      if (s.error) lines.push('<span class="red">        ' + esc(s.error) + '</span>');
      s.saves.forEach(function (v) { lines.push('let     <b>' + esc(v.name) + '</b>' + (v.value ? ' <span class="dim">// ' + esc(v.value) + '</span>' : '')); });
      return '<section class="fstep tone-' + s.tone + '"><b>' + (s.index + 1) + '</b><div><div class="split"><h3>' + esc(s.method) + ' ' + esc(s.path) + '</h3>' +
        '<span class="step-status">' + (s.status ? 'returned ' + esc(s.status) + ' in ' + s.time : '') + '</span></div><div class="dim">// ' + esc(s.name) + '</div>' +
        '<pre class="src">' + lines.join('\n') + '</pre><details><summary>Request and response</summary>' + code(requestText(s.request)) +
        (s.response ? code(pretty({ status: s.response.status, body: s.response.body })) : '') + '</details></div></section>';
    },

    flows: function () {
      if (state.flowView !== 'run') return { side: flowLinks(), main: flowTool() };
      var flow = currentFlow();
      var result = state.flowResults[state.flow];
      return {
        side: flowLinks() + (result && has(result.vars) ? '<h2>Saved values</h2>' + headerTable(result.vars) : ''),
        main: '<div class="split"><div><h1>' + esc(flow.name) + '</h1>' + (flow.description ? '<p class="dim">// ' + esc(flow.description) + '</p>' : '') + '</div>' + flowActions() + '</div>' + flowForm() +
          '<div class="split"><b>Last run</b>' + flowStatus() + jsonToggle() + '</div>' +
          (state.showJson && result ? code(pretty(result)) : flowSteps().map(THEMES.contract.flowStep).join(''))
      };
    },

    /** Declared schema and received fields as one diff. */
    diff: function (part) {
      var host = fieldHost(part.schema);
      var props = host ? host.properties : {};
      var rows = {};
      part.rows.forEach(function (r) { rows[r.field.replace(/^(\[\])+\./, '')] = r; });
      var names = Object.keys(props).concat(Object.keys(rows).filter(function (n) { return !props[n]; }));
      var width = Math.max.apply(null, names.map(function (n) { return n.length + 2; }).concat(0));
      function line(sign, name, type, remark) {
        return '<div class="diff-line' + (sign === '-' ? ' minus' : sign === '+' ? ' plus' : '') + '"><span>' + esc(sign + ' ' + (name + ':').padEnd(width + 1) + type) + '</span><span>' + esc(remark || '') + '</span></div>';
      }
      return '<div class="diff">' + names.map(function (name) {
        var node = props[name];
        var row = rows[name];
        var label = name + (node && node.optional ? '?' : '');
        if (!row) return line(' ', label, typeName(node));
        var times = row.count + (row.count === 1 ? ' time' : ' times');
        if (row.kind === 'missing-required') return line('-', label, node ? typeName(node) : row.expected, 'missing ' + times);
        if (row.kind === 'unexpected-field') return line('+', label, row.got || 'unknown', 'undeclared ' + times);
        if (!row.kind) return line(' ', label, node ? typeName(node) : 'unknown', mismatches(row.count) + ', details no longer sampled');
        return (node ? line('-', label, typeName(node)) : '') + line('+', label, row.got || 'other type', 'wrong type ' + times);
      }).join('') + '</div>';
    },

    drift: function () {
      var self = THEMES.contract;
      var head = '<div class="split"><h1>' + (driftNotice() ? driftHeadline() : 'Declared and received') + '</h1>' + refreshButton() + '</div><p class="dim">' + (driftLead() ? '// ' + driftLead() : '') + '</p>';
      if (driftNotice()) return { side: '', main: head };
      return {
        side: '<h2 style="margin-top:0">Drifting</h2>' + driftRoutes().map(function (r, i) {
          return '<button type="button" class="jump" data-act="scroll" data-target="drift-' + i + '"><span>' + esc(routeKey(r)) + '</span><span>' + r.total + '</span></button>';
        }).join('') + '<h2>Reading this</h2><div><span class="legend minus">-</span> declared</div><div><span class="legend plus">+</span> received</div>',
        main: head + driftRoutes().map(function (r, i) {
          return '<section class="diff-block" id="drift-' + i + '"><div class="split"><h2><a href="' + esc(routeHref('routes', r)) + '">' + esc(routeKey(r)) + '</a> <span>' + esc(driftParts(r).map(function (p) { return partLabel(p.part); }).join(', ')) + '</span></h2>' + dayBars(r) + '</div>' +
            driftParts(r).map(self.diff).join('') + otherFields(r) + '</section>';
        }).join('')
      };
    }
  };
`;
