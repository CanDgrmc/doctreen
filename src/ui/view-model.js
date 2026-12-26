'use strict';

const { getSchemaName } = require('../internal/named-schema');

/**
 * Copies a SchemaNode for the browser, carrying the `defineSchema` name along
 * as `ref`. The name lives on a non-enumerable Symbol, so plain JSON loses it.
 *
 * @param {any} node
 * @param {Map<any, string>} names - SchemaNode identity → registered name
 * @returns {any}
 */
function schemaView(node, names) {
  if (!node || typeof node !== 'object') return null;
  const out = Object.assign({}, node);
  const ref = getSchemaName(node) || names.get(node);
  if (ref) out.ref = ref;
  if (node.items) out.items = schemaView(node.items, names);
  if (node.properties) {
    out.properties = {};
    for (const key of Object.keys(node.properties)) {
      out.properties[key] = schemaView(node.properties[key], names);
    }
  }
  return out;
}

/**
 * Projects registry entries onto what the docs page shows. Runtime-only data
 * (Zod validators, overrides) stays on the server.
 *
 * @param {import('../index').RouteEntry[]} routes
 * @param {Map<string, any>} namedSchemas
 * @returns {object[]}
 */
function routesView(routes, namedSchemas) {
  const names = new Map();
  for (const [name, node] of namedSchemas) names.set(node, name);

  return routes.map(function (route) {
    const request = route.requestSchema;
    let responses = null;
    if (route.responses) {
      responses = {};
      for (const status of Object.keys(route.responses)) {
        responses[status] = schemaView(route.responses[status], names);
      }
    }
    return {
      method: route.method,
      path: route.path,
      params: route.params || [],
      description: route.description || null,
      requestHeaders: route.requestHeaders || null,
      requestSchema: request && {
        body: schemaView(request.body, names),
        query: schemaView(request.query, names),
        params: schemaView(request.params, names),
      },
      responseSchema: schemaView(route.responseSchema, names),
      responses: responses,
      errors: (route.errors || []).map(function (err) {
        return {
          status: err.status,
          description: err.description || null,
          schema: schemaView(err.schema, names),
        };
      }),
    };
  });
}

module.exports = { routesView };
