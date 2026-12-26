'use strict';

/**
 * Client core: boot data, state, routing and the derived values themes read.
 * No markup lives here.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here.
 */
module.exports = String.raw`
  var ROUTES = BOOT.routes;
  var FLOWS = BOOT.flows;
  var META = BOOT.meta;
  var FLOW_RUN_ENDPOINT = BOOT.docsPath + '/__flows/run';
  var OPENAPI_ENDPOINT = BOOT.docsPath + '/openapi.json';
  var DRIFT_ENDPOINT = BOOT.docsPath + '/drift.json';
  var THEME_KEY = 'doctreen:theme:' + BOOT.docsPath;

  // name → { label, css, page(), after?(root) }. Filled by the theme files.
  var THEMES = {};

  var content = document.getElementById('app');

  var state = {
    pane: 'routes',
    route: 0,
    flow: 0,
    flowView: 'run',
    step: 0,
    responseTab: '',
    filter: '',
    theme: BOOT.theme,
    flowInputs: {},
    flowResults: {},
    flowRunning: false,
    showJson: false,
    drift: null,
    driftError: '',
    driftRoute: 0,
    request: {},
    reply: {}
  };

  // ── Small helpers ───────────────────────────────────────────────────────────

  function escapeHtmlClient(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  var esc = escapeHtmlClient;

  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }

  function pretty(value) {
    return JSON.stringify(value, null, 2);
  }

  function has(obj) {
    return !!obj && Object.keys(obj).length > 0;
  }

  function isBodyMethod(method) {
    return method === 'POST' || method === 'PUT' || method === 'PATCH';
  }

  // ── Theme choice ────────────────────────────────────────────────────────────
  // Reader's own pick, then the configured default. Storage can throw (private
  // mode, sandboxed frames), in which case the pick lasts for the page view.

  function storedTheme() {
    try { return window.localStorage.getItem(THEME_KEY); } catch (_e) { return null; }
  }

  function chooseTheme(name) {
    if (!THEMES[name]) return;
    state.theme = name;
    try {
      // Picking the default again clears the override, so a later config change
      // reaches this reader.
      if (name === BOOT.theme) window.localStorage.removeItem(THEME_KEY);
      else window.localStorage.setItem(THEME_KEY, name);
    } catch (_e) { /* not persisted */ }
  }

  // ── Routing ─────────────────────────────────────────────────────────────────
  // The hash names what is open, so a reload or a shared link lands on it.

  function routeKey(route) { return route.method + ' ' + route.path; }

  function routeHref(pane, route) {
    return '#/' + pane + '/' + route.method + encodeURI(route.path);
  }

  function findRoute(key) {
    for (var i = 0; i < ROUTES.length; i++) {
      if (routeKey(ROUTES[i]) === key) return i;
    }
    return -1;
  }

  function flowsEnabled() { return FLOWS.length > 0; }

  function keyFromHash(parts) {
    var tail = parts.slice(3).join('/');
    try { tail = decodeURI(tail); } catch (_e) { /* keep as typed */ }
    return parts[2] + ' /' + tail;
  }

  function readHash() {
    var parts = window.location.hash.split('/');
    var pane = parts[1];
    if (pane === 'flows' && flowsEnabled()) {
      state.pane = 'flows';
      state.flowView = parts[2] === 'create' || parts[2] === 'guide' ? parts[2] : 'run';
      if (state.flowView === 'run') {
        var index = Number(parts[2] || 0);
        var next = FLOWS[index] ? index : 0;
        if (next !== state.flow) state.step = 0;
        state.flow = next;
      }
      return;
    }
    if (pane === 'drift' && BOOT.drift.enabled) {
      state.pane = 'drift';
      if (parts[2] && state.drift) {
        var wanted = keyFromHash(parts);
        driftRoutes().forEach(function (r, i) { if (routeKey(r) === wanted) state.driftRoute = i; });
      }
      return;
    }
    state.pane = 'routes';
    if (pane === 'routes' && parts[2]) {
      var found = findRoute(keyFromHash(parts));
      if (found >= 0) {
        if (found !== state.route) state.responseTab = '';
        state.route = found;
      }
    }
  }

  // ── Routes ──────────────────────────────────────────────────────────────────

  function currentRoute() { return ROUTES[state.route] || null; }

  /** Routes grouped by first path segment: [{ name, description, routes }]. */
  function routeGroups() {
    var order = [];
    var byName = {};
    ROUTES.forEach(function (route) {
      var name = route.path.split('/')[1] || 'root';
      if (!Object.prototype.hasOwnProperty.call(byName, name)) {
        var meta = BOOT.groups[name];
        byName[name] = { name: name, description: (meta && meta.description) || '', routes: [] };
        order.push(byName[name]);
      }
      byName[name].routes.push(route);
    });
    return order;
  }

  function isObserved(route) {
    return !!(route.requestSchema || route.responseSchema || route.responses ||
      route.requestHeaders || route.errors.length);
  }

  /** Every documented response: [{ label, ok, description, schema }]. */
  function responsesOf(route) {
    var out = [];
    if (has(route.responses)) {
      Object.keys(route.responses).forEach(function (status) {
        out.push({ label: status, ok: Number(status) < 400, description: '', schema: route.responses[status] });
      });
    } else if (route.responseSchema) {
      out.push({ label: 'Success', ok: true, description: '', schema: route.responseSchema });
    }
    route.errors.forEach(function (err) {
      var label = String(err.status);
      if (out.some(function (r) { return r.label === label; })) return;
      out.push({ label: label, ok: err.status < 400, description: err.description || '', schema: err.schema });
    });
    return out;
  }

  // ── Schemas ─────────────────────────────────────────────────────────────────

  function typeName(node) {
    if (!node) return 'unknown';
    if (node.type === 'array') return typeName(node.items) + '[]';
    return node.ref || node.type;
  }

  /** Object whose fields a node contributes: itself, or an array's element. */
  function fieldHost(node) {
    while (node && node.type === 'array') node = node.items;
    return node && node.type === 'object' && has(node.properties) ? node : null;
  }

  function facetsOf(node) {
    var out = [];
    if (node.optional) out.push('optional');
    if (node.nullable) out.push('nullable');
    if (Array.isArray(node.enum) && node.enum.length) {
      out.push('one of ' + node.enum.map(function (v) { return JSON.stringify(v); }).join(', '));
    }
    if (node.const !== undefined) out.push('always ' + JSON.stringify(node.const));
    if (node.default !== undefined) out.push('default ' + JSON.stringify(node.default));
    return out;
  }

  /** Flattens a schema: [{ name, depth, type, optional, notes }]. */
  function schemaRows(node, depth) {
    var host = fieldHost(node);
    if (!host) return [];
    depth = depth || 0;
    return Object.keys(host.properties).reduce(function (rows, name) {
      var child = host.properties[name] || { type: 'unknown' };
      rows.push({
        name: name,
        depth: depth,
        type: typeName(child),
        optional: !!child.optional,
        notes: facetsOf(child).filter(function (f) { return f !== 'optional'; })
      });
      return rows.concat(schemaRows(child, depth + 1));
    }, []);
  }

  // ── Flows ───────────────────────────────────────────────────────────────────

  function currentFlow() { return FLOWS[state.flow] || null; }

  function flowInputs() {
    var saved = state.flowInputs[state.flow];
    if (!saved) {
      var flow = currentFlow();
      saved = state.flowInputs[state.flow] = { baseUrl: (flow && flow.baseUrl) || '', input: {} };
    }
    return saved;
  }

  /** Fills the {{input.x}} and {{vars.x}} a run has values for. */
  function resolveTemplate(text, result) {
    var input = flowInputs().input;
    var vars = (result && result.vars) || {};
    return String(text).replace(/\{\{\s*(input|vars)\.([\w-]+)\s*\}\}/g, function (all, scope, name) {
      var value = (scope === 'input' ? input : vars)[name];
      return value === undefined || value === '' ? scope + '.' + name : String(value);
    });
  }

  function checksOf(assertSpec, result) {
    var spec = assertSpec || {};
    var show = function (v) { return typeof v === 'string' ? resolveTemplate(v, result) : JSON.stringify(v); };
    var out = [];
    if (spec.status !== undefined) out.push('status is ' + spec.status);
    if (spec.maxDurationMs !== undefined) out.push('takes at most ' + spec.maxDurationMs + ' ms');
    Object.keys(spec.headers || {}).forEach(function (k) { out.push(k + ' is ' + show(spec.headers[k])); });
    Object.keys(spec.body || {}).forEach(function (k) { out.push(k + ' is ' + show(spec.body[k])); });
    (spec.exists || []).forEach(function (k) { out.push(k + ' exists'); });
    return out;
  }

  /** Flow steps merged with the last run: one object per step, ran or not. */
  function flowSteps() {
    var flow = currentFlow();
    var result = state.flowResults[state.flow];
    var ran = (result && result.steps) || [];
    return ((flow && flow.steps) || []).map(function (step, i) {
      var run = ran[i] || null;
      var spec = step.request || {};
      var request = (run && run.request) || null;
      var text = JSON.stringify(spec);
      var uses = [];
      text.replace(/\{\{\s*vars\.([\w-]+)\s*\}\}/g, function (_all, name) {
        if (uses.indexOf(name) === -1) uses.push(name);
        return '';
      });
      return {
        index: i,
        name: step.name || step.id || 'Step ' + (i + 1),
        method: String((request && request.method) || spec.method || 'GET').toUpperCase(),
        path: (request && (request.path || request.url)) || resolveTemplate(spec.path || '/', result),
        tone: !run ? 'idle' : run.ok ? 'ok' : 'bad',
        status: run ? (run.status == null ? 'No reply' : String(run.status)) : '',
        time: run ? (run.durationMs || 0) + ' ms' : '',
        checks: checksOf(step.assert, result),
        saves: Object.keys(step.extract || {}).map(function (name) {
          var got = run && run.extracted ? run.extracted[name] : undefined;
          return { name: name, value: got === undefined ? '' : String(got) };
        }),
        uses: uses,
        error: (run && run.error) || '',
        request: request || { method: String(spec.method || 'GET').toUpperCase(), path: spec.path, headers: spec.headers, query: spec.query, body: spec.body },
        response: (run && run.response) || null
      };
    });
  }

  function flowSummary() {
    if (state.flowRunning) return { tone: 'idle', text: 'Running…' };
    var result = state.flowResults[state.flow];
    if (!result) return { tone: 'idle', text: 'Not run yet' };
    var time = (result.durationMs || 0) + ' ms';
    if (result.ok) return { tone: 'ok', text: 'Passed in ' + time };
    var steps = result.steps || [];
    for (var i = 0; i < steps.length; i++) {
      if (!steps[i].ok) return { tone: 'bad', text: 'Failed at step ' + (i + 1) + ' after ' + time };
    }
    return { tone: 'bad', text: result.error || 'Failed' };
  }

  function runFlow() {
    var index = state.flow;
    var flow = FLOWS[index];
    if (!flow || state.flowRunning) return;
    var form = flowInputs();
    var input = {};
    Object.keys(form.input).forEach(function (k) { if (form.input[k] !== '') input[k] = form.input[k]; });

    state.flowRunning = true;
    render();
    fetch(FLOW_RUN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flow: flow, input: input, baseUrl: form.baseUrl || window.location.origin, bail: true })
    }).then(function (res) {
      return res.json();
    }).catch(function (error) {
      return { ok: false, error: String((error && error.message) || error) };
    }).then(function (result) {
      result.steps = result.steps || [];
      state.flowResults[index] = result;
      state.flowRunning = false;
      var failed = result.steps.findIndex(function (s) { return !s.ok; });
      state.step = failed >= 0 ? failed : 0;
      render();
    });
  }

  // ── Drift ───────────────────────────────────────────────────────────────────

  var DRIFT_KINDS = {
    'missing-required': 'Missing',
    'type-mismatch': 'Wrong type',
    'unexpected-field': 'Undeclared'
  };

  function driftRoutes() { return (state.drift && state.drift.routes) || []; }
  function driftTotal() { return (state.drift && state.drift.totalIssues) || 0; }
  function currentDrift() { return driftRoutes()[state.driftRoute] || driftRoutes()[0] || null; }

  function driftFor(route) {
    var key = routeKey(route);
    return driftRoutes().filter(function (r) { return routeKey(r) === key; })[0] || null;
  }

  /**
   * One row per drifted field. What was wrong comes from "fieldDetails"; a
   * store without it only has its last few samples, so for a field that left
   * them the kind stays blank rather than being guessed.
   */
  function driftFields(entry) {
    var details = entry.fieldDetails || {};
    var seen = function (counts) { return Object.keys(counts || {}).filter(function (k) { return counts[k] > 0; }); };
    var kinds = seen(entry.kinds);
    var parts = seen(entry.parts);
    var samples = (entry.samples || []).slice().reverse();
    return Object.keys(entry.fields || {}).map(function (field) {
      var issue = Object.prototype.hasOwnProperty.call(details, field) ? details[field] : null;
      var part = issue ? issue.part : '';
      if (!issue) samples.some(function (s) {
        issue = (s.issues || []).filter(function (i) { return i.field === field; })[0] || null;
        part = issue ? s.part : '';
        return !!issue;
      });
      return {
        field: field,
        count: entry.fields[field],
        kind: issue ? issue.kind : kinds.length === 1 ? kinds[0] : '',
        expected: (issue && issue.expected) || '',
        got: (issue && issue.got) || '',
        part: part || (parts.length === 1 ? parts[0] : '')
      };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function driftKindLabel(row) { return DRIFT_KINDS[row.kind] || row.kind || 'Mismatch'; }

  function driftSentence(row) {
    if (row.kind === 'missing-required') return 'Expected ' + (row.expected || 'a value') + ', got nothing';
    if (row.kind === 'unexpected-field') return 'Not in the schema' + (row.got ? ', got ' + row.got : '');
    if (row.expected || row.got) return 'Expected ' + (row.expected || 'another type') + ', got ' + (row.got || 'something else');
    return 'Details have left the sample window';
  }

  function issueText(issue) {
    if (issue.kind === 'missing-required') return 'missing "' + issue.field + '"';
    if (issue.kind === 'unexpected-field') return 'unexpected "' + issue.field + '" (' + (issue.got || '?') + ')';
    if (issue.kind === 'type-mismatch') return '"' + issue.field + '" expected ' + issue.expected + ', got ' + issue.got;
    return issue.kind + ' ' + issue.field;
  }

  function driftSamples(entry) {
    return (entry.samples || []).slice().reverse().map(function (s) {
      return {
        when: formatTime(s.sampledAt),
        part: s.part,
        text: (s.issues || []).map(issueText).join(', ')
      };
    });
  }

  function formatTime(ms) {
    return new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  /** Last seven UTC days, oldest first. Null when the store keeps no buckets. */
  function driftDays(entry) {
    if (!entry.dailyBuckets) return null;
    var end = state.drift.generatedAt || Date.now();
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var day = new Date(end - i * 86400000);
      out.push({ label: day.getUTCDate(), value: entry.dailyBuckets[day.toISOString().slice(0, 10)] || 0 });
    }
    return out;
  }

  /** Declared schema for the half of the contract a drift row belongs to. */
  function schemaForPart(entry, part) {
    var route = ROUTES[findRoute(routeKey(entry))];
    if (!route) return null;
    if (part === 'response') {
      var ok = responsesOf(route).filter(function (r) { return r.ok; })[0];
      return ok ? ok.schema : null;
    }
    return route.requestSchema ? route.requestSchema[part] : null;
  }

  /** Drift rows grouped by contract half: [{ part, rows, schema }]. */
  function driftParts(entry) {
    var order = [];
    var byPart = {};
    driftFields(entry).forEach(function (row) {
      if (!byPart[row.part]) {
        byPart[row.part] = { part: row.part, rows: [], schema: schemaForPart(entry, row.part) };
        order.push(byPart[row.part]);
      }
      byPart[row.part].rows.push(row);
    });
    return order;
  }

  function samplingNote() {
    var rate = BOOT.drift.sampleRate;
    if (typeof rate !== 'number' || rate >= 1) return '';
    return 'Only ' + Number((rate * 100).toPrecision(3)) + '% of requests are sampled, so real numbers are higher.';
  }

  function loadDrift() {
    if (!BOOT.drift.enabled) return;
    fetch(DRIFT_ENDPOINT, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (report) {
      state.drift = report;
      state.driftError = '';
      if (state.driftRoute >= driftRoutes().length) state.driftRoute = 0;
      readHash();
    }).catch(function (err) {
      state.driftError = String((err && err.message) || err);
    }).then(function () {
      // Off the drift pane only the counters change, so typing is undisturbed.
      if (state.pane === 'drift') render();
      else paintDriftCounts();
    });
  }
`;
