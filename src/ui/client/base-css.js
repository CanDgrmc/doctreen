'use strict';

/**
 * Structure shared by every theme, driven by custom properties. A theme sets
 * the properties and lays the page out; it only restyles a fragment when its
 * character calls for it.
 */
module.exports = String.raw`
*, *::before, *::after { box-sizing: border-box; }
:root {
  --font: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  --radius: 6px;
}
[hidden], .is-filtered { display: none !important; }
html { background: var(--bg, #fff); }
body { margin: 0; background: var(--bg, #fff); color: var(--ink, #17202e); font-family: var(--font); font-size: var(--size, 15px); line-height: 1.5; }
h1, h2, h3, p { margin: 0; }
h1 { overflow-wrap: anywhere; }
a { color: inherit; text-decoration: none; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
button:disabled { cursor: default; opacity: .6; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
::placeholder { color: var(--muted); opacity: 1; }

.note, .lead, .generated, .group-desc, .hint, .field-note, .pair-value, .version, .item-meta, .step-time, .check, .drift-part, .sample-when, .bar-label { color: var(--muted); }
.generated { font-size: 13px; margin-top: 32px; }
.path, .param { overflow-wrap: anywhere; }
.method { font-size: 12px; font-weight: 700; }
.m-get { color: var(--get); } .m-post { color: var(--post); } .m-put, .m-patch { color: var(--put); } .m-delete { color: var(--delete); }
.code { margin: 0; font-family: var(--mono); font-size: 13px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }

.nav { display: flex; }
.count:empty { display: none; }
.link { background: none; border: 0; padding: 8px 0; text-align: left; color: inherit; }
.theme-select { height: 36px; padding: 0 8px; font-size: 13px; border: 1px solid var(--edge); border-radius: var(--radius); background: var(--surface); }
.filter { width: 100%; height: 38px; padding: 0 12px; border: 1px solid var(--edge); border-radius: var(--radius); background: var(--surface); }
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 16px; border: 1px solid var(--edge); border-radius: var(--radius); background: var(--surface); color: var(--ink); font-size: 14px; font-weight: 600; white-space: nowrap; }
.btn:hover { border-color: var(--accent); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }

.group { margin-top: 20px; }
.group-name { font-weight: 650; }
.group-desc { font-size: 13px; }
.route { display: flex; align-items: baseline; gap: 8px; }
.drift-badge { flex: none; font-size: 12px; font-weight: 600; color: var(--warn); white-space: nowrap; }

.sec { margin-top: 32px; }
.sec > h2 { font-size: 17px; font-weight: 650; margin-bottom: 6px; }
.type-name { font-weight: 400; color: var(--muted); margin-left: 6px; }
.field { display: grid; grid-template-columns: var(--field-cols, minmax(120px, 180px) minmax(80px, auto) minmax(0, 1fr)); gap: 0 16px; padding: 9px 0; border-top: 1px solid var(--line); }
.field:last-child { border-bottom: 1px solid var(--line); }
.field-name { font-weight: 600; padding-left: calc(var(--depth, 0) * 18px); overflow-wrap: anywhere; }
.field-type { overflow-wrap: anywhere; }
.field-note { text-align: right; font-size: .93em; overflow-wrap: anywhere; }
.pairs { display: grid; grid-template-columns: minmax(120px, 180px) minmax(0, 1fr); gap: 8px 16px; }
.pair-key { font-weight: 600; overflow-wrap: anywhere; } .pair-value { overflow-wrap: anywhere; }
.error { display: grid; grid-template-columns: 52px minmax(0, 1fr); padding: 9px 0; border-top: 1px solid var(--line); }
.error .fields { margin-top: 6px; }
.status { font-weight: 700; } .status.bad { color: var(--warn); }

.item { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 8px 10px; border-radius: var(--radius); }
.item > span:first-child { min-width: 0; overflow-wrap: anywhere; }
.item-meta { flex: none; font-size: 13px; } .item-meta.warn { color: var(--warn); }
.form { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px 16px; margin: 12px 0 16px; }
.form-field { display: grid; gap: 4px; align-content: start; min-width: 0; }
.form-label { font-size: 14px; font-weight: 600; } .hint { font-weight: 400; }
.input, .flow-input, .flow-base-url, .flow-route-select, .creator-step-textarea { width: 100%; min-width: 0; min-height: 40px; padding: 8px 12px; border: 1px solid var(--edge); border-radius: var(--radius); background: var(--surface); }

.summary { font-weight: 600; }
.tone-ok .step-status, .summary.tone-ok { color: var(--ok); }
.tone-bad .step-status, .summary.tone-bad, .step-error { color: var(--bad); }
.steps { list-style: none; margin: 0; padding: 0; }
.step { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; width: 100%; padding: 14px 12px; border: 0; border-top: 1px solid var(--line); background: none; text-align: left; line-height: inherit; }
.step[aria-current] { background: var(--selected); }
.step.tone-bad { background: var(--bad-soft); }
.step-no { font-weight: 650; color: var(--muted); }
.step-main > * { display: block; }
.step-name { font-weight: 600; } .step-path { font-size: 13px; font-family: var(--mono); overflow-wrap: anywhere; }
.check, .save, .step-error { font-size: 14px; overflow-wrap: anywhere; }
.step-side { text-align: right; } .step-side > * { display: block; } .step-time { font-size: 13px; }

.drift-row { display: grid; grid-template-columns: minmax(90px, 130px) 100px minmax(0, 1fr) auto; gap: 0 14px; padding: 10px 0; border-top: 1px solid var(--line); }
.drift-field { overflow-wrap: anywhere; font-weight: 600; } .drift-kind { color: var(--warn); }
.sample { display: grid; gap: 2px; padding: 10px 0; border-top: 1px solid var(--line); }
.sample-when { font-size: 13px; } .sample-text { font-family: var(--mono); font-size: 13px; overflow-wrap: anywhere; }
.bars { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; width: 84px; height: 26px; }
.bar-col { display: flex; flex-direction: column; justify-content: flex-end; align-items: center; min-height: 0; height: 100%; }
.bar { width: 100%; min-height: 2px; background: var(--warn); }
.bars.labelled { width: 100%; max-width: 420px; height: 130px; }
.labelled .bar-col { display: grid; justify-content: stretch; grid-template-columns: minmax(0, 1fr); grid-template-rows: 20px minmax(0, 1fr) 22px; align-items: end; justify-items: center; }
.bar-value { font-size: 13px; } .bar-label { font-size: 13px; }

.tool { max-width: 980px; } .tool h1, .empty h1 { font-size: 28px; line-height: 1.2; font-weight: 680; }
.lead { margin-top: 8px; max-width: 65ch; }

/* Flow guide and creator */
.flow-info-grid, .flow-info-subgrid, .flow-creator-grid, .flow-creator-layout, .creator-step-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 24px; margin-top: 24px; }
.creator-step-grid { margin-top: 12px; } .creator-step-full { grid-column: 1 / -1; }
.flow-info-block-title, .detail-col-title, .creator-helper-title { font-weight: 650; margin-bottom: 4px; }
.flow-info-pre, #creator-flow-json { margin: 8px 0 0; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: var(--ink); font-family: var(--mono); font-size: 13px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.flow-info-list { margin: 4px 0 0; padding-left: 18px; } .flow-info-footnote { margin-top: 24px; }
.tool code { font-family: var(--mono); font-size: .92em; overflow-wrap: anywhere; }
.flow-input-row { display: grid; gap: 4px; align-content: start; min-width: 0; } .flow-input-label { font-size: 14px; font-weight: 600; }
.creator-step-textarea { font-family: var(--mono); font-size: 13px; line-height: 1.5; min-height: 96px; resize: vertical; }
.flow-creator-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 20px; }
.flow-creator-toolbar .flow-route-select { width: auto; flex: 0 1 320px; } .creator-helper-status { flex: 1 1 260px; font-size: 14px; color: var(--muted); }
.tool button { min-height: 36px; padding: 0 12px; border: 1px solid var(--edge); border-radius: var(--radius); background: var(--surface); color: var(--ink); font-size: 14px; }
.creator-json-header, .creator-step-header, .creator-step-actions, .creator-step-title, .creator-helper-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.creator-json-header, .creator-step-header { justify-content: space-between; }
.creator-step-card { padding: 14px 0; border-top: 1px solid var(--line); } .creator-step-card.is-collapsed .creator-step-body { display: none; }
.creator-helper-block { display: grid; gap: 12px; } .creator-helper-note { font-size: 13px; color: var(--muted); margin: 6px 0 4px; }
.flow-creator-panel { min-width: 0; } .flow-empty-note { color: var(--muted); }
.method-mini { font-size: 12px; font-weight: 700; }
.flow-step-path-inline { font-family: var(--mono); font-size: 13px; overflow-wrap: anywhere; }

/* Tables reflow by the room they get, since the same one sits in panes of any width. */
.fields, .drift-rows { container-type: inline-size; }
@container (max-width: 380px) {
  .field { grid-template-columns: minmax(0, 1fr) auto; } .field-note { grid-column: 1 / -1; text-align: left; padding-left: var(--note-indent, calc(var(--depth, 0) * 18px)); }
}
@container (max-width: 480px) {
  .drift-row { grid-template-columns: minmax(0, 1fr) auto auto; } .drift-text { grid-column: 1 / -1; grid-row: 2; }
}
@media (max-width: 900px) {
  .flow-info-grid, .flow-info-subgrid, .flow-creator-grid, .flow-creator-layout, .creator-step-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .pairs { grid-template-columns: minmax(0, 1fr); gap: 0; } .pair-value { margin-bottom: 8px; }
}
`;
