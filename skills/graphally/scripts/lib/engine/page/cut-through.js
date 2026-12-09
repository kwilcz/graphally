// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A figure with no ground of its own (background="none") sits on whatever page shows it: white, or
// one of GitHub's darks, #0d1117 and #212830. What it paints in the ground's colour, --bg, stands
// in for that ground (a label's halo, a line's casing, a ring that keeps a line off a gate), and no
// one colour matches every page. So each such paint is cut through instead: left out of the
// drawing, and made a hole (a mask) in everything painted before it, so the page shows through.
// Labels do not cut each other, as two halos never should; the gaps that move along a line with
// flow cut that line itself, so they keep their paint.
import { openTag, svgElement } from '../svg.js';

const LEAVES = 'path|rect|circle|ellipse|polygon|polyline|line|text';
// A group opening or closing, or a whole drawn element with its content (a text's words).
const TOKEN = new RegExp(`<g\\b([^>]*)>|</g>|<(${LEAVES})\\b([^>]*?)(?:/>|>([\\s\\S]*?)</\\2>)`, 'g');
const TAG = /<(\/?)[\w:-]+[^>]*?(\/?)>/g;
const GROUND = /\b(fill|stroke)(\s*:\s*|=")var\(--bg\)/g;
const groundIn = (attributes, paint) => new RegExp(`\\b${paint}(\\s*:\\s*|=")var\\(--bg\\)`).test(attributes);

// What a hole keeps of a group around it: its place and its motion, so the hole moves with it.
const KEPT = /\s(transform|opacity|visibility|data-anim|data-step)="[^"]*"/g;
const ownGroup = (attributes) => (attributes.match(KEPT) || []).join('');

// The element as a hole: black where it paints the ground, nothing elsewhere, with no id, end
// marks, filter, mask or hooks of its own.
function holeOf(name, attributes, content) {
  const fill = groundIn(attributes, 'fill') ? '#000' : 'none';
  const stroke = groundIn(attributes, 'stroke') ? '#000' : 'none';
  const style = (/\sstyle="([^"]*)"/.exec(attributes)?.[1] || '')
    .split(';')
    .map((rule) => rule.trim())
    .filter((rule) => rule && !/^(fill|stroke)\s*:/.test(rule));
  const rest = attributes
    .replace(/\s(style|id|fill|stroke|marker-(?:start|mid|end)|filter|mask)="[^"]*"/g, '')
    .replace(/\sdata-(?!anim=|step=)[\w-]+="[^"]*"/g, '');
  const paints = [...style, `fill: ${fill}`, `stroke: ${stroke}`].join('; ');
  return `<${name}${rest} style="${paints}">${content || ''}</${name}>`;
}

// A part of the drawing with its ground paints left out, and the holes they make, each in the
// groups it sits in.
function cutsOf(part) {
  const open = [],
    holes = [];
  const shown = part.replace(TOKEN, (match, group, name, attributes, content) => {
    if (match === '</g>') {
      open.pop();
      return match;
    }
    if (group !== undefined) {
      open.push(ownGroup(group));
      return match;
    }
    if (!groundIn(attributes, 'fill') && !groundIn(attributes, 'stroke')) return match;
    if (/\bclass="[^"]*\bg-flow\b/.test(attributes)) return match;
    const around = open.filter(Boolean),
      hole = holeOf(name, attributes, content);
    holes.push(`${around.map((kept) => `<g${kept}>`).join('')}${hole}${'</g>'.repeat(around.length)}`);
    return match.replace(/^<[^>]*>/, (tag) => tag.replace(GROUND, '$1$2none'));
  });
  return { shown, holes };
}

// A layer's parts in painting order: each element at its top, whole, with the text before it.
function partsOf(layer) {
  const parts = [];
  let depth = 0,
    start = 0;
  for (const { 0: tag, 1: closing, 2: closed, index } of layer.matchAll(TAG)) {
    if (closing) depth--;
    else if (!closed) depth++;
    if (depth === 0) {
      parts.push(layer.slice(start, index + tag.length));
      start = index + tag.length;
    }
  }
  return start < layer.length ? [...parts, layer.slice(start)] : parts;
}

// The layers, bottom to top, as one drawing. The drawing is cut into runs, each opening with the
// parts that make holes and going on to the next such part; a run is masked by the holes of every
// run after it. Each run's holes are drawn once, with a reference to the next run's, so a mask
// holds two elements however many holes follow. The labels, on top, are one part.
export function cutThrough(layers, figureId, { width, height }) {
  const parts = layers.flatMap((layer, index) => {
    if (!layer) return [];
    if (index < layers.length - 1) return partsOf(layer).map(cutsOf);
    return [cutsOf(layer)];
  });
  const runs = [];
  for (const { shown, holes } of parts) {
    const run = runs.at(-1);
    if (run && (!holes.length || !run.shown.trim())) {
      run.shown += shown;
      run.holes.push(...holes);
    } else runs.push({ shown, holes: [...holes] });
  }
  const defs = [],
    drawing = runs.map(({ shown }, index) => {
      if (index === runs.length - 1) return shown;
      const id = `${figureId}-cut${index}`,
        next = `#${figureId}-holes${index + 1}`;
      defs.push(
        svgElement(
          'mask',
          { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width, height },
          `${svgElement('rect', { width, height, style: 'fill: #fff' })}${svgElement('use', { href: next })}`,
        ),
      );
      return `${openTag('g', { mask: `url(#${id})` })}${shown}</g>`;
    });
  runs.slice(1).forEach(({ holes }, index) => {
    const after = index + 2 < runs.length ? svgElement('use', { href: `#${figureId}-holes${index + 2}` }) : '';
    defs.push(svgElement('g', { id: `${figureId}-holes${index + 1}` }, `${holes.join('')}${after}`));
  });
  return { drawing: drawing.join('\n'), masks: defs };
}
