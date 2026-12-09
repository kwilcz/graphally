// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Checks on what the script drew, as the routed lines are checked: a drawn line or track through
// the page's text or another drawn line's label, and drawn text (a label, a track's leg label) on
// top of other text. A form
// drawn by hand is then as safe to build as one of routed boxes.
import { inkOf } from './boxes.js';
import { markRects } from '../connect/page-model.js';
import { samplesOf } from '../shared/path-samples.js';

// A run that passes through a box's ink band by more than 2px.
function cuts([p, q], box) {
  const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 3));
  for (let step = 0; step <= steps; step++) {
    const x = p.x + ((q.x - p.x) * step) / steps,
      y = p.y + ((q.y - p.y) * step) / steps;
    if (x > box.x + 2 && x < box.x + box.w - 2 && y > box.y + 1 && y < box.y + box.h - 1) return true;
  }
  return false;
}

const overlap = (a, b) =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 2 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 2;

const quoted = (text) => `"${String(text).slice(0, 40)}"`;

export function checkDrawn(figure) {
  const inks = figure.texts
    .filter((text) => !text.turned && !text.hidden)
    .map((text) => ({ text: text.text, box: { x: text.x, w: text.w, ...inkOf(text) } }));
  const drawnTexts = figure.drawings.filter((drawing) => drawing.kind === 'text' || drawing.kind === 'label');
  const boxes = markRects(drawnTexts).map((box, index) => ({
    box,
    text: drawnTexts[index].text,
    of: drawnTexts[index].of,
  }));
  // Drawn lines and tracks through the page's text, or through another line's label.
  for (const drawing of figure.drawings) {
    // A filled shape is not a line; a line of changing width is one, drawn as a filled ribbon.
    if (drawing.kind !== 'path' || (drawing.options?.fill && !drawing.ribbon)) continue;
    const points = samplesOf(drawing.path);
    const runs = points.slice(1).map((point, index) => [points[index], point]);
    const texts = [...inks, ...boxes.filter((box) => box.of && box.of !== drawing)];
    const hit = texts.find((ink) => runs.some((run) => cuts(run, ink.box)));
    if (!hit) continue;
    figure.problems.push({
      rule: 'line-through-text',
      warn: true,
      line: drawing.form || 'a drawn line',
      text: quoted(hit.text),
      hint: 'the drawn line strikes through the text: move the text clear, or route the line round it (a stop or a point further out)',
    });
  }
  // Drawn text on page text or on other drawn text.
  boxes.forEach((own, index) => {
    const onPage = inks.find((ink) => overlap(own.box, ink.box));
    const onDrawn = boxes.slice(index + 1).find((other) => overlap(own.box, other.box));
    const other = onPage || onDrawn;
    if (!other) return;
    figure.problems.push({
      rule: 'text-overlap',
      warn: true,
      texts: `${quoted(own.text)} / ${quoted(other.text)}`,
      hint: 'a drawn text sits on another text: move one of them, or give the label another side',
    });
  });
}
