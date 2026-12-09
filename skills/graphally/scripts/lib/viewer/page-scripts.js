// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A plain <script> in a diagram is the page's own: the browser runs it as it reads the file,
// before the viewer draws anything, with schedule(), timeline() and sequence() as globals of the
// page. The viewer draws once such scripts have built the page, and keeps what they throw, and
// what the helpers report, for their diagram, to show under its figure as any problem is.
import { isPageScript, pageScriptProblem } from '../engine/script/page-script.js';
import { installLayoutHelpers } from '../engine/script/layout-helpers.js';

const failures = new WeakMap();

export const pageScriptProblemsOf = (diagram) => failures.get(diagram) || [];
const add = (diagram, problem) => failures.set(diagram, [...pageScriptProblemsOf(diagram), problem]);

// An error thrown while a script of a diagram runs, or a script of a diagram that did not load.
function keep(event) {
  const failed = event.target?.localName === 'script' ? event.target : document.currentScript,
    diagram = failed?.closest?.('diagram');
  if (!diagram) return;
  const problem =
    event instanceof ErrorEvent
      ? pageScriptProblem(event.error ?? event.message, event.lineno)
      : pageScriptProblem(`the script ${failed.getAttribute('src')} did not load`);
  add(diagram, problem);
}

// A helper's problem, for the diagram that holds the element it is about.
function keepHelperProblem(problem, element) {
  const diagram = (element || document.currentScript)?.closest?.('diagram');
  if (diagram) add(diagram, problem);
}

export function watchPageScripts() {
  addEventListener('error', keep, true);
  installLayoutHelpers(keepHelperProblem);
}

// Calls render once the page stands: after the listeners its scripts set for DOMContentLoaded
// and, where a diagram has a script of its own, for load.
export function whenPageBuilt(render) {
  const later = () => setTimeout(render);
  const parsed = () => {
    const scripted = [...document.querySelectorAll('diagram script')].some(isPageScript);
    if (scripted && document.readyState !== 'complete') addEventListener('load', later, { once: true });
    else later();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', parsed, { once: true });
  else parsed();
}
