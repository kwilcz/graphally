// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// <script type="graphally" before>, kept so that older files render: it runs on the page before it
// is laid out, with root, el(), all(), make() and the layout helpers (layout-helpers.js). A plain
// <script> does the same with the DOM, and calls the same helpers.
import { runAuthorScript } from './run-script.js';
import { layoutHelpers } from './layout-helpers.js';

// A reference that is already a selector, not a bare id.
const SELECTOR = /^[#.[]|[\s>:]/;

function make(tag, attributes = {}, text = '') {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text) element.textContent = text;
  return element;
}

export function runBeforeScripts(root, scripts, problems) {
  const scope = {
    root,
    el: (selector) => root.querySelector(SELECTOR.test(selector) ? selector : `#${CSS.escape(selector)}`),
    all: (selector) => [...root.querySelectorAll(selector)],
    make,
    ...layoutHelpers(root, (problem) => problems.push(problem)),
  };
  for (const code of scripts) runAuthorScript(code, scope, problems, { when: 'before' });
}
