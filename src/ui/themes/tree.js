'use strict';

/**
 * Tree theme: the path hierarchy drawn as a tree, detail on the right.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here. The CSS travels as a JSON string next to the renderer.
 */
const CSS = String.raw`
:root { color-scheme: light; --font: Figtree, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; --bg: #e4ebe6; --surface: #fff; --ink: #14261d; --muted: #43574c; --line: #cbd8cf; --edge: #8ea598; --accent: #173a2b; --accent-ink: #fff;
  --selected: #d5e0d8; --ok: #173a2b; --bad: #9c3412; --bad-soft: #f8ece6; --warn: #9c3412; --get: #173a2b; --post: #173a2b; --put: #173a2b; --delete: #173a2b; }
.halves { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); min-height: 100vh; }
.left { display: flex; flex-direction: column; min-width: 0; padding: 26px 0 0 36px; } .right { background: #fff; padding: 36px 44px 48px; min-width: 0; }
.top { padding-right: 24px; } .brand strong { font-size: 24px; font-weight: 700; letter-spacing: -.01em; overflow-wrap: anywhere; }
.bar-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 20px; margin-top: 4px; } .nav { gap: 20px; } .nav-link { padding: 8px 0; } .nav-link[aria-current] { font-weight: 700; } .nav .count { margin-left: 6px; color: var(--warn); font-weight: 600; }
.theme-select, .filter { border-radius: 20px; background: transparent; } .filter { max-width: 230px; padding: 0 16px; margin-top: 10px; }
.canvas { flex: 1; overflow: auto; margin-top: 14px; padding: 0 24px 32px 0; } .tree { position: relative; } .tree svg { position: absolute; inset: 0; }
.tree path { fill: none; stroke: #8ea598; stroke-width: 2; } .tree path.on { stroke: var(--accent); stroke-width: 4; } .tree path.warn { stroke: var(--warn); }
.root, .node, .leaf { position: absolute; height: 30px; line-height: 30px; white-space: nowrap; } .root { width: 28px; border-radius: 15px; background: var(--accent); color: #fff; text-align: center; font-weight: 700; }
.node { font-size: 17px; font-weight: 500; } .node.on { font-weight: 700; } .node.faint { color: var(--muted); }
.leaf { display: inline-flex; align-items: center; gap: 6px; padding: 0 12px; border-radius: 15px; background: #cbd8cf; color: var(--accent); font-size: 13px; font-weight: 700; } .leaf .drift-badge { display: none; }
.leaf:hover { background: #b7c9bd; } .leaf[aria-current] { background: var(--accent); color: #fff; } .leaf.warn { background: #f3d9c9; color: #7a270c; } .leaf.warn[aria-current] { background: var(--warn); color: #fff; }
.tree .is-filtered { display: inline-flex !important; opacity: .25; }
.head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; } .right h1 { font-size: 29px; line-height: 1.15; font-weight: 700; letter-spacing: -.015em; } .endpoint { margin-top: 8px; font-size: 17px; } .method { font-size: inherit; }
.run-line { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-top: 28px; } .btn, .tool button { border-radius: 20px; } .head .actions .btn:first-child, .btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.sec > h2 { font-size: 18px; font-weight: 700; } .fields { margin-left: 5px; border-left: 2px solid var(--edge); } .field, .field:last-child { border: 0; padding: 5px 0; } .field { --field-cols: minmax(120px, 160px) minmax(70px, auto) minmax(0, 1fr); --note-indent: calc(20px + var(--depth, 0) * 18px); } .field-note { text-align: left; }
.field-name { position: relative; padding-left: calc(20px + var(--depth, 0) * 18px); } .field-name::before { content: ''; position: absolute; left: calc(var(--depth, 0) * 18px); top: 11px; width: 12px; height: 2px; background: var(--edge); }
.error { border: 0; padding: 5px 0; } .code { background: #eef3ef; border-radius: 12px; padding: 14px 18px; } .input { border-radius: 20px !important; padding: 8px 16px; } .right .item { border-radius: 20px; padding: 7px 14px; } .right .item[aria-current] { background: #eef3ef; font-weight: 600; } .items { margin: 0 -14px 24px; display: flex; flex-wrap: wrap; }
.trunk { position: relative; padding: 8px 24px 8px 0; } .stop { position: relative; display: grid; grid-template-columns: 60px minmax(0, 1fr); width: 100%; padding: 0 0 26px; border: 0; background: none; text-align: left; line-height: inherit; }
.stop::before { content: ''; position: absolute; left: 16px; top: 36px; bottom: 0; width: 4px; background: #8ea598; } li:last-child .stop::before { display: none; } .stop.tone-ok::before { background: var(--accent); }
.dot { width: 36px; height: 36px; border-radius: 18px; background: #8ea598; color: #14261d; font-weight: 700; text-align: center; line-height: 36px; } .tone-ok .dot { background: var(--accent); color: #fff; } .tone-bad .dot { background: var(--bad); color: #fff; }
.stop-body > * { display: block; } .stop-body .step-name { font-size: 19px; font-weight: 700; } .stop[aria-current] .step-name { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; } .stop .step-path { font-family: var(--font); font-size: 15px; } .stop .step-status { font-weight: 600; margin: 4px 0; }
.stop .save b { display: inline-block; background: var(--accent); color: #fff; border-radius: 13px; padding: 1px 12px; margin: 4px 0; }
.drift-row, .sample { border: 0; padding: 6px 0; } .quiet { color: var(--muted); font-size: 14px; }
@media (min-width: 901px) { .halves { height: 100vh; min-height: 0; } .left { min-height: 0; } .right { overflow-y: auto; } }
@media (max-width: 900px) { .halves { grid-template-columns: minmax(0, 1fr); min-height: 0; } .left { padding: 20px 0 0 20px; } .right { padding: 28px 20px 40px; } }
`;

module.exports = String.raw`
  THEMES.tree = {
    label: 'Tree',
    css: ` + JSON.stringify(CSS) + String.raw`,

    page: function () {
      var parts = { routes: this.routes, flows: this.flows, drift: this.drift }[state.pane]();
      return '<div class="halves"><div class="left"><header class="top">' + brand() + '<div class="bar-row">' + navLinks() + exportButtons('OpenAPI', 'Postman') + themePicker() + '</div></header>' +
        '<section class="canvas" aria-label="Tree" data-scroll="canvas-' + state.pane + '">' + parts.left + '</section></div>' +
        '<main class="right" data-scroll="detail" data-detail>' + parts.right + footer() + '</main></div>';
    },

    /**
     * Path segments as a trie. Runs of single-child segments without routes of
     * their own collapse into one node ("api/v1").
     */
    trie: function (routes) {
      var root = { name: '', kids: [], routes: [] };
      routes.forEach(function (route) {
        var at = root;
        route.path.split('/').filter(Boolean).forEach(function (seg) {
          var next = at.kids.filter(function (k) { return k.name === seg; })[0];
          if (!next) { next = { name: seg, kids: [], routes: [] }; at.kids.push(next); }
          at = next;
        });
        at.routes.push(route);
      });
      (function collapse(node) {
        node.kids = node.kids.map(function (kid) {
          while (!kid.routes.length && kid.kids.length === 1) {
            kid = { name: kid.name + '/' + kid.kids[0].name, kids: kid.kids[0].kids, routes: kid.kids[0].routes };
          }
          collapse(kid);
          return kid;
        });
      })(root);
      return root;
    },

    /**
     * Lays the trie out left to right, one row per leaf.
     * "leaf(route)" returns { html, cls }; "edge(routes)" a path class.
     */
    draw: function (leaf, edge) {
      var ROW = 44;
      var root = THEMES.tree.trie(ROUTES);
      var ctx = document.createElement('canvas').getContext('2d');
      ctx.font = '700 17px ' + window.getComputedStyle(document.body).fontFamily;
      var paths = [];
      var nodes = [];
      var row = 0;
      var maxX = 0;

      function all(node) {
        return node.kids.reduce(function (acc, k) { return acc.concat(all(k)); }, node.routes.slice());
      }

      function pills(routes, x, y) {
        ctx.font = '700 13px ' + window.getComputedStyle(document.body).fontFamily;
        routes.forEach(function (route) {
          var look = leaf(route);
          nodes.push('<a class="leaf ' + (look.cls || '') + '" style="left:' + x + 'px;top:' + (y - 15) + 'px"' + look.attrs + '>' + look.html + '</a>');
          x += ctx.measureText(look.text).width + 36;
        });
        ctx.font = '700 17px ' + window.getComputedStyle(document.body).fontFamily;
        maxX = Math.max(maxX, x);
      }

      function connect(x1, y1, x2, y2, routes) {
        var mid = (x1 + x2) / 2;
        var look = edge(routes);
        paths.push({ on: !!look.cls, html: '<path class="' + look.cls + '"' + (look.width ? ' style="stroke-width:' + look.width + '"' : '') +
          ' d="M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ' ' + mid + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>' });
      }

      // Returns the node's own y. Children are placed first, the node centres on them.
      function place(node, x) {
        var end = x + Math.ceil(ctx.measureText(node.name).width) + 10;
        var branches = [];
        if (node.routes.length && node.kids.length) {
          var own = row++ * ROW + 24;
          pills(node.routes, end + 62, own);
          branches.push([own, node.routes]);
        }
        node.kids.forEach(function (kid) { branches.push([place(kid, end + 62), all(kid)]); });
        var y = branches.length ? (branches[0][0] + branches[branches.length - 1][0]) / 2 : row++ * ROW + 24;
        branches.forEach(function (b) { connect(end, y, end + 56, b[0], b[1]); });
        if (!node.kids.length) pills(node.routes, end + 6, y);
        var look = edge(all(node));
        nodes.push('<span class="node ' + (look.cls ? 'on' : look.faint ? 'faint' : '') + '" style="left:' + x + 'px;top:' + (y - 15) + 'px">' + esc(node.name) + '</span>');
        return y;
      }

      var tops = [];
      if (root.routes.length) { var y0 = row++ * ROW + 24; pills(root.routes, 90, y0); tops.push([y0, root.routes]); }
      root.kids.forEach(function (kid) { tops.push([place(kid, 90), all(kid)]); });
      var rootY = tops.length ? (tops[0][0] + tops[tops.length - 1][0]) / 2 : 24;
      tops.forEach(function (t) { connect(28, rootY, 84, t[0], t[1]); });
      paths.sort(function (a, b) { return a.on - b.on; });

      var height = row * ROW + 8;
      return '<div class="tree" style="width:' + (maxX + 20) + 'px;height:' + height + 'px"><svg aria-hidden="true" width="' + (maxX + 20) + '" height="' + height + '">' +
        paths.map(function (p) { return p.html; }).join('') + '</svg><span class="root" style="left:0;top:' + (rootY - 15) + 'px">/</span>' + nodes.join('') + '</div>';
    },

    head: function (title, endpoint, actions) {
      return '<div class="head"><div><h1>' + title + '</h1>' + (endpoint ? '<div class="endpoint">' + endpoint + '</div>' : '') + '</div>' + (actions || '') + '</div>';
    },

    routes: function () {
      var self = THEMES.tree;
      var route = currentRoute();
      if (!route) return { left: '', right: noRoutes() };
      return {
        left: filterBox('Find a path') + self.draw(function (r) {
          return { html: esc(r.method) + driftBadge(r), text: r.method, attrs: routeAttrs(r) + ' aria-label="' + esc(routeKey(r)) + '" title="' + esc(r.description || routeKey(r)) + '"' };
        }, function (routes) { return { cls: routes.indexOf(route) !== -1 ? 'on' : '' }; }),
        right: self.head(esc(route.description || route.path), methodTag(route.method) + ' ' + pathText(route.path), routeActions()) +
          requestSections(route) + successSections(route) + errorSection(route, true)
      };
    },

    flows: function () {
      var self = THEMES.tree;
      var flow = currentFlow();
      var left = '<ol class="steps trunk">' + flowSteps().map(function (s) {
        return '<li><button type="button" class="stop tone-' + s.tone + '" data-act="step" data-index="' + s.index + '"' + (state.step === s.index ? ' aria-current="true"' : '') + '><span class="dot">' + (s.index + 1) + '</span>' +
          '<span class="stop-body"><span class="step-name">' + esc(s.name) + '</span><span class="step-path">' + methodTag(s.method) + ' ' + esc(s.path) + '</span>' +
          (s.status ? '<span class="step-status">' + esc(s.status) + ' in ' + s.time + '</span>' : '') + stepBody(s) + '</span></button></li>';
      }).join('') + '</ol>';
      if (state.flowView !== 'run') return { left: left, right: flowLinks() + flowTool() };
      return {
        left: left,
        right: flowLinks() + self.head(esc(flow.name), esc(flow.description || ''), flowActions()) + section('Inputs', flowForm()) +
          '<div class="run-line">' + flowStatus() + jsonToggle() + '</div>' + stepDetail()
      };
    },

    drift: function () {
      var self = THEMES.tree;
      var entry = currentDrift();
      var left = ROUTES.length ? self.draw(function (r) {
        var d = driftFor(r);
        var text = d ? r.method + ', ' + d.total : r.method;
        return {
          html: esc(text), text: text, cls: d ? 'warn' : '',
          attrs: ' href="' + esc(routeHref(d ? 'drift' : 'routes', r)) + '" title="' + esc(routeKey(r)) + (d ? ', ' + mismatches(d.total) : ', no drift') + '"' + (d && d === entry ? ' aria-current="true"' : '')
        };
      }, function (routes) {
        var sum = routes.reduce(function (n, r) { var d = driftFor(r); return n + (d ? d.total : 0); }, 0);
        return sum ? { cls: 'warn', width: 2 + Math.round(6 * sum / Math.max(1, driftTotal())) } : { cls: '', faint: true };
      }) : '';
      if (driftNotice()) return { left: left, right: self.head(driftHeadline(), '', refreshButton()) + '<p class="lead">' + driftLead() + '</p>' };
      var route = ROUTES[findRoute(routeKey(entry))];
      return {
        left: left,
        right: self.head(esc((route && route.description) || entry.path), methodTag(entry.method) + ' ' + pathText(entry.path), '<div class="actions">' + refreshButton() + openRoute(entry) + '</div>') +
          '<p class="lead">' + entry.total + ' of ' + driftLead() + '</p>' + driftDetail(entry)
      };
    }
  };
`;
