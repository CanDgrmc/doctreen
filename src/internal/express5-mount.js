'use strict';

/**
 * Mount-path recovery for Express 5 router layers (v1.21).
 *
 * Express 4 leaves a parseable `layer.regexp` on every mounted router. Express
 * 5 moved to the `router` package, where that property is gone:
 *
 *   - router >= 2.3.0 keeps the original path as `layer.rawPath`.
 *   - router 2.0 – 2.2 keeps nothing but `layer.matchers`, closures over a
 *     path-to-regexp pattern. The pattern is only observable while a matcher
 *     runs, so it is read by watching one synchronous `RegExp#exec` call.
 *
 * Returns null when the path cannot be recovered; the caller decides what to
 * show instead.
 */

/** One `:name` group as path-to-regexp 8.x compiles it. */
const PARAM_GROUP = /\(\[\^\\\/\]\+\??\)/g;

/** One `*name` group; its spelling changed between 8.x releases. */
const WILDCARD_GROUP = /\((?:\.|\[\\s\\S\]|\[\^\])\+\??\)/g;

/**
 * The regexp a matcher tests its input with, or null.
 *
 * The prototype is patched for the length of one synchronous call and always
 * restored, so nothing outside this function can run against the patch.
 *
 * @param {(path: string) => any} matcher
 * @returns {RegExp|null}
 */
function regexpOf(matcher) {
  const PROBE = '/__doctreen_probe__';
  const exec = RegExp.prototype.exec;
  /** @type {RegExp|null} */
  let found = null;
  RegExp.prototype.exec = function (input) {
    if (found === null && input === PROBE) found = this;
    return exec.call(this, input);
  };
  try {
    matcher(PROBE);
  } catch (_e) {
    // A matcher that throws on the probe still revealed its regexp, or did not.
  } finally {
    RegExp.prototype.exec = exec;
  }
  return found;
}

/**
 * Rebuild `/orgs/:orgId` from a compiled matcher. The regexp holds the static
 * text but not the parameter names, so names are read back by matching a
 * sample path made from the pattern itself.
 *
 * @param {(path: string) => any} matcher
 * @returns {string|null}
 */
function pathFromMatcher(matcher) {
  const regexp = regexpOf(matcher);
  if (!regexp) return null;

  let source = regexp.source
    .replace(/^\^/, '')
    .replace(/\(\?=\\\/\|\$\)$/, '')
    .replace(/\(\?:\\\/\$\)\?$/, '');
  // Up to 8.3 the whole pattern sits in one group, with an optional segment
  // spelled as alternatives, longest first. 8.4 inlines it as `(?:…|)`.
  const wrapped = /^\(\?:([\s\S]*)\)$/.exec(source);
  if (wrapped) source = wrapped[1].split('|')[0];
  source = source.replace(/\(\?:([^|]*)\|\)/g, '$1');

  let count = 0;
  const sample = source
    .replace(PARAM_GROUP, function () { return 'doctreen' + count++; })
    .replace(WILDCARD_GROUP, function () { return 'doctreen' + count++; })
    .replace(/\\(.)/g, '$1');
  if (/[()[\]|]/.test(sample)) return null;
  if (count === 0) return sample;

  const match = matcher(sample);
  if (!match || !match.params) return null;
  let path = sample;
  for (const name of Object.keys(match.params)) {
    const value = match.params[name];
    const isWildcard = Array.isArray(value);
    path = path.replace(isWildcard ? value.join('/') : String(value), (isWildcard ? '*' : ':') + name);
  }
  return path;
}

/**
 * Spell Express 5's optional segment the way Express 4 did, which is what the
 * registry, exporters and UI already understand: `/users{/:id}` → `/users/:id?`.
 *
 * @param {string} path
 * @returns {string}
 */
function normalizeOptionalSegments(path) {
  return path.replace(/\{\/:([A-Za-z0-9_$]+)\}/g, '/:$1?');
}

/**
 * @param {{ slash?: boolean, rawPath?: any, matchers?: Array<(path: string) => any> }} layer
 * @returns {string|null}
 */
function mountPathOf(layer) {
  if (layer.slash) return '/';
  // `app.use(['/a', '/b'], router)`: documented under its first path.
  const raw = Array.isArray(layer.rawPath) ? layer.rawPath[0] : layer.rawPath;
  if (typeof raw === 'string') return raw;
  if (raw instanceof RegExp) return null;
  if (Array.isArray(layer.matchers) && typeof layer.matchers[0] === 'function') {
    return pathFromMatcher(layer.matchers[0]);
  }
  return null;
}

module.exports = { mountPathOf, normalizeOptionalSegments };
