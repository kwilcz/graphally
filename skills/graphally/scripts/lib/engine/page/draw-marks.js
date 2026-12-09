// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The script's drawings as SVG: paths, gates, text, icons and shapes, each where the script put
// it; a mark that animates in a group of its own. A drawing with layer: 'back' (an area, unless it
// says otherwise) lies behind the page.
import { anchorOf, baselineOf } from '../shared/text-mark.js';
import { S, T } from '../style.js';
import { fmt, openTag, svgElement, escapeXml } from '../svg.js';
import { toneOf } from '../shared/tokens.js';
import { closestName } from '../shared/messages.js';
import { parseShape, drawShape } from '../shapes/shapes.js';
import { haloAt } from './colors.js';
import { endsOf } from './markers.js';
import { lineEnds, tuckedPath } from './line-ends.js';
import { flowMarks } from './motion.js';
import { samplesOf } from '../shared/path-samples.js';
import { labelTone } from './draw-routes.js';

const FONT = "Inter, 'Segoe UI', system-ui, sans-serif";
// BPMN events and gateways have sizes of their own.
const SHAPE_SIZE = { start: 36, event: 36, end: 36, gateway: 44, cycle: 28 };

const colorOf = (figure, value, fallback) => figure.colorOf(toneOf(value)) || fallback;

// arrow and curve labels: beside the middle of a vertical line, above a horizontal one.
function pathLabel(figure, { ends: [from, to], via, options }, lineColor) {
  const upright = Math.abs(to.x - from.x) < Math.abs(to.y - from.y);
  const x = via.x + (upright ? 7 : 0),
    y = via.y - (upright ? 0 : 9);
  return svgElement(
    'text',
    {
      class: T.edge,
      x: fmt(x),
      y: fmt(y + 4),
      'text-anchor': upright ? 'start' : 'middle',
      style: `${figure.lineLabel.font}fill: ${labelTone(figure, options.labelColor, lineColor)}; ${haloAt(figure.boxes, x, y)}`,
    },
    escapeXml(options.label),
  );
}

// width: 0 draws no outline: a filled shape alone.
function pathMark(figure, drawing, markers, labels) {
  const { options } = drawing,
    color = colorOf(figure, options.color || options.tone, 'var(--ink)');
  const width = options.width === 0 ? 0 : options.width || S.edge.width,
    ends = endsOf(options, false, figure.problems);
  const geometry = lineEnds(ends, width);
  // A path with no run after its start (two boxes overlapping trimmed it away) draws nothing: say so.
  if ((drawing.path.match(/(-?[\d.]+),(-?[\d.]+)/g) || []).length < 2) {
    figure.problems.push({
      rule: 'path-empty',
      warn: true,
      item: options.label || 'a drawn path',
      hint: 'the path has a start and nothing after it, so nothing is drawn: check the points it was given',
    });
    return [];
  }
  // cap and join: round, butt or square; casing: a rim of the ground colour (casingColor) either
  // side of the line, so a line that crosses another, or a text, stays distinct. The rim stops
  // where the line stops, and short of an arrowhead, so it cuts nothing the line ends on.
  const d = tuckedPath(drawing.path, geometry);
  const ends2 = { 'stroke-linecap': options.cap || null, 'stroke-linejoin': options.join || null };
  const rim = Number(options.casing) || 0;
  const shortOf = (kind, end) => ({ size: end.size, tuck: rim + (kind === 'none' ? 0 : end.size + width / 2) });
  const casing =
    rim && width
      ? [
          svgElement('path', {
            d: tuckedPath(drawing.path, {
              start: shortOf(ends.tail, geometry.start),
              end: shortOf(ends.head, geometry.end),
            }),
            style: `fill: none; stroke: ${colorOf(figure, options.casingColor, 'var(--bg)')}`,
            'stroke-width': width + 2 * rim,
            ...ends2,
          }),
        ]
      : [];
  const path = svgElement('path', {
    d,
    style: `fill: ${colorOf(figure, options.fill, 'none')}; stroke: ${width ? color : 'none'}`,
    'stroke-width': width,
    ...ends2,
    ...markers.endAttributes(ends, color, geometry),
    // A thick track's dashes grow with it.
    ...(drawing.track && options.dashed ? { 'stroke-dasharray': `${fmt(width * 1.6)} ${fmt(width * 1.4)}` } : {}),
  });
  if (options.label && drawing.via) labels.push(pathLabel(figure, drawing, color));
  // flow: gaps that move along the line and a dot that travels it, as on a routed line; a line
  // that swells flows along its middle.
  const course = drawing.centre || d,
    along = samplesOf(course);
  const flow =
    options.flow && along.length > 1 ? [flowMarks(figure, course, along, color, 0, drawing.ribbon ? 6 : width)] : [];
  return [...casing, path, ...flow];
}

function gateMark(figure, { at: { x, y }, label, options }) {
  const half = (options.size || 30) / 2;
  const fill = colorOf(figure, options.fill || options.tone || 'rust', 'var(--rust)');
  const corners = [
    [x, y - half],
    [x + half, y],
    [x, y + half],
    [x - half, y],
  ];
  const gate = svgElement('polygon', {
    points: corners.map(([cornerX, cornerY]) => `${fmt(cornerX)},${fmt(cornerY)}`).join(' '),
    style: `fill: ${fill}; stroke: var(--card)`,
    'stroke-width': 2,
  });
  if (!label) return [gate];
  return [
    gate,
    svgElement(
      'text',
      {
        x: fmt(x),
        y: fmt(y + 4),
        'text-anchor': 'middle',
        style: `font: 700 11px ${FONT}; fill: var(--card)`,
      },
      escapeXml(label),
    ),
  ];
}

// As SVG's <text>: the baseline on the point and the words starting there; anchor and baseline:
// 'middle' move them (shared/text-mark.js). halo: a rim of the colour under the text, as edge
// labels have. font: a family the diagram loads. rotate: degrees clockwise about the point, so a
// name can run along an upright bar (-90 reads bottom to top).
function textMark(figure, { at, text, options }) {
  const size = options.size || 12,
    color = colorOf(figure, options.color || options.tone, 'var(--ink)');
  const halo = options.halo ? `; ${haloAt(figure.boxes, at.x, at.y)}` : '';
  const family = options.font ? `'${String(options.font).replace(/['";]/g, '')}', ${FONT}` : FONT;
  const font = `${options.italic ? 'italic ' : ''}${options.weight || 400} ${size}px ${family}`;
  const turn = Number(options.rotate) || 0;
  return [
    svgElement(
      'text',
      {
        x: fmt(at.x),
        y: fmt(baselineOf(at, options)),
        'text-anchor': anchorOf(options),
        ...(turn ? { transform: `rotate(${fmt(turn)} ${fmt(at.x)} ${fmt(at.y)})` } : {}),
        style: `font: ${font}; fill: ${color}${halo}`,
      },
      escapeXml(text),
    ),
  ];
}

// color paints a line icon (ph:…), which draws in the current colour: the theme's ink unless
// given, so it turns light with the dark theme rather than staying the SVG's default black.
function iconMark(figure, { at, symbol, options }) {
  const size = options.size || 24,
    color = (options.color && colorOf(figure, options.color, null)) || 'var(--ink)';
  return [
    svgElement('use', {
      href: `#${symbol}`,
      x: fmt(at.x - size / 2),
      y: fmt(at.y - size / 2),
      width: size,
      height: size,
      style: `color: ${color}`,
    }),
  ];
}

// The same library as shape="…". An unknown shape is a problem, and nothing is drawn.
function shapeMark(figure, { shape, at, options }) {
  const spec = parseShape(shape);
  if (spec.error) {
    const suggestion = closestName(spec.error, spec.options);
    figure.problems.push({
      rule: 'unknown-shape',
      shape: spec.error,
      ...(suggestion ? { suggest: suggestion } : {}),
    });
    return null;
  }
  const size = options.size || (SHAPE_SIZE[spec.base] ?? 24);
  const w = options.w || size,
    h = options.h || (options.w ? w : size);
  return drawShape(
    spec,
    { x: at.x - w / 2, y: at.y - h / 2, w, h },
    {
      fill: colorOf(figure, options.fill || 'card', null),
      stroke: colorOf(figure, options.stroke || options.color, 'var(--ink)'),
      width: options.width || (spec.base === 'end' ? 3 : 1.5),
      dash: options.dashed ? '5 4' : '',
      marker: options.marker ? colorOf(figure, options.marker, null) : null,
    },
  );
}

// A track's leg label: in the lines' label type, its colour as labelColor says, on a halo.
function legLabel(figure, { at, text, anchor, options }) {
  const lineColor = colorOf(figure, options.lineColor, 'var(--ink)');
  return svgElement(
    'text',
    {
      class: T.edge,
      x: fmt(at.x),
      y: fmt(at.y + 4),
      'text-anchor': anchor,
      style: `${figure.lineLabel.font}fill: ${labelTone(figure, options.labelColor, lineColor)}; ${haloAt(figure.boxes, at.x, at.y)}`,
    },
    escapeXml(text),
  );
}

function markOf(figure, drawing, markers, labels) {
  if (drawing.kind === 'path') return pathMark(figure, drawing, markers, labels);
  if (drawing.kind === 'gate') return gateMark(figure, drawing);
  if (drawing.kind === 'text') return textMark(figure, drawing);
  if (drawing.kind === 'icon') return iconMark(figure, drawing);
  if (drawing.kind === 'shape') return shapeMark(figure, drawing);
  return [];
}

export function drawMarks(figure, markers) {
  const back = [],
    marks = [],
    labels = [];
  for (const drawing of figure.drawings) {
    if (drawing.kind === 'label') {
      labels.push(legLabel(figure, drawing));
      continue;
    }
    const mark = markOf(figure, drawing, markers, labels);
    if (!mark) continue;
    const layer = drawing.options?.layer === 'back' ? back : marks;
    if (drawing.animation == null) layer.push(...mark);
    else layer.push(openTag('g', { 'data-anim': drawing.animation }), ...mark, '</g>');
  }
  return { back, marks, labels };
}
