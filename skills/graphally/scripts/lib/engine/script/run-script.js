// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Runs an author's script with the given names in scope. An error becomes a problem that names
// the script's line, instead of a broken render.

// The helpers of each kind of script, which the other kind does not have: a name of one that is
// not defined says which script it runs in.
export const BEFORE_CALLS = /^(make|schedule|timeline|sequence|root)$/;
export const BEFORE_HINT =
  'schedule(), timeline() and sequence() place elements before layout: call them in a plain <script>, ' +
  'which builds the page with the DOM (document.querySelector, document.createElement)';
const DRAWING_CALLS = /^(pt|mid|lerp|connect|depend|arrow|curve|line|track|area|draw|gate|text|icon|shape|animate)$/;
const DRAWING_HINT =
  'connect, arrow, text and the other drawing calls run after layout, in <script type="graphally"> without before';

// The hint for a name the script used that its kind of script does not have.
function hintFor(message, when) {
  const name = /^(\w+) is not defined$/.exec(message)?.[1] || '';
  if (when !== 'before' && BEFORE_CALLS.test(name)) return BEFORE_HINT;
  if (when === 'before' && DRAWING_CALLS.test(name)) return DRAWING_HINT;
  return null;
}

export function runAuthorScript(code, scope, problems, details = {}) {
  try {
    // In a block of its own, the script's declarations may reuse a helper's name (const line = …).
    new Function(...Object.keys(scope), `{${code}\n}`)(...Object.values(scope));
  } catch (error) {
    // Function() puts two lines of its own before the script's first.
    const line = String(error.stack || '').match(/<anonymous>:(\d+):\d+/);
    const where = line ? { line: Number(line[1]) - 2 } : {};
    const hint = hintFor(error.message, details.when);
    problems.push({ rule: 'script-error', ...details, message: error.message, ...where, ...(hint ? { hint } : {}) });
  }
}
