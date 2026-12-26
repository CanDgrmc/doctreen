'use strict';

/**
 * Schema Drift Store (v1.10+).
 *
 * Production-grade aggregation of schema drift events emitted by the
 * per-adapter drift hooks. Stores:
 *   - lifetime totals per (method, path) keyed by issue kind
 *   - rolling 24h hourly buckets (UTC) for time-series rendering
 *   - last N samples per route for inspection
 *
 * All state is in-memory by default — pluggable via `config.drift.store`
 * if a user wants Redis / Postgres / etc. The interface intentionally stays
 * small so externals are easy to implement:
 *
 *   {
 *     record(event): void | Promise<void>
 *     report(): DriftReport | Promise<DriftReport>
 *     reset(): void | Promise<void>
 *     announceRoutes?(routes, meta): void | Promise<void>   // optional, v1.17
 *   }
 *
 * `announceRoutes` is the startup route inventory: adapters call it once, with
 * `[{ method, path }]` for every visible route and `{ title?, version? }` from
 * the adapter config. It exists so a consumer can see routes that no traffic
 * has hit yet. Optional by design — a store that omits it is never called, and
 * the announcement carries no schemas, only the route list.
 *
 * The default in-memory store also handles:
 *   - sampling (per `config.drift.sampleRate`) — done *outside* this module,
 *     in the per-adapter hook; the store assumes events arriving are already
 *     sampled
 *   - per-process dedup so the same route+signature doesn't burn through
 *     the sample budget instantly (configurable, default 200 ms window)
 *   - synchronous `onDrift(event)` callback
 *   - fire-and-forget webhook POST when `webhook` URL set
 *
 * A drift event payload is:
 *   {
 *     route:      { method, path },
 *     part:       'body' | 'query' | 'response',
 *     issues:     Array<{ kind, field, expected?, got? }>,
 *     sampledAt:  number,  // ms epoch
 *     count:      number   // occurrences this event stands for, >= 1 (v1.17)
 *   }
 *
 * `count` is the pre-aggregation escape hatch (v1.17): a caller that has
 * already seen the same signature N times — an external agent collapsing a
 * flush window, say — reports it once with `count: N` instead of N times.
 * Omitting it means `1`, which is exactly the behaviour of every release
 * before it existed.
 */

// ─── Public event factory ────────────────────────────────────────────────────

/**
 * Coerce a caller-supplied occurrence count to a positive integer.
 *
 * One rule, applied in two places (`makeEvent` for events we build, `record`
 * for events handed to us by someone else), so an event that never passed
 * through `makeEvent` still counts as at least one occurrence rather than
 * silently zeroing out the aggregation.
 *
 * @param {*} count
 * @returns {number} `count` when it is an integer >= 1, otherwise 1
 */
function normalizeCount(count) {
  return Number.isInteger(count) && count >= 1 ? count : 1;
}

/*
 * Limits (v1.21). Field names come from request payloads, so their number and
 * length are chosen by whoever sends the request. Every place that remembers
 * one is bounded here; real drift sits far below all of these.
 */

/** Longest field name kept. */
const MAX_FIELD_NAME = 128;
/** Undeclared fields reported per event. */
const MAX_UNEXPECTED_PER_EVENT = 20;
/** Issues of any other kind per event. Those mostly follow the schema's size. */
const MAX_OTHER_PER_EVENT = 200;
/** Distinct field names counted per route, for each issue kind. */
const MAX_FIELDS_PER_KIND = 200;
/** Signatures held for the dedup window. */
const MAX_RECENT_SIGNATURES = 1000;
/** Distinct drift lines written to the console per process. */
const MAX_LOGGED_SIGNATURES = 1000;

/**
 * Bound what one event can carry: at most 20 undeclared fields and 200 issues
 * of each other kind, with long names cut. Applied in `makeEvent`, so webhooks
 * and external stores are covered too, and again in `record` for events built
 * by someone else. Returns the same array when there is nothing to cut.
 *
 * @param {Array<{ kind: string, field: string }>} issues
 * @returns {Array<{ kind: string, field: string, expected?: string, got?: string }>}
 */
function limitIssues(issues) {
  const seen = new Map();
  let changed = false;
  const out = [];
  for (const issue of issues) {
    const n = (seen.get(issue.kind) || 0) + 1;
    seen.set(issue.kind, n);
    if (n > (issue.kind === 'unexpected-field' ? MAX_UNEXPECTED_PER_EVENT : MAX_OTHER_PER_EVENT)) {
      changed = true;
      continue;
    }
    if (typeof issue.field === 'string' && issue.field.length > MAX_FIELD_NAME) {
      changed = true;
      out.push(Object.assign({}, issue, { field: issue.field.slice(0, MAX_FIELD_NAME - 1) + '…' }));
      continue;
    }
    out.push(issue);
  }
  return changed ? out : issues;
}

/**
 * Build a normalised drift event from raw inputs.
 *
 * @param {string} method
 * @param {string} path
 * @param {string} part           - 'body', 'query' or 'response'
 * @param {Array<object>} issues
 * @param {number} [count]        - occurrences this event stands for; anything
 *                                  that is not an integer >= 1 becomes 1
 * @returns {{ route: { method: string, path: string }, part: string, issues: Array<object>, sampledAt: number, count: number }}
 */
function makeEvent(method, path, part, issues, count) {
  return {
    route: { method: String(method || '').toUpperCase(), path: String(path || '') },
    part: part,
    issues: limitIssues(issues || []),
    sampledAt: Date.now(),
    count: normalizeCount(count),
  };
}

// ─── In-memory store ─────────────────────────────────────────────────────────

/**
 * @typedef {Object} DriftConfig
 * @property {boolean} [enabled]
 * @property {number}  [sampleRate]   - 0–1, fraction of mismatching requests to record. Default 0.01.
 * @property {number}  [maxSamples]   - Per-route sample buffer cap. Default 5.
 * @property {string}  [webhook]      - HTTP(S) URL to POST events to. Fire-and-forget.
 * @property {Function} [onDrift]     - Sync callback: (event) => void
 * @property {Object}  [store]        - External store override
 * @property {string}  [logLevel]     - 'warn' | 'silent'. Default 'warn'.
 */

/**
 * Create an in-memory drift store.
 *
 * @param {DriftConfig} [config]
 * @returns {{ record: Function, report: Function, reset: Function, hasData: Function }}
 */
function createMemoryStore(config) {
  const cfg = Object.assign(
    {
      maxSamples: 5,
      logLevel: 'warn',
      webhook: null,
      onDrift: null,
    },
    config || {}
  );

  /** key = `${METHOD} ${path}` */
  const routes = new Map();

  // Dedup window to avoid burning the sample budget on a single misbehaving
  // client retrying the same broken request 1000x/sec.
  const DEDUP_WINDOW_MS = 200;
  const recentSigs = new Map(); // sig -> timestamp

  function keyFor(route) {
    return route.method + ' ' + route.path;
  }

  function hourBucketKey(sampledAt) {
    // Hour bucket in UTC. e.g. '2026-05-27T14'
    const d = new Date(sampledAt);
    const pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours());
  }

  function dayBucketKey(sampledAt) {
    // Day bucket in UTC. e.g. '2026-05-27'
    const d = new Date(sampledAt);
    const pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  function pruneOldBuckets(entry) {
    // Keep the most recent 24 hourly buckets and 7 daily buckets.
    const hourKeys = Object.keys(entry.buckets);
    if (hourKeys.length > 24) {
      hourKeys.sort();
      while (hourKeys.length > 24) {
        const k = hourKeys.shift();
        delete entry.buckets[k];
      }
    }
    const dayKeys = Object.keys(entry.dailyBuckets);
    if (dayKeys.length > 7) {
      dayKeys.sort();
      while (dayKeys.length > 7) {
        const k = dayKeys.shift();
        delete entry.dailyBuckets[k];
      }
    }
  }

  /** What was last wrong with a field; outlives the sample window. */
  function detailOf(issue, part) {
    const detail = { kind: issue.kind, part: part };
    if (issue.expected !== undefined) detail.expected = issue.expected;
    if (issue.got !== undefined) detail.got = issue.got;
    return detail;
  }

  /**
   * Count a field, or fold it into `otherFields` once its kind has used up its
   * share of names. The share is per kind so that a flood of undeclared names
   * cannot hide a declared field that goes missing later.
   */
  function countField(entry, issue, part, count) {
    if (issue.field in entry.fields) {
      entry.fields[issue.field] += count;
      entry.fieldDetails[issue.field] = detailOf(issue, part);
      return;
    }
    const known = entry.fieldNames.get(issue.kind) || 0;
    if (known >= MAX_FIELDS_PER_KIND) {
      entry.otherFields += count;
      return;
    }
    entry.fieldNames.set(issue.kind, known + 1);
    entry.fields[issue.field] = count;
    entry.fieldDetails[issue.field] = detailOf(issue, part);
  }

  function shouldDedup(event, issues) {
    // `count` is deliberately absent from the signature: it says how many times
    // an occurrence happened, not what happened. Two events one window apart
    // are the same signature whether they carry 1 or 500.
    const sig = keyFor(event.route) + '|' + event.part + '|' +
      issues.map(function (i) { return i.kind + ':' + i.field; }).join(',');
    const now = event.sampledAt;
    const last = recentSigs.get(sig);
    if (last && (now - last) < DEDUP_WINDOW_MS) return true;
    recentSigs.set(sig, now);
    // Best-effort prune: keep recentSigs small.
    if (recentSigs.size > 500) {
      const cutoff = now - DEDUP_WINDOW_MS * 10;
      for (const [k, ts] of recentSigs) {
        if (ts < cutoff) recentSigs.delete(k);
      }
      // Under a flood nothing is old enough to prune; drop the oldest instead.
      if (recentSigs.size > MAX_RECENT_SIGNATURES) {
        recentSigs.delete(recentSigs.keys().next().value);
      }
    }
    return false;
  }

  function record(event) {
    if (!event || !event.route || !Array.isArray(event.issues) || event.issues.length === 0) return;

    const issues = limitIssues(event.issues);
    if (shouldDedup(event, issues)) return;

    const key = keyFor(event.route);
    let entry = routes.get(key);
    if (!entry) {
      entry = {
        method: event.route.method,
        path: event.route.path,
        total: 0,
        kinds: { 'missing-required': 0, 'unexpected-field': 0, 'type-mismatch': 0 },
        // Seeded with every part the library emits so `/docs/drift.json` reports
        // the same key set for every route. `record` still uses `|| 0`, so an
        // unknown part from an external caller widens the map instead of failing.
        parts: { body: 0, query: 0, response: 0 },
        // No prototype: keys are payload field names, and `__proto__` is one a
        // client can send.
        fields: Object.create(null), // field -> count, bounded by countField
        fieldDetails: Object.create(null), // field -> its latest issue, same keys as `fields`
        fieldNames: new Map(), // issue kind -> distinct names held in `fields`
        otherFields: 0, // occurrences on names past the limit
        firstSeen: event.sampledAt,
        lastSeen: event.sampledAt,
        samples: [],
        buckets: {},      // hour key (UTC) -> count, rolling 24h
        dailyBuckets: {}, // day key (UTC)  -> count, rolling 7d
      };
      routes.set(key, entry);
    }

    // An event stands for `count` identical occurrences; every counter it feeds
    // is scaled by it. `count: 1` (the default) reproduces the pre-v1.17 maths
    // exactly.
    const count = normalizeCount(event.count);
    const weight = issues.length * count;

    entry.total += weight;
    entry.lastSeen = event.sampledAt;
    entry.parts[event.part] = (entry.parts[event.part] || 0) + weight;

    for (const issue of issues) {
      entry.kinds[issue.kind] = (entry.kinds[issue.kind] || 0) + count;
      countField(entry, issue, event.part, count);
    }

    // Hourly + daily buckets
    const hk = hourBucketKey(event.sampledAt);
    entry.buckets[hk] = (entry.buckets[hk] || 0) + weight;
    const dk = dayBucketKey(event.sampledAt);
    entry.dailyBuckets[dk] = (entry.dailyBuckets[dk] || 0) + weight;
    pruneOldBuckets(entry);

    // Sample buffer (ring)
    entry.samples.push({
      sampledAt: event.sampledAt,
      part: event.part,
      issues: issues.slice(0, 10),
    });
    if (entry.samples.length > cfg.maxSamples) entry.samples.shift();

    // Side effects: log, onDrift, webhook.
    if (cfg.logLevel === 'warn') logWarn(event, issues);
    if (typeof cfg.onDrift === 'function') {
      try { cfg.onDrift(event); } catch (_) { /* user code throws — swallow */ }
    }
    if (cfg.webhook) postWebhook(cfg.webhook, event);
  }

  function report() {
    /** @type {Array<object>} */
    const list = [];
    // `fromEntries` for the two maps keyed by field name: it keeps a field called
    // `__proto__`, which `Object.assign` would drop.
    for (const entry of routes.values()) {
      list.push({
        method: entry.method,
        path: entry.path,
        total: entry.total,
        kinds: Object.assign({}, entry.kinds),
        parts: Object.assign({}, entry.parts),
        fields: Object.fromEntries(Object.entries(entry.fields)),
        fieldDetails: Object.fromEntries(Object.entries(entry.fieldDetails)),
        otherFields: entry.otherFields,
        firstSeen: entry.firstSeen,
        lastSeen: entry.lastSeen,
        samples: entry.samples.slice(),
        buckets: Object.assign({}, entry.buckets),
        dailyBuckets: Object.assign({}, entry.dailyBuckets),
      });
    }
    list.sort(function (a, b) { return b.total - a.total; });
    let grandTotal = 0;
    for (const r of list) grandTotal += r.total;
    return {
      generatedAt: Date.now(),
      totalIssues: grandTotal,
      routes: list,
    };
  }

  function reset() {
    routes.clear();
    recentSigs.clear();
  }

  function hasData() {
    return routes.size > 0;
  }

  /**
   * Accept a startup route inventory and do nothing with it.
   *
   * The in-memory store reports on drift that actually happened, and every
   * route it would list is already implied by the events it holds — a local
   * inventory would have no reader. The method is implemented anyway so the
   * default store demonstrates the full store interface: an author copying it
   * as a template sees the optional hook and its signature.
   *
   * @param {Array<{ method: string, path: string }>} _routes
   * @param {{ title?: string, version?: string }} _meta
   * @returns {void}
   */
  function announceRoutes(_routes, _meta) { /* no-op — see docblock */ }

  return {
    record: record,
    report: report,
    reset: reset,
    hasData: hasData,
    announceRoutes: announceRoutes,
  };
}

// ─── Side-effect helpers ─────────────────────────────────────────────────────

const WARN_DEDUP = new Set();
function logWarn(event, issues) {
  const sig = event.route.method + ' ' + event.route.path + ' ' + event.part + ' ' +
    issues.map(function (i) { return i.kind + ':' + i.field; }).join(',');
  if (WARN_DEDUP.size >= MAX_LOGGED_SIGNATURES || WARN_DEDUP.has(sig)) return;
  WARN_DEDUP.add(sig);

  const parts = issues.map(function (i) {
    if (i.kind === 'missing-required') return 'missing required `' + i.field + '`';
    if (i.kind === 'unexpected-field') return 'unexpected `' + i.field + '` (got ' + i.got + ')';
    if (i.kind === 'type-mismatch') return '`' + i.field + '` expected ' + i.expected + ', got ' + i.got;
    return i.kind + ' ' + i.field;
  });
  // eslint-disable-next-line no-console
  console.warn('[doctreen] schema drift on ' + event.route.method + ' ' + event.route.path +
    ' ' + event.part + ': ' + parts.join('; '));

  if (WARN_DEDUP.size === MAX_LOGGED_SIGNATURES) {
    // eslint-disable-next-line no-console
    console.warn('[doctreen] ' + MAX_LOGGED_SIGNATURES + ' different drift warnings logged; ' +
      'further ones are only counted in the drift report.');
  }
}

function _resetWarnDedup() { WARN_DEDUP.clear(); }

function postWebhook(url, event) {
  // Fire-and-forget. Works on Node 18+ (global fetch). Falls back to silent
  // skip on older runtimes — webhook is an opt-in feature.
  if (typeof fetch !== 'function') return;
  try {
    const p = fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': 'doctreen-drift/1.0' },
      body: JSON.stringify(event),
    });
    if (p && typeof p.catch === 'function') p.catch(function () { /* swallow */ });
  } catch (_) { /* swallow */ }
}

// ─── Sampler ────────────────────────────────────────────────────────────────

/**
 * Returns true with probability `rate`. Centralised so per-adapter hooks share
 * sampling semantics. `rate >= 1` always samples; `rate <= 0` never samples.
 *
 * @param {number} rate
 */
function shouldSample(rate) {
  if (rate >= 1) return true;
  if (rate <= 0) return false;
  return Math.random() < rate;
}

module.exports = {
  createMemoryStore: createMemoryStore,
  makeEvent: makeEvent,
  shouldSample: shouldSample,
  _resetWarnDedup: _resetWarnDedup,
};
