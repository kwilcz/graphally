// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// One file, compiled in a page: each of its diagrams written as SVG (and PNG), and reported.
import fs from 'node:fs';
import path from 'node:path';
import { reportDiagram } from './report.mjs';

const RESULTS =
  'window.__results.map(({ id, svg, width, height, problems, stats, snapshot }) =>' +
  ' ({ id, svg, width, height, problems, stats, snapshot }))';

function pageUrl({ origin }, job, options) {
  const query = new URLSearchParams({
    src: `${origin}/src/${job.index}/${encodeURIComponent(path.basename(job.file))}`,
    source: job.source,
    theme: options.dark ? 'dark' : '',
    inline: options.inline ? '1' : '',
    debug: options.debug ? '1' : '',
    prev: options.recompute ? '' : `/previous/${job.index}.json`,
  });
  return `${origin}/scripts/lib/harness.html?${query}`;
}

// Compiled at scale 1 whatever the PNG's scale: text metrics differ at 2x, and the SVG must not.
async function compileFile(page, job, { options, server }) {
  await page.viewport(1400, 900, 1);
  // Compiled where motion is allowed, as most readers see it: a diagram's own CSS may switch its
  // animations off for a reader who asked for none, and the figure must keep them.
  await page.motion(true);
  await page.goto(pageUrl(server, job, options));
  await page.ready();
  await page.motion(false);
  const error = await page.evaluate('window.__error || null');
  if (error || page.errors.length) throw new Error(error || page.errors.join('; '));
  const results = await page.evaluate(RESULTS);
  if (options.debug) job.out.push(JSON.stringify(await page.evaluate('window.__debug || null')));
  return results;
}

// The dark copy: the same layout, the dark tokens.
const UNTHEMED_ROOT = /^<svg ([^>]*?)class="graphally"(?! data-theme)/;
const darkCopy = (svg) => svg.replace(UNTHEMED_ROOT, '<svg $1class="graphally" data-theme="dark"');

// The page goes dark too: the dark tokens apply to the whole page, the figure's halos included.
async function captureDark(page, selector, file, box, fast) {
  await page.evaluate(
    `${selector}.setAttribute('data-theme', 'dark');` + " document.documentElement.dataset.theme = 'dark'",
  );
  fs.writeFileSync(file, await page.screenshot(box, { fast }));
  await page.evaluate(`${selector}.removeAttribute('data-theme'); delete document.documentElement.dataset.theme`);
}

// The expression for where the element the selector finds sits on the page, scrolling included.
const pageBoxExpression = (selector) =>
  `(() => { const b = ${selector}.getBoundingClientRect();` +
  ' return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height }; })()';

// SMIL (<animate>, <animateMotion>) keeps one clock for each <svg>, an inline one included.
const SMIL = `const clocks = (figure) => [figure, ...figure.querySelectorAll('svg')];
  const smilIn = (figure) => figure.querySelectorAll('animate, animateTransform, animateMotion, set').length;
  const holdSmil = (figure, ms) => clocks(figure).forEach(svg => { svg.pauseAnimations(); svg.setCurrentTime(ms / 1000); });`;

// The still figure holds SMIL animation at its start, so a PNG is the same on every render.
const holdStill = (selector) => `(() => {
  ${SMIL}
  if (smilIn(${selector})) holdSmil(${selector}, 0);
})()`;

// --frames 600,1800: the moving figure as it stands that many ms after it is shown, one PNG each
// (<name>-600ms.png), every animation paused at that time, so the motion can be checked by eye.
const pauseAt = (selector, ms) => `(async () => {
  ${SMIL}
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const figure = ${selector}, smil = smilIn(figure);
  let moving = [];
  // The motion styles apply once the page allows motion: a few frames at most.
  for (let tries = 0; tries < 10 && !moving.length; tries++) {
    await frame();
    moving = figure.getAnimations({ subtree: true });
  }
  moving.forEach(animation => { animation.pause(); animation.currentTime = ${ms}; });
  if (smil) holdSmil(figure, ${ms});
  await frame();
  return moving.length + smil;
})()`;

async function writeFrames(page, job, frames, selector, box, name, fast) {
  await page.motion(true);
  const written = [];
  for (const ms of frames) {
    if (!(await page.evaluate(pauseAt(selector, ms)))) break;
    const file = path.join(job.outDir, `${name}-${ms}ms.png`);
    fs.writeFileSync(file, await page.screenshot(box, { fast }));
    written.push(file);
  }
  await page.motion(false);
  return written;
}

// Previews are encoded for speed; --png2x is for publishing, encoded small. A later diagram of the
// file sits below the first: the window grows to hold it, so the capture stays inside the window.
async function writePngs(page, job, { scale, dark, options }, result, index, name) {
  const fast = scale <= 1,
    selector = `document.querySelectorAll('.out svg')[${index}]`;
  const width = Math.max(800, result.width),
    height = Math.max(600, result.height);
  await page.viewport(width, height, scale);
  const box = await page.evaluate(pageBoxExpression(selector));
  if (box.y + box.height > height) await page.viewport(width, box.y + box.height, scale);
  // A figure with no background of its own (background="none") is captured on no ground at all.
  const bare = !result.svg.includes('class="g-bg"');
  if (bare) await page.transparentGround(true);
  const png = path.join(job.outDir, `${name}.png`);
  await page.evaluate(holdStill(selector));
  fs.writeFileSync(png, await page.screenshot(box, { fast }));
  if (dark) await captureDark(page, selector, path.join(job.outDir, `${name}-dark.png`), box, fast);
  const frames = options.frames?.length ? await writeFrames(page, job, options.frames, selector, box, name, fast) : [];
  if (bare) await page.transparentGround(false);
  if (options.frames?.length && !frames.length) job.out.push(`  note: --frames: ${name} has no motion to capture`);
  return png;
}

// --themes: the dark copy beside it (<name>-dark.svg).
async function writeDiagram(page, job, context, result, index, name) {
  const svg = path.join(job.outDir, `${name}.svg`),
    darkSvg = path.join(job.outDir, `${name}-dark.svg`);
  const { dark, options } = context;
  fs.writeFileSync(svg, `${result.svg}\n`);
  if (dark) fs.writeFileSync(darkSvg, `${darkCopy(result.svg)}\n`);
  const wantsPng = options.png || options.png1x || options.png2x || options.frames?.length;
  const png = wantsPng ? await writePngs(page, job, context, result, index, name) : null;
  const { id, width, height, problems, stats } = result;
  return { id, svg, ...(dark ? { darkSvg } : {}), ...(png ? { png } : {}), width, height, problems, stats };
}

// The k-th diagram with an id gets the k-th previous layout with it (as run.js does).
function previousFor(job, id, taken) {
  const k = taken.get(id) || 0;
  taken.set(id, k + 1);
  return job.previous.filter((layout) => (layout.id || '') === id)[k];
}

export async function renderFile(page, job, context) {
  const results = await compileFile(page, job, context),
    taken = new Map();
  for (const [index, result] of results.entries()) {
    const previous = previousFor(job, result.id || '', taken);
    const name = results.length === 1 ? job.base : `${job.base}.${result.id || index + 1}`;
    const diagram = await writeDiagram(page, job, context, result, index, name);
    job.diagrams.push(diagram);
    reportDiagram(job, result, diagram.svg, previous, context.options);
  }
}
