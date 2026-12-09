// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The file's page scripts, run as a browser runs them when it opens the file. The CLI reads the
// file as text, where no script runs, so the page is built again here, node by node in the order
// the parser reads it, and each plain <script> runs in its turn: once, in the document, with the
// page as far as it has been read, document.currentScript and document.write. Module scripts
// follow, then DOMContentLoaded and load, as in a browser. The viewer's own <script> is left
// out: the CLI draws in its place, and gives the scripts schedule(), timeline() and sequence()
// as the viewer does. What the scripts leave in the body is the file to draw.
import { isModuleScript, isPageScript, pageScriptProblem } from './engine/script/page-script.js';
import { installLayoutHelpers } from './engine/script/layout-helpers.js';

const VIEWER = /graphally(?:\.min)?\.js(?:[?#].*)?$/;
const isViewer = (script) => VIEWER.test(script.getAttribute('src') || '');
const runs = (node) => isPageScript(node) && !isViewer(node);
const holdsScript = (node) => node.nodeType === 1 && [...node.querySelectorAll('script')].some(runs);

// A <script> of the document's own with the attributes and text of the one read: the copy the
// fragment parser made is marked as already run.
function liveScript(source) {
  const script = document.createElementNS(source.namespaceURI, 'script');
  for (const { name, value } of source.attributes) script.setAttribute(name, value);
  script.textContent = source.textContent;
  return script;
}

// A script from a file has run, or failed to load, when its event comes.
const settled = (script) =>
  new Promise((resolve) => {
    script.onload = script.onerror = (event) => resolve(event.type === 'load');
  });

// A diagram's <style> is the diagram's: switched off on the page, as the viewer does.
function muteStyles(node) {
  if (node.nodeType !== 1) return;
  for (const style of node.matches('style') ? [node] : node.querySelectorAll('style')) {
    if (style.sheet && style.closest('diagram')) style.sheet.disabled = true;
  }
}

class PageBuild {
  constructor() {
    this.written = [];
    this.modules = [];
    this.failures = [];
  }

  // Each child of source added to parent; a page script runs before what follows it is read.
  async add(source, parent) {
    for (const node of [...source.childNodes]) {
      if (runs(node)) await this.run(node, parent);
      else if (holdsScript(node)) await this.add(node, parent.appendChild(node.cloneNode(false)));
      else muteStyles(parent.appendChild(node.cloneNode(true)));
    }
  }

  // An inline script runs as it joins the page; one from a file, when it has loaded. A module
  // waits for the whole page.
  async run(source, parent) {
    const script = liveScript(source);
    if (isModuleScript(source)) {
      this.modules.push(script);
      parent.appendChild(source.cloneNode(true));
      return;
    }
    script.async = false;
    const loaded = script.hasAttribute('src') ? settled(script) : true;
    parent.appendChild(script);
    if (!(await loaded)) this.fail(script, `the script ${script.getAttribute('src')} did not load`);
    await this.addWritten(parent);
  }

  // What the script wrote with document.write follows it, parsed where it stands.
  async addWritten(parent) {
    if (!this.written.length) return;
    const holder = parent.cloneNode(false);
    holder.innerHTML = this.written.splice(0).join('');
    await this.add(holder, parent);
  }

  // Modules run in order once the page is whole; one more after them tells when they are done.
  async runModules() {
    if (!this.modules.length) return;
    const last = Object.assign(document.createElement('script'), { type: 'module' });
    last.textContent = "dispatchEvent(new Event('graphally-modules'))";
    const done = new Promise((resolve) => addEventListener('graphally-modules', resolve, { once: true }));
    for (const script of [...this.modules, last]) {
      script.async = false;
      document.head.appendChild(script);
    }
    await done;
  }

  fail(script, error, line) {
    this.failures.push({ script, problem: pageScriptProblem(error, line) });
  }
}

// The document as a page being read, for the scripts: a base address (the file's own, so its
// relative addresses resolve), document.write collected, readyState, and the layout helpers,
// whose problems go with the element they are about. Returns what undoes it.
function asLoadingPage(build, base) {
  const baseElement = document.head.appendChild(Object.assign(document.createElement('base'), { href: base }));
  const hidden = document.head.appendChild(document.createElement('style'));
  hidden.textContent = 'diagram { display: none; }';
  const page = { state: 'loading' };
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => page.state });
  document.write = document.writeln = (...text) => build.written.push(...text);
  const onError = (event) => {
    build.fail(document.currentScript, event.error ?? event.message, event.lineno);
    event.preventDefault();
  };
  addEventListener('error', onError);
  const removeHelpers = installLayoutHelpers((problem, element) =>
    build.failures.push({ script: element || document.currentScript, problem }),
  );
  page.restore = () => {
    removeHelpers();
    removeEventListener('error', onError);
    for (const name of ['readyState', 'write', 'writeln']) delete document[name];
    baseElement.remove();
    hidden.remove();
  };
  return page;
}

// The parsed file (host) with its page scripts run: host then holds the page they left. A file
// without a page script is left as parsed. Returns the scripts' errors, each with its script.
export async function runPageScripts(host, base) {
  if (!holdsScript(host)) return [];
  const build = new PageBuild(),
    page = asLoadingPage(build, base);
  const before = new Set([...document.head.childNodes, ...document.body.childNodes]);
  const added = (parent) => [...parent.childNodes].filter((node) => !before.has(node));
  try {
    await build.add(host, document.body);
    page.state = 'interactive';
    await build.runModules();
    document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
    page.state = 'complete';
    dispatchEvent(new Event('load'));
  } finally {
    page.restore();
    host.replaceChildren(...added(document.body));
    for (const node of added(document.head)) node.remove();
  }
  return build.failures;
}

// The problems of the page scripts that are a diagram's: those of the scripts in it and of the
// helpers called on its elements, and for the file's first diagram also those of scripts
// outside any diagram and of listeners.
export function pageProblemsOf(failures, diagram, first) {
  return failures
    .filter(({ script }) => (script?.closest('diagram') ?? first) === diagram)
    .map(({ problem }) => problem);
}
