'use strict';

/**
 * Static markup for the two flow helper views. Rendered into <template>
 * elements and cloned by the client when the view opens, so every theme shares
 * one copy.
 */

const FLOW_GUIDE_HTML = `
      <div class="flow-info-grid">
        <div class="flow-info-block">
          <div class="flow-info-block-title">1. Start With A Scenario</div>
          <p class="flow-info-text">Create one flow for one named piece of logic, such as <code>User onboarding</code>, <code>Login smoke</code>, or <code>Checkout happy path</code>. Keep the sequence focused and ordered.</p>
        </div>
        <div class="flow-info-block">
          <div class="flow-info-block-title">2. Define Inputs</div>
          <p class="flow-info-text">Use <code>inputs</code> for values the runner should ask for at runtime, such as <code>email</code>, <code>name</code>, or <code>tenantId</code>. Mark required inputs with <code>"required": true</code>.</p>
        </div>
        <div class="flow-info-block">
          <div class="flow-info-block-title">3. Chain Requests With Vars</div>
          <p class="flow-info-text">Use <code>extract</code> to capture values from a response, then reuse them in later steps with <code>{{vars.someName}}</code>. Common examples are IDs, tokens, and timestamps.</p>
        </div>
        <div class="flow-info-block">
          <div class="flow-info-block-title">4. Add Assertions</div>
          <p class="flow-info-text">Each step should validate the expected behavior. Start with <code>status</code>, then add body checks like <code>"$.id"</code> or <code>"$.email"</code>. This keeps the same flow useful as an integration test.</p>
        </div>
      </div>
      <div class="flow-info-subgrid">
        <div class="flow-info-block">
          <div class="flow-info-block-title">Variable Namespaces</div>
          <ul class="flow-info-list">
            <li><code>{{input.email}}</code>: runtime values entered in the UI or CLI</li>
            <li><code>{{vars.userId}}</code>: values extracted from previous steps</li>
            <li><code>{{env.baseUrl}}</code>: environment values loaded from the flow or env file</li>
          </ul>
          <pre class="flow-info-pre">{
  "baseUrl": "{{env.baseUrl}}",
  "request": {
    "path": "/users/{{vars.userId}}",
    "body": {
      "email": "{{input.email}}"
    }
  }
}</pre>
        </div>
        <div class="flow-info-block">
          <div class="flow-info-block-title">Minimal Step Shape</div>
          <pre class="flow-info-pre">{
  "id": "create-user",
  "request": {
    "method": "POST",
    "path": "/users",
    "body": { "email": "{{input.email}}" }
  },
  "extract": {
    "userId": { "from": "body", "path": "$.id" }
  },
  "assert": {
    "status": 201
  }
}</pre>
        </div>
      </div>
      <div class="flow-info-subgrid">
        <div class="flow-info-block">
          <div class="flow-info-block-title">Extract + Assert Example</div>
          <pre class="flow-info-pre">{
  "extract": {
    "userId": { "from": "body", "path": "$.id" },
    "etag":   { "from": "header", "path": "etag" }
  },
  "assert": {
    "status": 201,
    "body": {
      "$.email": "{{input.email}}"
    },
    "exists": ["$.id", "$.createdAt"]
  }
}</pre>
        </div>
        <div class="flow-info-block">
          <div class="flow-info-block-title">Complete Flow Example</div>
          <pre class="flow-info-pre">{
  "version": 1,
  "name": "User onboarding",
  "baseUrl": "http://localhost:3000",
  "inputs": {
    "email": { "type": "string", "required": true },
    "name":  { "type": "string", "required": true }
  },
  "steps": [
    {
      "id": "create-user",
      "request": {
        "method": "POST",
        "path": "/users",
        "body": {
          "email": "{{input.email}}",
          "name": "{{input.name}}"
        }
      },
      "extract": {
        "userId": { "from": "body", "path": "$.id" }
      },
      "assert": { "status": 201 }
    },
    {
      "id": "get-user",
      "request": {
        "method": "GET",
        "path": "/users/{{vars.userId}}"
      },
      "assert": {
        "status": 200,
        "body": { "$.id": "{{vars.userId}}" }
      }
    }
  ]
}</pre>
        </div>
      </div>
      <p class="flow-info-footnote">Store flow files in <code>doctreen-flows/*.json</code> or configure <code>flowsPath</code>. The same definition can be run here in the docs UI or headlessly with <code>doctreen-flow run ...</code>.</p>
`;

const FLOW_CREATOR_HTML = `
      <div class="flow-creator-grid">
        <label class="flow-input-row">
          <span class="flow-input-label">Flow name</span>
          <input class="flow-input" id="creator-flow-name" placeholder="User onboarding" />
        </label>
        <label class="flow-input-row">
          <span class="flow-input-label">Description</span>
          <input class="flow-input" id="creator-flow-description" placeholder="Create, fetch, and verify a user." />
        </label>
        <label class="flow-input-row">
          <span class="flow-input-label">baseUrl template</span>
          <input class="flow-base-url" id="creator-flow-base-url" placeholder="{{env.baseUrl}}" />
        </label>
        <label class="flow-input-row">
          <span class="flow-input-label">Environment JSON</span>
          <textarea class="creator-step-textarea" id="creator-flow-env">{
  "baseUrl": "http://localhost:3000"
}</textarea>
        </label>
        <label class="flow-input-row creator-step-full">
          <span class="flow-input-label">Inputs JSON</span>
          <textarea class="creator-step-textarea" id="creator-flow-inputs">{
  "email": { "type": "string", "required": true }
}</textarea>
        </label>
      </div>
      <div class="flow-creator-toolbar">
        <select class="flow-route-select" id="creator-route-select">
          <option value="">Select a documented route…</option>
        </select>
        <button class="creator-add-step-btn" id="creator-add-step-btn" type="button">Add route as step</button>
        <span class="creator-helper-status" id="creator-helper-status">Pick route steps, then insert <code>{{input.*}}</code>, <code>{{env.*}}</code>, or prior <code>{{vars.*}}</code> into the focused field.</span>
      </div>
      <div class="flow-creator-layout">
        <div class="flow-creator-panel">
          <div class="detail-col-title">Draft Steps</div>
          <div class="creator-step-list" id="creator-step-list">
            <div class="flow-empty-note">No steps yet. Pick a route and add it to the flow.</div>
          </div>
        </div>
        <div class="flow-creator-panel">
          <div class="creator-json-header">
            <div class="detail-col-title">Generated JSON</div>
            <div class="creator-step-actions">
              <button class="creator-copy-json-btn" id="creator-copy-json-btn" type="button">Copy JSON</button>
              <button class="creator-copy-json-btn" id="creator-download-json-btn" type="button">Download JSON</button>
            </div>
          </div>
          <pre class="flow-result is-active" id="creator-flow-json">{
  "version": 1,
  "name": "",
  "description": "",
  "baseUrl": "{{env.baseUrl}}",
  "env": {
    "baseUrl": "http://localhost:3000"
  },
  "inputs": {
    "email": { "type": "string", "required": true }
  },
  "steps": []
}</pre>
        </div>
      </div>
`;

module.exports = { FLOW_GUIDE_HTML, FLOW_CREATOR_HTML };
