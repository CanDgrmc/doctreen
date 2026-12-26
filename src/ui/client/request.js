'use strict';

/**
 * Request sender behind the Console theme. Calls the documented API straight
 * from the reader's browser on the page's own origin; the docs server is not
 * involved.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here.
 */
module.exports = String.raw`
  function isScalar(node) {
    return !!node && (node.type === 'string' || node.type === 'number' || node.type === 'boolean');
  }

  /** Flat bodies get one input per field, anything nested gets a JSON editor. */
  function hasFlatBody(route) {
    var body = route.requestSchema && route.requestSchema.body;
    return !!body && body.type === 'object' && has(body.properties) &&
      Object.keys(body.properties).every(function (k) { return isScalar(body.properties[k]); });
  }

  /** Form fields by place: { path, query, body, headers }, each [{ key, name, node }]. */
  function requestFields(route) {
    var req = route.requestSchema || {};
    function list(place, props) {
      return Object.keys(props || {}).map(function (name) {
        return { key: place + '.' + name, name: name, node: props[name] || { type: 'string' } };
      });
    }
    var pathProps = route.params.reduce(function (acc, p) {
      acc[p] = (req.params && req.params.properties && req.params.properties[p]) || { type: 'string' };
      return acc;
    }, {});
    var headerProps = Object.keys(route.requestHeaders || {}).reduce(function (acc, h) {
      acc[h] = { type: 'string', default: route.requestHeaders[h] };
      return acc;
    }, {});
    return {
      path: list('path', pathProps),
      query: list('query', req.query && req.query.properties),
      body: hasFlatBody(route) ? list('body', req.body.properties) : [],
      headers: list('headers', headerProps)
    };
  }

  /** What the reader typed for this route, seeded with documented defaults. */
  function requestValues(route) {
    var key = routeKey(route);
    if (state.request[key]) return state.request[key];
    var fields = requestFields(route);
    var values = {};
    fields.path.concat(fields.query, fields.body, fields.headers).forEach(function (f) {
      var seed = f.node.default !== undefined ? f.node.default : f.node.const;
      values[f.key] = seed === undefined || seed === null ? '' : String(seed);
    });
    var body = route.requestSchema && route.requestSchema.body;
    if (isBodyMethod(route.method) && !hasFlatBody(route)) {
      values.json = body ? pretty(schemaToExample(body)) : '';
    }
    return (state.request[key] = values);
  }

  function castValue(text, node) {
    if (node.type === 'number' && text.trim() !== '' && !isNaN(Number(text))) return Number(text);
    if (node.type === 'boolean') return text === 'true';
    return text;
  }

  /** Builds { path, options } or throws with a message for the reader. */
  function buildRequest(route) {
    var values = requestValues(route);
    var fields = requestFields(route);
    var path = route.path;
    fields.path.forEach(function (f) {
      if (!values[f.key]) throw new Error('Fill in the path parameter "' + f.name + '".');
      path = path.replace(new RegExp(':' + f.name + '(?![a-zA-Z0-9_])'), function () { return encodeURIComponent(values[f.key]); });
    });
    var query = fields.query.filter(function (f) { return values[f.key] !== ''; }).map(function (f) {
      return encodeURIComponent(f.name) + '=' + encodeURIComponent(values[f.key]);
    });
    if (query.length) path += '?' + query.join('&');

    var options = { method: route.method, headers: {} };
    fields.headers.forEach(function (f) { if (values[f.key] !== '') options.headers[f.name] = values[f.key]; });

    if (isBodyMethod(route.method)) {
      if (fields.body.length) {
        var body = {};
        fields.body.forEach(function (f) { if (values[f.key] !== '') body[f.name] = castValue(values[f.key], f.node); });
        options.body = JSON.stringify(body);
      } else if (values.json && values.json.trim()) {
        try { JSON.parse(values.json); } catch (err) { throw new Error('The body is not valid JSON: ' + err.message); }
        options.body = values.json;
      }
      var typed = Object.keys(options.headers).some(function (h) { return h.toLowerCase() === 'content-type'; });
      if (options.body && !typed) options.headers['Content-Type'] = 'application/json';
    }
    return { path: path, options: options };
  }

  function valueType(value) {
    if (value === null) return 'null';
    return Array.isArray(value) ? 'array' : typeof value;
  }

  /** Top-level differences between a reply and its schema, worded as in Drift. */
  function shapeIssues(schema, value) {
    if (!schema) return [];
    if (schema.type !== 'object' || !has(schema.properties)) {
      return ['string', 'number', 'boolean', 'array', 'object'].indexOf(schema.type) === -1 || valueType(value) === schema.type || (value === null && schema.nullable)
        ? [] : ['expected ' + schema.type + ', got ' + valueType(value)];
    }
    if (valueType(value) !== 'object') return ['expected object, got ' + valueType(value)];
    var out = [];
    Object.keys(schema.properties).forEach(function (name) {
      var node = schema.properties[name] || {};
      if (value[name] === undefined) {
        if (!node.optional) out.push(issueText({ kind: 'missing-required', field: name }));
        return;
      }
      var got = valueType(value[name]);
      var known = ['string', 'number', 'boolean', 'array', 'object', 'null'].indexOf(node.type) !== -1;
      if (known && got !== node.type && !(got === 'null' && node.nullable)) {
        out.push(issueText({ kind: 'type-mismatch', field: name, expected: node.type, got: got }));
      }
    });
    Object.keys(value).forEach(function (name) {
      if (!schema.properties[name]) out.push(issueText({ kind: 'unexpected-field', field: name, got: valueType(value[name]) }));
    });
    return out;
  }

  function documentedFor(route, status) {
    var all = responsesOf(route);
    return all.filter(function (r) { return r.label === String(status); })[0] ||
      (status >= 200 && status < 300 ? all.filter(function (r) { return r.label === 'Success'; })[0] : null) || null;
  }

  function sendRequest(route) {
    var key = routeKey(route);
    var built;
    try {
      built = buildRequest(route);
    } catch (err) {
      state.reply[key] = { error: err.message };
      render();
      return;
    }
    var started = Date.now();
    state.reply[key] = { pending: true };
    render();
    fetch(built.path, built.options).then(function (res) {
      return res.text().then(function (text) {
        var isJson = false;
        var body = text;
        try { body = JSON.parse(text); isJson = true; } catch (_e) { /* shown as text */ }
        var doc = documentedFor(route, res.status);
        state.reply[key] = {
          status: res.status,
          statusText: res.statusText,
          ms: Date.now() - started,
          text: isJson ? pretty(body) : text,
          documented: !!doc,
          checked: !!(doc && doc.schema && isJson),
          issues: doc && doc.schema && isJson ? shapeIssues(doc.schema, body) : []
        };
      });
    }).catch(function (err) {
      state.reply[key] = { error: 'The request did not complete: ' + ((err && err.message) || err) };
    }).then(render);
  }
`;
