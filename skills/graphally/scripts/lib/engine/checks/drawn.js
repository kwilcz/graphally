// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Checks on what the script drew, as the routed lines are checked: a drawn line or track through
// the page's text, and drawn text (a label, a track's leg label) on top of other text. A form
// drawn by hand is then as safe to build as one of routed boxes.
import { inkOf } from './boxes.js';
import { markRects } from '../connect/page-model.js';

// The points along a path's data, curves sampled, so its runs can be tested against boxes.
function samplesOf(path) {
  const numbers = command => command.slice(1).trim().split(/[\s,]+/).map(Number);
  const points = [];
  let at = null;
  for (const command of path.match(/[MLQCAZ][^MLQCAZ]*/gi) || []) {
    const kind = command[0].toUpperCase(), n = numbers(command);
    if (kind === 'M' || kind === 'L') at = { x: n[0], y: n[1] };
    else if (kind === 'Q' && at) {
      const [cx, cy, x, y] = n, from = at;
      for (let t = 0.125; t <= 1.0001; t += 0.125) {
        const u = 1 - t;
        points.push({ x: u * u * from.x + 2 * u * t * cx + t * t * x, y: u * u * from.y + 2 * u * t * cy + t * t * y });
      }
      at = { x, y };
      continue;
    } else if (kind === 'C' && at) {
      const [ax, ay, bx, by, x, y] = n, from = at;
      for (let t = 0.0625; t <= 1.0001; t += 0.0625) {
        const u = 1 - t;
        points.push({
          x: u ** 3 * from.x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * x,
          y: u ** 3 * from.y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * y,
        });
      }
      at = { x, y };
      continue;
    } else if (kind === 'A') at = { x: n[5], y: n[6] };
    else continue;
    if (at && Number.isFinite(at.x) && Number.isFinite(at.y)) points.push(at);
  }
  return points.filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
}

// A run that passes through a box's ink band by more than 2px.
function cuts([p, q], box) {
  const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 3));
  for (let step = 0; step <= steps; step++) {
    const x = p.x + (q.x - p.x) * step / steps, y = p.y + (q.y - p.y) * step / steps;
    if (x > box.x + 2 && x < box.x + box.w - 2 && y > box.y + 1 && y < box.y + box.h - 1) return true;
  }
  return false;
}

const overlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 2
  && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 2;

const quoted = text => `"${String(text).slice(0, 40)}"`;

export function checkDrawn(figure) {
  const inks = figure.texts.filter(text => !text.turned)
    .map(text => ({ text: text.text, box: { x: text.x, w: text.w, ...inkOf(text) } }));
  // Drawn lines and tracks through the page's text.
  for (const drawing of figure.drawings) {
    if (drawing.kind !== 'path' || drawing.options?.fill) continue;
    const points = samplesOf(drawing.path);
    const runs = points.slice(1).map((point, index) => [points[index], point]);
    const hit = inks.find(ink => runs.some(run => cuts(run, ink.box)));
    if (!hit) continue;
    figure.problems.push({
      rule: 'line-through-text', warn: true, line: drawing.track ? 'a track' : 'a drawn line', text: quoted(hit.text),
      hint: 'the drawn line strikes through the text: move the text clear, or route the line round it (a stop or a point further out)',
    });
  }
  // Drawn text on page text or on other drawn text.
  const drawnTexts = figure.drawings.filter(drawing => drawing.kind === 'text' || drawing.kind === 'label');
  const boxes = markRects(drawnTexts).map((box, index) => ({ box, text: drawnTexts[index].text }));
  boxes.forEach((own, index) => {
    const onPage = inks.find(ink => overlap(own.box, ink.box));
    const onDrawn = boxes.slice(index + 1).find(other => overlap(own.box, other.box));
    const other = onPage || onDrawn;
    if (!other) return;
    figure.problems.push({
      rule: 'text-overlap', warn: true, texts: `${quoted(own.text)} / ${quoted(other.text)}`,
      hint: 'a drawn text sits on another text: move one of them, or give the label another side',
    });
  });
}
