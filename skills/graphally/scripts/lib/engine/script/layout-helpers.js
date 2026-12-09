// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// schedule(), timeline() and sequence(): the placing an author should not do by hand, called
// before layout by the page's own plain <script> (a global of the page, page-scripts.js and the
// viewer), and in the older <script type="graphally" before> (before-script.js). Each works on the
// page as written; a container is an element or a selector. What one reports is reported with
// the diagram that holds what it was given: report(problem, element).
import { schedule } from '../time/schedule.js';
import { timeline } from '../time/timeline.js';
import { sequence } from '../sequence/sequence.js';

export const DATED = '[data-start], [data-after], [data-at], [data-end]';
export const HELPERS = ['schedule', 'timeline', 'sequence'];

// The helpers, looking selectors up in scope (the diagram's page, or the document).
export function layoutHelpers(scope, report) {
  const elementOf = (reference) => (typeof reference === 'string' ? scope.querySelector(reference) : reference);
  // A call with its problems collected, then reported with the element they are about.
  const reported = (element, call) => {
    const problems = [],
      result = call(problems);
    for (const problem of problems) report(problem, element);
    return result;
  };
  return {
    schedule: (selector = DATED) => {
      const elements = typeof selector === 'string' ? [...scope.querySelectorAll(selector)] : [].concat(selector);
      return reported(elements[0], (problems) => schedule(elements, scope, problems));
    },
    timeline: (box, options) => {
      const element = elementOf(box);
      return reported(element, (problems) => timeline(element, options, problems));
    },
    sequence: (box, options) => {
      const element = elementOf(box);
      return reported(element, (problems) => sequence(element, options, problems));
    },
  };
}

// The helpers as globals of the page, for its plain scripts; returns what takes them away. A
// script that defines a name of its own keeps it.
export function installLayoutHelpers(report) {
  const helpers = layoutHelpers(document, report),
    added = HELPERS.filter((name) => !(name in globalThis));
  for (const name of added) globalThis[name] = helpers[name];
  return () => added.forEach((name) => globalThis[name] === helpers[name] && delete globalThis[name]);
}
