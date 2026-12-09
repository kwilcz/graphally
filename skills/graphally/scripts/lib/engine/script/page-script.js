// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A page script: a <script> a browser runs by itself (no type, a JavaScript type, or a module),
// as opposed to graphally's own (type="graphally") and to data (application/json). It builds the
// diagram with the DOM before the page is laid out, calling schedule(), timeline() and sequence()
// where it needs them (layout-helpers.js), and belongs to whoever opens the file: the browser
// runs it once as it parses the file, and the CLI, which reads the file as text, runs it the same
// way (page-scripts.js). The engine never runs one, so none runs twice, however often a diagram
// is drawn again.

const typeOf = (script) => (script.getAttribute('type') || '').trim().toLowerCase();

export const isModuleScript = (script) => typeOf(script) === 'module';

export const isPageScript = (node) =>
  node.localName === 'script' && (!typeOf(node) || /javascript|ecmascript|^module$/.test(typeOf(node)));

// The calls of <script type="graphally">, which a page script does not have.
const DRAWING_CALLS = /^(pt|mid|lerp|connect|depend|arrow|curve|line|track|area|draw|gate|text|icon|shape|animate)$/;
const DRAWING_HINT = 'a plain <script> builds the page with the DOM; this call belongs in <script type="graphally">';
// The names of the older before-script, which the DOM has under its own.
const OLD_CALLS = /^(el|all|make|root)$/;
const OLD_HINT =
  "a plain <script> uses the DOM: document.querySelector('#id') for el(), " +
  "document.createElement('div') for make(), document.querySelector('diagram') for root";

// An error thrown by a page script, as a problem. line counts from the <script> tag when the CLI
// ran it, and from the top of the file in a browser.
export function pageScriptProblem(error, line) {
  const message = String(error?.message ?? error).replace(
      /^(Uncaught (\w*Error: )?|Failed to execute 'appendChild' on 'Node': )/,
      '',
    ),
    undefinedName = /^(\w+) is not defined$/.exec(message)?.[1] || '';
  const hint = DRAWING_CALLS.test(undefinedName) ? DRAWING_HINT : OLD_CALLS.test(undefinedName) ? OLD_HINT : null;
  return {
    rule: 'script-error',
    message,
    ...(line ? { line } : {}),
    ...(hint ? { hint } : {}),
  };
}
