'use strict';

/**
 * Flow Creator: draft steps from documented routes and export flow JSON.
 *
 * Shipped to the browser verbatim, inside the closure `src/ui/index.js`
 * assembles. `String.raw` keeps escapes literal; do not use backticks or
 * `${` in here.
 */
module.exports = String.raw`
  var creatorState = {
    name: '',
    description: '',
    baseUrl: '{{env.baseUrl}}',
    env: { baseUrl: window.location.origin },
    inputs: { email: { type: 'string', required: true } },
    steps: [],
    focus: null
  };
  var creatorFlowJson = null;
  var creatorStepList = null;
  var creatorHelperStatus = null;
  var creatorRouteSelect = null;

  function safeJsonParse(raw, fallback) {
    if (!raw || !raw.trim()) return fallback;
    try { return JSON.parse(raw); } catch (_error) { return fallback; }
  }

  function methodClass(method) { return 'm-' + String(method).toLowerCase().replace(/[^a-z]/g, ''); }

  function setCreatorStatus(message) {
    if (creatorHelperStatus) creatorHelperStatus.innerHTML = message;
  }

  function slugifyStepId(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'step';
  }

  function insertValueIntoField(field, value) {
    if (!field) return false;

    var start = typeof field.selectionStart === 'number' ? field.selectionStart : String(field.value || '').length;
    var end = typeof field.selectionEnd === 'number' ? field.selectionEnd : start;
    var current = String(field.value || '');
    field.value = current.slice(0, start) + value + current.slice(end);
    var cursor = start + value.length;
    if (typeof field.setSelectionRange === 'function') field.setSelectionRange(cursor, cursor);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.focus();
    return true;
  }

  function copyTextValue(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        fallbackCopy(text, function () {});
      });
    }
    fallbackCopy(text, function () {});
    return Promise.resolve();
  }

  function schemaFieldPaths(node, prefix) {
    prefix = prefix || '';
    if (!node) return [];

    if (node.type === 'object' && node.properties) {
      return Object.keys(node.properties).reduce(function (acc, key) {
        var next = prefix ? prefix + '.' + key : key;
        var child = node.properties[key];
        acc.push(next);
        return acc.concat(schemaFieldPaths(child, next));
      }, []);
    }

    if (node.type === 'array' && node.items) {
      var arrayPrefix = prefix ? prefix + '[0]' : '[0]';
      return [arrayPrefix].concat(schemaFieldPaths(node.items, arrayPrefix));
    }

    return [];
  }

  function ensureExtractVar(priorStep, fieldPath) {
    var selector = '$.' + fieldPath;
    var existing = Object.keys(priorStep.extract || {}).find(function (key) {
      var rule = priorStep.extract[key];
      return rule && typeof rule === 'object' && rule.from === 'body' && rule.path === selector;
    });
    if (existing) return existing;

    var varName = slugifyStepId(priorStep.id + '-' + fieldPath);
    priorStep.extract = priorStep.extract || {};
    priorStep.extract[varName] = { from: 'body', path: selector };
    return varName;
  }

  function getPlaceholderGroups(stepIndex) {
    var groups = {
      input: Object.keys(creatorState.inputs || {}).map(function (key) {
        return { label: 'input.' + key, value: '{{input.' + key + '}}' };
      }),
      env: Object.keys(creatorState.env || {}).map(function (key) {
        return { label: 'env.' + key, value: '{{env.' + key + '}}' };
      }),
      vars: [],
      capture: []
    };

    for (var i = 0; i < stepIndex; i++) {
      var prior = creatorState.steps[i];
      if (!prior) continue;

      Object.keys(prior.extract || {}).forEach(function (key) {
        groups.vars.push({
          label: prior.id + ' -> vars.' + key,
          value: '{{vars.' + key + '}}'
        });
      });

      ((prior._routeMeta && prior._routeMeta.responseFields) || []).forEach(function (field) {
        groups.capture.push({
          label: prior.id + ' -> ' + field,
          priorIndex: i,
          fieldPath: field
        });
      });
    }

    return groups;
  }

  function routeToDraftStep(route, index) {
    var bodySchema = route.requestSchema && route.requestSchema.body;
    var querySchema = route.requestSchema && route.requestSchema.query;
    var query = querySchema && querySchema.properties ? Object.keys(querySchema.properties).reduce(function (acc, key) {
      acc[key] = '';
      return acc;
    }, {}) : {};
    return {
      id: slugifyStepId(route.method + '-' + route.path) + '-' + (index + 1),
      name: route.method + ' ' + route.path,
      _collapsed: false,
      request: {
        method: route.method,
        path: route.path,
        headers: route.requestHeaders ? Object.assign({}, route.requestHeaders) : {},
        query: query,
        body: bodySchema ? schemaToExample(bodySchema) : {}
      },
      extract: {},
      assert: { status: route.method === 'POST' ? 201 : 200 },
      _routeMeta: {
        params: route.params || [],
        responseFields: schemaFieldPaths(route.responseSchema, '')
      }
    };
  }

  function buildCreatorFlowObject() {
    return {
      version: 1,
      name: creatorState.name || '',
      description: creatorState.description || undefined,
      baseUrl: creatorState.baseUrl || '',
      env: creatorState.env && Object.keys(creatorState.env).length > 0 ? creatorState.env : undefined,
      inputs: creatorState.inputs && Object.keys(creatorState.inputs).length > 0 ? creatorState.inputs : undefined,
      steps: creatorState.steps.map(function (step) {
        var out = {
          id: step.id,
          name: step.name,
          request: {
            method: step.request.method,
            path: step.request.path
          }
        };
        if (step.request.headers && Object.keys(step.request.headers).length > 0) out.request.headers = step.request.headers;
        if (step.request.query && Object.keys(step.request.query).length > 0) out.request.query = step.request.query;
        if (step.request.body && Object.keys(step.request.body).length > 0) out.request.body = step.request.body;
        if (step.extract && Object.keys(step.extract).length > 0) out.extract = step.extract;
        if (step.assert && Object.keys(step.assert).length > 0) out.assert = step.assert;
        return out;
      })
    };
  }

  function syncCreatorPreview() {
    if (creatorFlowJson) {
      creatorFlowJson.textContent = JSON.stringify(buildCreatorFlowObject(), null, 2);
    }
  }

  function renderCreatorSteps() {
    if (!creatorStepList) return;
    if (creatorState.steps.length === 0) {
      creatorStepList.innerHTML = '<div class="flow-empty-note">No steps yet. Pick a route and add it to the flow.</div>';
      syncCreatorPreview();
      return;
    }

    creatorStepList.innerHTML = creatorState.steps.map(function (step, index) {
      var placeholderGroups = getPlaceholderGroups(index);
      var paramSourceOptions = placeholderGroups.input.concat(placeholderGroups.env, placeholderGroups.vars).concat(
        placeholderGroups.capture.map(function (item) {
          return {
            label: 'capture ' + item.label,
            value: '__capture__:' + item.priorIndex + ':' + item.fieldPath
          };
        })
      );
      var paramHelpers = ((step._routeMeta && step._routeMeta.params) || []).map(function (paramName) {
        var selectOptions = ['<option value="">Optional: replace this route param…</option>'].concat(paramSourceOptions.map(function (option) {
          return '<option value="' + escapeHtmlClient(option.value) + '">' + escapeHtmlClient(option.label) + '</option>';
        }));
        return (
          '<label class="flow-input-row">' +
          '<span class="flow-input-label">Param: ' + escapeHtmlClient(paramName) + '</span>' +
          '<select class="flow-route-select creator-param-select" data-step-index="' + index + '" data-param-name="' + escapeHtmlClient(paramName) + '">' +
          selectOptions.join('') +
          '</select>' +
          '</label>'
        );
      }).join('');

      function renderPlaceholderButtons(items, type) {
        if (!items || items.length === 0) return '<div class="flow-empty-note">None available yet.</div>';
        return '<div class="creator-helper-row">' + items.map(function (item) {
          return '<button class="creator-placeholder-btn" type="button" data-step-index="' + index + '" data-placeholder-type="' + type + '" data-placeholder-value="' + escapeHtmlClient(item.value || '') + '" data-prior-index="' + escapeHtmlClient(String(item.priorIndex == null ? '' : item.priorIndex)) + '" data-field-path="' + escapeHtmlClient(item.fieldPath || '') + '">' + escapeHtmlClient(item.label) + '</button>';
        }).join('') + '</div>';
      }

      var helperBlock = paramHelpers || placeholderGroups.input.length > 0 || placeholderGroups.env.length > 0 || placeholderGroups.vars.length > 0 || placeholderGroups.capture.length > 0
        ? (
          '<div class="creator-step-full creator-helper-block">' +
          (paramHelpers ? '<div class="creator-helper-section"><div class="creator-helper-title">Optional route param mapping</div><div class="creator-step-grid">' + paramHelpers + '</div></div>' : '') +
          '<div class="creator-helper-section"><div class="creator-helper-title">Insert placeholders</div>' +
          (placeholderGroups.input.length > 0 ? '<div class="creator-helper-note">Inputs</div>' + renderPlaceholderButtons(placeholderGroups.input, 'direct') : '') +
          (placeholderGroups.env.length > 0 ? '<div class="creator-helper-note">Env</div>' + renderPlaceholderButtons(placeholderGroups.env, 'direct') : '') +
          (placeholderGroups.vars.length > 0 ? '<div class="creator-helper-note">Existing vars</div>' + renderPlaceholderButtons(placeholderGroups.vars, 'direct') : '') +
          (placeholderGroups.capture.length > 0 ? '<div class="creator-helper-note">Capture from earlier responses</div>' + renderPlaceholderButtons(placeholderGroups.capture, 'capture') : '') +
          ((placeholderGroups.input.length + placeholderGroups.env.length + placeholderGroups.vars.length + placeholderGroups.capture.length) === 0 ? '<div class="flow-empty-note">No placeholders available yet.</div>' : '') +
          '</div>' +
          '</div>'
        )
        : '';

      return (
        '<div class="creator-step-card' + (step._collapsed ? ' is-collapsed' : '') + '" data-step-index="' + index + '">' +
        '<div class="creator-step-header">' +
        '<div class="creator-step-title">' +
        '<span class="creator-step-index">' + (index + 1) + '</span>' +
        '<span class="method-mini ' + methodClass(step.request.method) + '">' + escapeHtmlClient(step.request.method) + '</span>' +
        '<span class="flow-step-name">' + escapeHtmlClient(step.name || step.id) + '</span>' +
        '<span class="flow-step-path-inline">' + escapeHtmlClient(step.request.path) + '</span>' +
        '</div>' +
        '<div class="creator-step-actions">' +
        '<button class="creator-toggle-step-btn" data-step-index="' + index + '" type="button">' + (step._collapsed ? 'Expand' : 'Collapse') + '</button>' +
        '<button class="creator-remove-step-btn" data-step-index="' + index + '" type="button">Remove</button>' +
        '</div>' +
        '</div>' +
        '<div class="creator-step-body">' +
        '<div class="creator-step-grid">' +
        '<label class="flow-input-row"><span class="flow-input-label">Step id</span><input class="flow-input creator-step-id" data-step-index="' + index + '" value="' + escapeHtmlClient(step.id) + '" /></label>' +
        '<label class="flow-input-row"><span class="flow-input-label">Step name</span><input class="flow-input creator-step-name" data-step-index="' + index + '" value="' + escapeHtmlClient(step.name || '') + '" /></label>' +
        '<label class="flow-input-row"><span class="flow-input-label">Method</span><input class="flow-input creator-step-method" data-step-index="' + index + '" value="' + escapeHtmlClient(step.request.method) + '" /></label>' +
        '<label class="flow-input-row"><span class="flow-input-label">Path</span><input class="flow-input creator-step-path" data-step-index="' + index + '" value="' + escapeHtmlClient(step.request.path) + '" /></label>' +
        helperBlock +
        '<label class="flow-input-row creator-step-full"><span class="flow-input-label">Headers JSON</span><textarea class="creator-step-textarea creator-step-headers" data-step-index="' + index + '">' + escapeHtmlClient(JSON.stringify(step.request.headers || {}, null, 2)) + '</textarea></label>' +
        '<label class="flow-input-row creator-step-full"><span class="flow-input-label">Query JSON</span><textarea class="creator-step-textarea creator-step-query" data-step-index="' + index + '">' + escapeHtmlClient(JSON.stringify(step.request.query || {}, null, 2)) + '</textarea></label>' +
        '<label class="flow-input-row creator-step-full"><span class="flow-input-label">Body JSON</span><textarea class="creator-step-textarea creator-step-body" data-step-index="' + index + '">' + escapeHtmlClient(JSON.stringify(step.request.body || {}, null, 2)) + '</textarea></label>' +
        '<label class="flow-input-row creator-step-full"><span class="flow-input-label">Extract JSON</span><textarea class="creator-step-textarea creator-step-extract" data-step-index="' + index + '">' + escapeHtmlClient(JSON.stringify(step.extract || {}, null, 2)) + '</textarea></label>' +
        '<label class="flow-input-row creator-step-full"><span class="flow-input-label">Assert JSON</span><textarea class="creator-step-textarea creator-step-assert" data-step-index="' + index + '">' + escapeHtmlClient(JSON.stringify(step.assert || {}, null, 2)) + '</textarea></label>' +
        '</div>' +
        '</div>' +
        '</div>'
      );
    }).join('');

    syncCreatorPreview();
  }

  function populateCreatorRoutes() {
    if (!creatorRouteSelect) return;
    var options = ['<option value="">Select a documented route…</option>'];
    ROUTES.forEach(function (route, index) {
      options.push('<option value="' + index + '">' + escapeHtmlClient(route.method + ' ' + route.path) + '</option>');
    });
    creatorRouteSelect.innerHTML = options.join('');
  }

  /** Binds the creator view. Called after every render that shows it. */
  function mountCreator() {
    var creatorFlowName = document.getElementById('creator-flow-name');
    if (!creatorFlowName) return;
    var creatorFlowDescription = document.getElementById('creator-flow-description');
    var creatorFlowBaseUrl = document.getElementById('creator-flow-base-url');
    var creatorFlowEnv = document.getElementById('creator-flow-env');
    var creatorFlowInputs = document.getElementById('creator-flow-inputs');
    var creatorAddStepBtn = document.getElementById('creator-add-step-btn');
    var creatorCopyJsonBtn = document.getElementById('creator-copy-json-btn');
    var creatorDownloadJsonBtn = document.getElementById('creator-download-json-btn');
    creatorRouteSelect = document.getElementById('creator-route-select');
    creatorStepList = document.getElementById('creator-step-list');
    creatorFlowJson = document.getElementById('creator-flow-json');
    creatorHelperStatus = document.getElementById('creator-helper-status');
    creatorFlowName.value = creatorState.name;
    creatorFlowDescription.value = creatorState.description;

    if (creatorFlowName) {
      creatorFlowName.addEventListener('input', function () {
        creatorState.name = this.value;
        syncCreatorPreview();
      });
    }
    if (creatorFlowDescription) {
      creatorFlowDescription.addEventListener('input', function () {
        creatorState.description = this.value;
        syncCreatorPreview();
      });
    }
    if (creatorFlowBaseUrl) {
      creatorFlowBaseUrl.value = creatorState.baseUrl;
      creatorState.baseUrl = creatorFlowBaseUrl.value;
      creatorFlowBaseUrl.addEventListener('input', function () {
        creatorState.baseUrl = this.value;
        syncCreatorPreview();
      });
    }
    if (creatorFlowEnv) {
      creatorFlowEnv.value = JSON.stringify(creatorState.env, null, 2);
      creatorFlowEnv.addEventListener('input', function () {
        creatorState.env = safeJsonParse(this.value, creatorState.env || {});
        syncCreatorPreview();
      });
    }
    if (creatorFlowInputs) {
      creatorFlowInputs.value = JSON.stringify(creatorState.inputs, null, 2);
      creatorFlowInputs.addEventListener('input', function () {
        creatorState.inputs = safeJsonParse(this.value, creatorState.inputs || {});
        syncCreatorPreview();
      });
    }
    if (creatorAddStepBtn && creatorRouteSelect) {
      creatorAddStepBtn.addEventListener('click', function () {
        var idx = Number(creatorRouteSelect.value);
        if (!Number.isInteger(idx) || !ROUTES[idx]) return;
        creatorState.steps.push(routeToDraftStep(ROUTES[idx], creatorState.steps.length));
        renderCreatorSteps();
      });
    }
    if (creatorCopyJsonBtn) {
      creatorCopyJsonBtn.addEventListener('click', function () {
        var json = JSON.stringify(buildCreatorFlowObject(), null, 2);
        copyTextValue(json);
        setCreatorStatus('Copied generated flow JSON to the clipboard.');
      });
    }
    if (creatorDownloadJsonBtn) {
      creatorDownloadJsonBtn.addEventListener('click', function () {
        var json = JSON.stringify(buildCreatorFlowObject(), null, 2);
        var blob = new Blob([json], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = slugifyStepId(creatorState.name || 'flow') + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setCreatorStatus('Downloaded generated flow JSON.');
      });
    }

    populateCreatorRoutes();
    renderCreatorSteps();
  }

  content.addEventListener('focusin', function (e) {
    var target = e.target;
    if (!(target instanceof Element)) return;
    if (!target.matches('.creator-step-id, .creator-step-name, .creator-step-method, .creator-step-path, .creator-step-headers, .creator-step-query, .creator-step-body, .creator-step-extract, .creator-step-assert')) return;

    var stepIndex = Number(target.getAttribute('data-step-index'));
    if (!Number.isInteger(stepIndex)) return;
    creatorState.focus = { stepIndex: stepIndex, element: target };
    setCreatorStatus('Insert placeholders into the focused field, or use the route-param dropdowns when the step path has <code>:params</code>.');
  });

  content.addEventListener('click', function (e) {
    var placeholderBtn = e.target.closest('.creator-placeholder-btn');
    if (placeholderBtn) {
      var stepIndex = Number(placeholderBtn.getAttribute('data-step-index'));
      var step = creatorState.steps[stepIndex];
      if (!step) return;

      var placeholderType = placeholderBtn.getAttribute('data-placeholder-type');
      var placeholderValue = placeholderBtn.getAttribute('data-placeholder-value');
      if (placeholderType === 'capture') {
        var priorIndex = Number(placeholderBtn.getAttribute('data-prior-index'));
        var fieldPath = placeholderBtn.getAttribute('data-field-path');
        var priorStep = creatorState.steps[priorIndex];
        if (!priorStep || !fieldPath) return;
        var varName = ensureExtractVar(priorStep, fieldPath);
        placeholderValue = '{{vars.' + varName + '}}';
      }

      var focus = creatorState.focus;
      if (focus && focus.stepIndex === stepIndex && focus.element && document.contains(focus.element)) {
        insertValueIntoField(focus.element, placeholderValue);
        setCreatorStatus('Inserted <code>' + escapeHtmlClient(placeholderValue) + '</code> into the focused field.');
      } else {
        copyTextValue(placeholderValue);
        setCreatorStatus('Copied <code>' + escapeHtmlClient(placeholderValue) + '</code>. Focus a step field first to insert directly.');
      }

      renderCreatorSteps();
      return;
    }

    var toggleStepBtn = e.target.closest('.creator-toggle-step-btn');
    if (toggleStepBtn) {
      var toggleIndex = Number(toggleStepBtn.getAttribute('data-step-index'));
      var toggleStep = creatorState.steps[toggleIndex];
      var toggleCard = toggleStepBtn.closest('.creator-step-card');
      if (!toggleStep || !toggleCard) return;

      toggleStep._collapsed = !toggleStep._collapsed;
      toggleCard.classList.toggle('is-collapsed', !!toggleStep._collapsed);
      toggleStepBtn.textContent = toggleStep._collapsed ? 'Expand' : 'Collapse';
      return;
    }

    var removeStepBtn = e.target.closest('.creator-remove-step-btn');
    if (removeStepBtn) {
      var removeIndex = Number(removeStepBtn.getAttribute('data-step-index'));
      if (Number.isInteger(removeIndex)) {
        creatorState.steps.splice(removeIndex, 1);
        renderCreatorSteps();
      }
      return;
    }
  });

  content.addEventListener('change', function (e) {
    var target = e.target;
    if (!(target instanceof Element)) return;

    if (target.classList.contains('creator-param-select')) {
      var stepIndex = Number(target.getAttribute('data-step-index'));
      var paramName = target.getAttribute('data-param-name');
      var step = creatorState.steps[stepIndex];
      if (!step || !paramName) return;

      var placeholder = target.value;
      if (!placeholder) return;
      if (placeholder.indexOf('__capture__:') === 0) {
        var parts = placeholder.split(':');
        var priorIndex = Number(parts[1]);
        var fieldPath = parts.slice(2).join(':');
        var priorStep = creatorState.steps[priorIndex];
        if (!priorStep || !fieldPath) return;
        placeholder = '{{vars.' + ensureExtractVar(priorStep, fieldPath) + '}}';
      }

      var pattern = new RegExp(':' + paramName + '(?=/|$)', 'g');
      step.request.path = String(step.request.path || '').replace(pattern, placeholder);
      setCreatorStatus('Mapped route param <code>:' + escapeHtmlClient(paramName) + '</code> to <code>' + escapeHtmlClient(placeholder) + '</code>.');
      renderCreatorSteps();
      return;
    }
  });

  content.addEventListener('input', function (e) {
    var target = e.target;
    if (!(target instanceof Element)) return;
    var stepIndex = Number(target.getAttribute('data-step-index'));
    if (!Number.isInteger(stepIndex) || !creatorState.steps[stepIndex]) return;
    var step = creatorState.steps[stepIndex];

    if (target.classList.contains('creator-step-id')) step.id = target.value;
    else if (target.classList.contains('creator-step-name')) step.name = target.value;
    else if (target.classList.contains('creator-step-method')) step.request.method = target.value.toUpperCase();
    else if (target.classList.contains('creator-step-path')) step.request.path = target.value;
    else if (target.classList.contains('creator-step-headers')) step.request.headers = safeJsonParse(target.value, {});
    else if (target.classList.contains('creator-step-query')) step.request.query = safeJsonParse(target.value, {});
    else if (target.classList.contains('creator-step-body')) step.request.body = safeJsonParse(target.value, {});
    else if (target.classList.contains('creator-step-extract')) step.extract = safeJsonParse(target.value, {});
    else if (target.classList.contains('creator-step-assert')) step.assert = safeJsonParse(target.value, {});
    else return;

    var card = target.closest('.creator-step-card');
    if (card) {
      var titlePath = card.querySelector('.flow-step-path-inline');
      var methodBadge = card.querySelector('.method-mini');
      var stepName = card.querySelector('.creator-step-title .flow-step-name');
      if (titlePath) titlePath.textContent = step.request.path;
      if (methodBadge) {
        methodBadge.textContent = step.request.method;
        methodBadge.className = 'method-mini ' + methodClass(step.request.method);
      }
      if (stepName) stepName.textContent = step.name || step.id;
    }
    syncCreatorPreview();
  });
`;
