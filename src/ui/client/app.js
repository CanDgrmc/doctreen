'use strict';

/**
 * Client app: rendering, event delegation and boot. Runs last, once every
 * theme has registered itself.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here.
 */
module.exports = String.raw`
  // ── Rendering ───────────────────────────────────────────────────────────────

  var styledTheme = '';

  function applyThemeStyles() {
    if (styledTheme === state.theme) return;
    styledTheme = state.theme;
    document.documentElement.setAttribute('data-theme', state.theme);
    document.getElementById('theme-css').textContent = THEMES[state.theme].css;
  }

  /** A selector that finds the focused control again after a render. */
  function focusSelector() {
    var el = document.activeElement;
    if (!el || !content.contains(el)) return '';
    if (el.id) return '#' + CSS.escape(el.id);
    if (el.getAttribute('href')) return 'a[href="' + CSS.escape(el.getAttribute('href')) + '"]';
    if (el.getAttribute('data-act')) {
      var index = el.getAttribute('data-index');
      return '[data-act="' + el.getAttribute('data-act') + '"]' + (index ? '[data-index="' + index + '"]' : '');
    }
    return '';
  }

  function render() {
    applyThemeStyles();
    var focus = focusSelector();
    var scroll = {};
    content.querySelectorAll('[data-scroll]').forEach(function (el) {
      scroll[el.getAttribute('data-scroll')] = [el.scrollTop, el.scrollLeft];
    });

    content.innerHTML = THEMES[state.theme].page();

    content.querySelectorAll('[data-template]').forEach(function (slot) {
      slot.appendChild(document.getElementById(slot.getAttribute('data-template')).content.cloneNode(true));
    });
    content.querySelectorAll('[data-scroll]').forEach(function (el) {
      var at = scroll[el.getAttribute('data-scroll')];
      if (at) { el.scrollTop = at[0]; el.scrollLeft = at[1]; }
    });
    mountCreator();
    paintDriftCounts();
    applyFilter();
    if (THEMES[state.theme].after) THEMES[state.theme].after(content);
    if (focus) {
      var target = content.querySelector(focus);
      if (target) target.focus({ preventScroll: true });
    }
  }

  /** True when the detail pane sits below the list instead of beside it. */
  function isStacked() {
    var detail = content.querySelector('[data-scroll="detail"]');
    var list = content.querySelector('[data-scroll]:not([data-scroll="detail"])');
    return !!detail && !!list && list.getBoundingClientRect().bottom <= detail.getBoundingClientRect().top;
  }

  /** Brings the open route or drift entry into its list's visible area. */
  function revealCurrent() {
    var targets = '.open[data-detail]' + (isStacked() ? '' : ', [data-scroll] a[aria-current="true"]');
    content.querySelectorAll(targets).forEach(function (el) {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  function paintDriftCounts() {
    var total = driftTotal();
    content.querySelectorAll('[data-drift-total]').forEach(function (el) {
      el.textContent = total || '';
      el.hidden = !total;
    });
    content.querySelectorAll('[data-drift-key]').forEach(function (el) {
      var key = el.getAttribute('data-drift-key');
      var hit = driftRoutes().filter(function (r) { return routeKey(r) === key; })[0];
      el.hidden = !hit;
      el.textContent = hit ? hit.total + ' drift' : '';
    });
  }

  function applyFilter() {
    var q = state.filter.toLowerCase().trim();
    var anyMatch = false;
    content.querySelectorAll('[data-search]').forEach(function (el) {
      var match = !q || el.getAttribute('data-search').indexOf(q) !== -1;
      if (match) anyMatch = true;
      el.classList.toggle('is-filtered', !match);
    });
    content.querySelectorAll('[data-filter-group]').forEach(function (group) {
      group.classList.toggle('is-filtered', !group.querySelector('[data-search]:not(.is-filtered)'));
    });
    content.querySelectorAll('.no-match').forEach(function (el) { el.hidden = anyMatch || !q; });
  }

  // ── Actions ─────────────────────────────────────────────────────────────────

  function download(name, value) {
    var url = URL.createObjectURL(new Blob([pretty(value)], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function fileSafe(name) { return String(name).replace(/[^a-zA-Z0-9_-]/g, '_'); }

  /** Swaps a button's label for a moment. */
  function flash(btn, text) {
    if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);
    btn.textContent = text;
    setTimeout(function () { btn.textContent = btn.getAttribute('data-label'); }, 1500);
  }

  function copyFrom(btn, text) {
    copyTextValue(text).then(function () { flash(btn, 'Copied'); });
  }

  function curlFor(route) {
    var req = route.requestSchema || {};
    return buildCurlCommand(route.method, route.path, route.requestHeaders, req.body, req.query);
  }

  var ACTIONS = {
    'curl': function (btn) { copyFrom(btn, curlFor(currentRoute())); },
    'llm': function (btn) {
      var route = currentRoute();
      var req = route.requestSchema || {};
      var ok = responsesOf(route).filter(function (r) { return r.ok; })[0];
      copyFrom(btn, buildLLMPrompt(route.method, route.path, route.params, route.description, route.requestHeaders, req.body, req.query, ok && ok.schema));
    },
    'postman': function () { download(fileSafe(META.title || 'api') + '_postman_collection.json', buildPostmanCollection()); },
    'openapi': function (btn) {
      fetch(OPENAPI_ENDPOINT, { headers: { Accept: 'application/json' } }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (doc) {
        download(fileSafe(META.title || 'api') + '_openapi.json', doc);
      }).catch(function (err) {
        flash(btn, 'Export failed: ' + err.message);
      });
    },
    'response-tab': function (btn) { state.responseTab = btn.getAttribute('data-value'); render(); },
    'run-flow': runFlow,
    'export-flow': function () { var flow = currentFlow(); download(fileSafe(flow.name || 'flow') + '.json', flow); },
    'step': function (btn) { state.step = Number(btn.getAttribute('data-index')); state.showJson = false; render(); },
    'toggle-json': function () { state.showJson = !state.showJson; render(); },
    'refresh-drift': function (btn) { btn.disabled = true; btn.textContent = 'Refreshing…'; loadDrift(); },
    'send': function () { sendRequest(currentRoute()); },
    'scroll': function (btn) {
      var target = document.getElementById(btn.getAttribute('data-target'));
      if (target) target.scrollIntoView({ block: 'start' });
    }
  };

  content.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (btn && ACTIONS[btn.getAttribute('data-act')]) ACTIONS[btn.getAttribute('data-act')](btn);
  });

  content.addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'filter') { state.filter = el.value; applyFilter(); }
    else if (el.hasAttribute('data-flow-base')) flowInputs().baseUrl = el.value;
    else if (el.hasAttribute('data-flow-input')) flowInputs().input[el.getAttribute('data-flow-input')] = el.value;
    else if (el.hasAttribute('data-request')) requestValues(currentRoute())[el.getAttribute('data-request')] = el.value;
  });

  content.addEventListener('change', function (e) {
    if (e.target.id !== 'theme-select') return;
    chooseTheme(e.target.value);
    render();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var box = document.getElementById('filter');
    if (box) { e.preventDefault(); box.focus(); }
  });

  window.addEventListener('hashchange', function () {
    var before = state.pane;
    readHash();
    render();
    revealCurrent();
    content.querySelectorAll('[data-scroll="detail"]').forEach(function (el) { el.scrollTop = 0; });
    if (before !== state.pane) window.scrollTo(0, 0);
    else if (isStacked()) content.querySelector('[data-detail]').scrollIntoView({ block: 'start' });
    if (state.pane === 'drift') loadDrift();
  });

  window.addEventListener('resize', function () {
    if (THEMES[state.theme].after) THEMES[state.theme].after(content);
  });

  // ── Boot ────────────────────────────────────────────────────────────────────

  var saved = storedTheme();
  if (saved && THEMES[saved]) state.theme = saved;
  readHash();
  render();
  if (window.location.hash) revealCurrent();
  loadDrift();
`;
