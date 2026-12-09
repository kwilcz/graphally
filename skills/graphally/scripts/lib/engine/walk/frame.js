// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Frames: an element's background, border and shadows, and the box the router and checks see.
import { fmt, svgElement, boxAttributes } from '../svg.js';
import { linearGradient } from '../css/gradient.js';
import { DASH_PATTERN, bordersOf, cornerRadiusOf, boxShadows, insetRings, polygonOf } from '../css/box.js';
import { parseShape, drawShape } from '../shapes/shapes.js';
import { closestName } from '../shared/messages.js';
import { gradientFill, shadowOf } from './paints.js';
import { checkThrowMarker } from '../checks/markers.js';

// The frame the computed style describes. A gradient goes into the defs as it is read.
function frameOf(figure, style, box) {
  const gradient = linearGradient(style.backgroundImage, box);
  const firstStop = gradient && figure.paintOf(gradient.stops[0].color);
  const background = figure.paintOf(style.backgroundColor) || firstStop;
  const frame = {
    background,
    fill: gradient ? gradientFill(figure, gradient) : background,
    shadows: boxShadows(style.boxShadow),
    rings: insetRings(style.boxShadow),
    // A background one can see through (a tint, or none) does not hide what is drawn under it.
    solid: !/^rgba\(|\//.test(style.backgroundColor),
    border: bordersOf(style),
    polygon: polygonOf(style.clipPath, box),
    cornerRadius: cornerRadiusOf(style, box),
  };
  frame.visible = Boolean(
    background || frame.border.drawn || frame.polygon || frame.shadows.length || frame.rings.length,
  );
  return frame;
}

// shape="…": the library's shape, or null; an unknown name is reported with a suggestion.
function shapeOf(figure, element) {
  if (!element.hasAttribute('shape')) return null;
  const shape = parseShape(element.getAttribute('shape'));
  if (!shape.error) return shape;
  const suggestion = closestName(shape.error, shape.options);
  const suggest = suggestion ? { suggest: suggestion } : {};
  figure.problems.push({ rule: 'unknown-shape', shape: shape.error, ...suggest });
  return null;
}

// The colour --marker gives the element's markers, computed (rgb), or null when it sets none.
function markerColorOf(element, style) {
  if (!style.getPropertyValue('--marker').trim()) return null;
  const probe = document.createElement('span');
  probe.style.cssText = 'display: none; color: var(--marker)';
  element.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

// The library draws the element's background and border as its shape, and its markers in the
// colour --marker gives, else the border's.
function drawShapedFrame(figure, shape, frame, box, element, style) {
  const top = frame.border.sides[0],
    markerColor = markerColorOf(element, style);
  figure.out.push(
    ...drawShape(shape, box, {
      fill: frame.background || 'none',
      stroke: top.width ? figure.paintOf(top.color) || 'var(--ink)' : 'none',
      width: top.width,
      dash: DASH_PATTERN[top.style] || '',
      marker: markerColor ? figure.paintOf(markerColor) : null,
    }),
  );
  checkThrowMarker(figure, element, shape, markerColor || (top.width ? top.color : style.color));
  return { round: shape.round, plain: false };
}

// Whether one stroke draws the whole border: its four sides have one width, colour and style.
const isEven = ({ uniform, sides }) =>
  uniform && sides.every((side) => side.color === sides[0].color && side.style === sides[0].style);

// The fill, stroked when all four sides of the border match: a polygon for a clip-path, else a
// rectangle inset by half the border, so that the stroke lies inside the box.
function frameBodyOf(figure, frame, box) {
  const { border, polygon, cornerRadius } = frame,
    top = border.sides[0],
    even = isEven(border);
  const fill = `fill: ${frame.fill || 'none'}`;
  const stroke = {
    style: `${fill}; stroke: ${figure.paintOf(top.color)}`,
    'stroke-width': top.width,
    'stroke-dasharray': DASH_PATTERN[top.style],
  };
  const fillAndStroke = even ? stroke : { style: fill };
  if (polygon) {
    const points = polygon.map((point) => `${fmt(point.x)},${fmt(point.y)}`).join(' ');
    return svgElement('polygon', { points, ...fillAndStroke });
  }
  if (even) {
    const inset = top.width / 2;
    const inner = { x: box.x + inset, y: box.y + inset, w: box.w - top.width, h: box.h - top.width };
    const innerRadius = Math.max(0, cornerRadius - inset);
    return svgElement('rect', { ...boxAttributes(inner), rx: fmt(innerRadius), ...fillAndStroke });
  }
  if (!frame.fill) return null;
  return svgElement('rect', { ...boxAttributes(box), rx: fmt(cornerRadius), ...fillAndStroke });
}

// Borders that differ per side: a line along each side that has one, drawn just inside it.
function sideBordersOf(figure, border, box) {
  const left = box.x,
    top = box.y,
    right = box.x + box.w,
    bottom = box.y + box.h;
  const edges = [
    { from: [left, top], to: [right, top], inward: [0, 1] },
    { from: [right, top], to: [right, bottom], inward: [-1, 0] },
    { from: [left, bottom], to: [right, bottom], inward: [0, -1] },
    { from: [left, top], to: [left, bottom], inward: [1, 0] },
  ];
  return border.sides.flatMap((side, index) => {
    if (!side.width) return [];
    const { from, to, inward } = edges[index];
    const shiftX = (inward[0] * side.width) / 2,
      shiftY = (inward[1] * side.width) / 2;
    return [
      svgElement('line', {
        x1: fmt(from[0] + shiftX),
        y1: fmt(from[1] + shiftY),
        x2: fmt(to[0] + shiftX),
        y2: fmt(to[1] + shiftY),
        style: `stroke: ${figure.paintOf(side.color) || 'var(--ink)'}`,
        'stroke-width': side.width,
        'stroke-dasharray': DASH_PATTERN[side.style],
      }),
    ];
  });
}

// A border of one width whose sides differ in colour (a spinner's ring with one arc in colour, a
// card with one accented side, a triangle made of a box of no size). A side without colour is
// not drawn. With square corners a solid side is the shape CSS gives it, cut at each corner's
// diagonal; with round ones it runs along the middle of the border, from the middle of one
// corner's arc to the middle of the next.
const AROUND = [
  { along: [1, 0], inward: [0, 1] },
  { along: [0, 1], inward: [-1, 0] },
  { along: [-1, 0], inward: [0, -1] },
  { along: [0, -1], inward: [1, 0] },
];
const cornersOf = ({ x, y, w, h }, inset) => [
  [x + inset, y + inset],
  [x + w - inset, y + inset],
  [x + w - inset, y + h - inset],
  [x + inset, y + h - inset],
];
const pointAt = ([x, y]) => `${fmt(x)},${fmt(y)}`;
const moved = ([x, y], [dx, dy], distance) => [x + dx * distance, y + dy * distance];

// One side along the middle of the border, between the corners from and to.
function sideAlong(from, to, { along, inward }, radius) {
  if (!radius) return `M${pointAt(from)} L${pointAt(to)}`;
  const bend = radius * (1 - Math.SQRT1_2),
    arc = `A${fmt(radius)},${fmt(radius)} 0 0 1 `;
  const start = moved(moved(from, along, bend), inward, bend),
    end = moved(moved(to, along, -bend), inward, bend);
  return `M${pointAt(start)} ${arc}${pointAt(moved(from, along, radius))} L${pointAt(moved(to, along, -radius))} ${arc}${pointAt(end)}`;
}

function ringSidesOf(figure, border, box, cornerRadius) {
  const width = border.widths[0],
    radius = Math.max(0, cornerRadius - width / 2);
  const [outer, middle, inner] = [0, width / 2, width].map((inset) => cornersOf(box, inset));
  return border.sides.flatMap((side, index) => {
    const paint = figure.paintOf(side.color),
      next = (index + 1) % 4;
    if (!paint) return [];
    if (!radius && side.style === 'solid') {
      const points = [outer[index], outer[next], inner[next], inner[index]].map(pointAt).join(' ');
      return [svgElement('polygon', { points, style: `fill: ${paint}` })];
    }
    return [
      svgElement('path', {
        d: sideAlong(middle[index], middle[next], AROUND[index], radius),
        style: `fill: none; stroke: ${paint}`,
        'stroke-width': width,
        'stroke-dasharray': DASH_PATTERN[side.style],
      }),
    ];
  });
}

// A shadow that is only a spread (ring-2) is drawn as the box grown by it, under the box. Under
// a box one can see through it would show, where a browser paints no shadow: there it is a band
// of the spread's width around the box.
const isRing = (shadow) => !shadow.x && !shadow.y && !shadow.blur && shadow.spread > 0;
function outerRingOf(figure, ring, box, cornerRadius) {
  const out = ring.spread / 2;
  return svgElement('rect', {
    ...boxAttributes({ x: box.x - out, y: box.y - out, w: box.w + ring.spread, h: box.h + ring.spread }),
    rx: fmt(cornerRadius > 0 ? cornerRadius + out : 0),
    style: `fill: none; stroke: ${figure.paintOf(ring.color) || 'var(--ink)'}`,
    'stroke-width': ring.spread,
  });
}
const shadowUnder = (figure, shadow, frame, box) =>
  isRing(shadow) && !frame.solid
    ? outerRingOf(figure, shadow, box, frame.cornerRadius)
    : shadowOf(figure, shadow, box, frame.cornerRadius);

// An inset ring: a band of the ring's width along the inside of the border, round where the
// border is. Nothing where the box is too small to hold it.
function insetRingOf(figure, ring, frame, box) {
  const [top, right, bottom, left] = frame.border.widths,
    inset = ring.spread / 2;
  const band = {
    x: box.x + left + inset,
    y: box.y + top + inset,
    w: box.w - left - right - ring.spread,
    h: box.h - top - bottom - ring.spread,
  };
  if (band.w <= 0 || band.h <= 0) return [];
  return [
    svgElement('rect', {
      ...boxAttributes(band),
      rx: fmt(Math.max(0, frame.cornerRadius - Math.max(top, left) - inset)),
      style: `fill: none; stroke: ${figure.paintOf(ring.color) || 'var(--ink)'}`,
      'stroke-width': ring.spread,
    }),
  ];
}

// A frame drawn from its parts: shadows, then the body, then the borders that differ per side
// and the rings inside them. A round frame is a circle to the router; a plain one has nothing
// drawn.
function drawBoxFrame(figure, frame, box) {
  const { border, polygon, cornerRadius } = frame;
  if (!polygon) figure.out.push(...frame.shadows.map((shadow) => shadowUnder(figure, shadow, frame, box)));
  const body = frameBodyOf(figure, frame, box);
  if (body) figure.out.push(body);
  if (border.uniform && !isEven(border) && !polygon) figure.out.push(...ringSidesOf(figure, border, box, cornerRadius));
  if (!border.uniform && !polygon) figure.out.push(...sideBordersOf(figure, border, box));
  if (!polygon) figure.out.push(...frame.rings.flatMap((ring) => insetRingOf(figure, ring, frame, box)));
  const circular = cornerRadius >= Math.min(box.w, box.h) / 2 - 0.5 && Math.abs(box.w - box.h) < 2;
  return {
    round: (Boolean(polygon) && polygon.length === 4) || circular,
    plain: !frame.background && !border.drawn && !polygon && !frame.shadows.length && !frame.rings.length,
  };
}

// Draws an element's frame and enters it in the boxes the router and the checks see. An element
// with nothing drawn is entered only when it has an id, for lines to reach it.
// A line connections end on is drawn as buses.js says: in their colour when it has no paint of
// its own, and from its first branch to its last when it has no length of its own.
function trunkFrame(figure, element, style, box) {
  const trunk = figure.trunks?.get(element);
  if (!trunk) return null;
  const frame = frameOf(figure, style, trunk.box);
  if (trunk.colour) Object.assign(frame, { background: trunk.colour, fill: trunk.colour, visible: true });
  return { frame, box: trunk.box };
}

export function drawFrame(figure, element, style, box, parentBox) {
  const trunk = trunkFrame(figure, element, style, box),
    frame = trunk?.frame || frameOf(figure, style, box);
  const shape = shapeOf(figure, element);
  const entry = {
    element,
    box,
    painted: true,
    parent: parentBox,
    background: frame.background,
    ...(trunk ? { trunk: true } : {}),
  };
  let ownBox = null;
  if (shape) ownBox = { ...entry, ...drawShapedFrame(figure, shape, frame, box, element, style) };
  else if (trunk) ownBox = { ...entry, ...drawBoxFrame(figure, frame, trunk.box) };
  else if (frame.visible) ownBox = { ...entry, ...drawBoxFrame(figure, frame, box) };
  else if (element.id) ownBox = { element, box, painted: false, parent: parentBox };
  if (ownBox) figure.boxes.push(ownBox);
  return { frame, ownBox };
}
