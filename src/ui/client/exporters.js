'use strict';

/**
 * Client-side exporters: cURL, LLM prompt, Postman collection, clipboard.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here.
 */
module.exports = String.raw`
  function schemaToExample(node) {
    if (!node) return null;
    // Value-level facets win over placeholders, mirroring the server-side
    // example generator: default → const → first enum value.
    if (node.default !== undefined) return node.default;
    if (node.const !== undefined) return node.const;
    if (Array.isArray(node.enum) && node.enum.length > 0) {
      var firstNonNull = node.enum.filter(function (v) { return v !== null; })[0];
      return firstNonNull !== undefined ? firstNonNull : node.enum[0];
    }
    switch (node.type) {
      case 'object': {
        var obj = {};
        if (node.properties) {
          Object.keys(node.properties).forEach(function (k) {
            obj[k] = schemaToExample(node.properties[k]);
          });
        }
        return obj;
      }
      case 'array':   return node.items ? [schemaToExample(node.items)] : [];
      case 'string':  return 'string';
      case 'number':  return 0;
      case 'boolean': return true;
      default:        return null;
    }
  }

  function buildCurlCommand(method, path, headers, bodySchema, querySchema) {
    var baseUrl = window.location.origin;
    var isBodyMethod = method === 'POST' || method === 'PUT' || method === 'PATCH';
    var parts = ['curl -s'];

    if (method !== 'GET' && method !== 'HEAD') {
      parts.push('-X ' + method);
    }

    var hasContentType = false;
    if (headers) {
      Object.keys(headers).forEach(function (name) {
        parts.push("-H '" + name + ': ' + headers[name] + "'");
        if (name.toLowerCase() === 'content-type') hasContentType = true;
      });
    }

    if (isBodyMethod && bodySchema && !hasContentType) {
      parts.push("-H 'Content-Type: application/json'");
    }

    if (isBodyMethod && bodySchema) {
      var json = JSON.stringify(schemaToExample(bodySchema));
      parts.push("-d '" + json.replace(/'/g, "'\''") + "'");
    }

    var url = baseUrl + path;
    if (querySchema && querySchema.properties) {
      var qkeys = Object.keys(querySchema.properties);
      if (qkeys.length > 0) {
        var qparams = qkeys.map(function (k) {
          var t = querySchema.properties[k] ? querySchema.properties[k].type : 'string';
          return k + '=' + (t === 'number' ? '0' : t === 'boolean' ? 'true' : k);
        });
        url += '?' + qparams.join('&');
      }
    }

    parts.push("'" + url + "'");
    return parts.join(' \\' + String.fromCharCode(10) + '  ');
  }

  function schemaTypeLabel(node) {
    if (!node) return 'unknown';
    if (node.type === 'array') return (node.items ? schemaTypeLabel(node.items) : 'unknown') + '[]';
    return node.type;
  }

  function schemaPropsToLines(properties, indent) {
    if (!properties) return [];
    return Object.keys(properties).reduce(function (acc, k) {
      var v = properties[k];
      var suffix = v.optional ? ' (optional)' : '';
      if (v.type === 'object' && v.properties && Object.keys(v.properties).length > 0) {
        acc.push(indent + '- ' + k + ': object' + suffix);
        schemaPropsToLines(v.properties, indent + '  ').forEach(function (l) { acc.push(l); });
      } else {
        acc.push(indent + '- ' + k + ': ' + schemaTypeLabel(v) + suffix);
      }
      return acc;
    }, []);
  }

  function buildLLMPrompt(method, path, params, description, headers, bodySchema, querySchema, responseSchema) {
    var lines = [];

    lines.push('## ' + method + ' ' + path);

    if (description) {
      lines.push('');
      lines.push(description);
    }

    if (params && params.length > 0) {
      lines.push('');
      lines.push('### Path Parameters');
      params.forEach(function (p) { lines.push('- ' + p + ': string'); });
    }

    if (headers && Object.keys(headers).length > 0) {
      lines.push('');
      lines.push('### Request Headers');
      Object.keys(headers).forEach(function (name) { lines.push('- ' + name + ': ' + headers[name]); });
    }

    if (querySchema && querySchema.properties && Object.keys(querySchema.properties).length > 0) {
      lines.push('');
      lines.push('### Query Parameters');
      schemaPropsToLines(querySchema.properties, '').forEach(function (l) { lines.push(l); });
    }

    if (bodySchema && bodySchema.properties && Object.keys(bodySchema.properties).length > 0) {
      lines.push('');
      lines.push('### Request Body (JSON)');
      schemaPropsToLines(bodySchema.properties, '').forEach(function (l) { lines.push(l); });
    }

    if (responseSchema) {
      lines.push('');
      lines.push('### Response');
      if (responseSchema.type === 'object' && responseSchema.properties) {
        schemaPropsToLines(responseSchema.properties, '').forEach(function (l) { lines.push(l); });
      } else if (responseSchema.type === 'array') {
        var itemLabel = responseSchema.items ? schemaTypeLabel(responseSchema.items) : 'unknown';
        lines.push('Array of ' + itemLabel);
        if (responseSchema.items && responseSchema.items.type === 'object' && responseSchema.items.properties) {
          schemaPropsToLines(responseSchema.items.properties, '  ').forEach(function (l) { lines.push(l); });
        }
      } else {
        lines.push(schemaTypeLabel(responseSchema));
      }
    }

    return lines.join(String.fromCharCode(10));
  }

  function buildPostmanCollection() {
    var groups = {};
    var groupOrder = [];
    ROUTES.forEach(function (route) {
      var group = route.path.split('/')[1] || 'root';
      if (!groups[group]) { groups[group] = []; groupOrder.push(group); }
      groups[group].push(route);
    });

    var items = groupOrder.map(function (groupName) {
      var groupItems = groups[groupName].map(function (route) {
        var pathSegments = route.path.split('/').filter(Boolean);
        var rawUrl = '{{baseUrl}}' + route.path;
        var urlObj = {
          raw: rawUrl,
          host: ['{{baseUrl}}'],
          path: pathSegments,
        };

        var pathVars = (route.params || []).map(function (p) {
          return { key: p, value: '' };
        });
        if (pathVars.length > 0) urlObj.variable = pathVars;

        var querySchema = route.requestSchema && route.requestSchema.query;
        if (querySchema && querySchema.properties) {
          var qkeys = Object.keys(querySchema.properties);
          if (qkeys.length > 0) {
            urlObj.query = qkeys.map(function (k) { return { key: k, value: '', disabled: false }; });
            urlObj.raw = rawUrl + '?' + qkeys.map(function (k) { return k + '='; }).join('&');
          }
        }

        var headers = [];
        if (route.requestHeaders) {
          Object.keys(route.requestHeaders).forEach(function (name) {
            headers.push({ key: name, value: route.requestHeaders[name], type: 'text' });
          });
        }

        var body = null;
        var bodySchema = route.requestSchema && route.requestSchema.body;
        var isBodyMethod = route.method === 'POST' || route.method === 'PUT' || route.method === 'PATCH';
        if (isBodyMethod) {
          var hasContentType = headers.some(function (h) { return h.key.toLowerCase() === 'content-type'; });
          if (bodySchema && !hasContentType) {
            headers.unshift({ key: 'Content-Type', value: 'application/json', type: 'text' });
          }
          body = {
            mode: 'raw',
            raw: JSON.stringify(schemaToExample(bodySchema), null, 2) || '{}',
            options: { raw: { language: 'json' } },
          };
        }

        var request = { method: route.method, header: headers, url: urlObj };
        if (route.description) request.description = route.description;
        if (body) request.body = body;

        var responses = [];
        if (route.errors && route.errors.length > 0) {
          route.errors.forEach(function (err) {
            var exampleBody = err.schema ? JSON.stringify(schemaToExample(err.schema), null, 2) : '';
            responses.push({
              name: err.status + (err.description ? ' ' + err.description : ''),
              originalRequest: request,
              status: String(err.status),
              code: err.status,
              _postman_previewlanguage: 'json',
              header: [{ key: 'Content-Type', value: 'application/json' }],
              body: exampleBody,
            });
          });
        }

        return { name: route.method + ' ' + route.path, request: request, response: responses };
      });

      return { name: '/' + groupName, item: groupItems };
    });

    return {
      info: {
        name: META.title,
        _postman_id: 'doclib-' + Date.now(),
        description: META.description || '',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      },
      item: items,
      variable: [{ key: 'baseUrl', value: window.location.origin, type: 'string' }],
    };
  }

  function fallbackCopy(text, cb) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); cb(); } catch (_) {}
    document.body.removeChild(ta);
  }
`;
