// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A line in the page: an element with an id that is thin one way (2px wide and as tall as the
// rows it spans, or the reverse: a bus across a network) is a line, not a box, when a connection
// ends on it. The author places it with the layout, and it is drawn as styled. A box joined to it
// meets it square, at the foot of the box's middle (a figure's icon) on it, ending in a dot there;
// a connection from it to a box runs on from its nearer end, straight on into a box in line with
// it, else turning to the box's side, and takes the line's colour and width unless it has its own.
// Laid out by rule, not routed: such a route is marked placed, and other lines keep off it.
import { endSize, lineWidth } from '../page/line-ends.js';
import { figureIcon } from '../page/line-up.js';
import { toneOf } from '../shared/tokens.js';
import { lengthSetter } from '../checks/boxes.js';

const THIN = 6; // a line is at most this thick
const LONG = 24; // and at least this long, and four times its thickness
const CLEAR = 2; // a branch meets the line at least this far from its ends
const DOT_IN = 0.35; // a dot end's middle sits this share of its size before the line's end (markers.js)
const ICON_GAP = 4; // a branch starts this far from a figure's icon

const styleOf = (element) => getComputedStyle(element);

// A box with the parts it shows outside it (a figure's words wider than its box).
export function extentOf(rect) {
  const all = [rect, ...(rect.parts || [])];
  const x = Math.min(...all.map((r) => r.x)),
    y = Math.min(...all.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...all.map((r) => r.x + r.w)) - x,
    h: Math.max(...all.map((r) => r.y + r.h)) - y,
  };
}

// Overlap of two boxes, by more than a pixel each way.
const overlaps = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;

// Points with one end (the last, else the first) moved on by length along its run.
function runOn(points, atEnd, length) {
  const out = points.map((point) => ({ ...point }));
  const [end, before] = atEnd ? [out.length - 1, out.length - 2] : [0, 1];
  const dx = Math.sign(out[end].x - out[before].x),
    dy = Math.sign(out[end].y - out[before].y);
  out[end] = { x: out[end].x + dx * length, y: out[end].y + dy * length };
  return out;
}

// The first box a piece runs through.
function blockerOf(points, boxes) {
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1],
      b = points[index];
    const run = {
      x: Math.min(a.x, b.x) - 1,
      y: Math.min(a.y, b.y) - 1,
      w: Math.abs(a.x - b.x) + 2,
      h: Math.abs(a.y - b.y) + 2,
    };
    const hit = boxes.find((box) => overlaps(run, box));
    if (hit) return hit;
  }
  return null;
}

// An element's box as a line: the axis it runs along, where it runs across, and its two ends.
function lineOf(box) {
  const upright = box.h >= box.w;
  const [thick, long] = upright ? [box.w, box.h] : [box.h, box.w];
  if (thick > THIN || long < LONG || long < 4 * Math.max(thick, 1)) return null;
  return upright
    ? { along: 'y', across: 'x', at: box.x + box.w / 2, lo: box.y, hi: box.y + box.h, thick }
    : { along: 'x', across: 'y', at: box.y + box.h / 2, lo: box.x, hi: box.x + box.w, thick };
}

// The elements connections end on that are lines, each with its line.
export function busesOf(figure, calls) {
  const buses = new Map();
  for (const element of calls.flatMap((call) => [call.from, call.to])) {
    if (!element?.id || buses.has(element)) continue;
    const line = lineOf(figure.boxOf(element));
    if (line) buses.set(element, line);
  }
  return buses;
}

// The colour a line is drawn in: its fill, else its border's.
function colourOf(element) {
  const style = styleOf(element),
    clear = (colour) => !colour || /rgba\(.*,\s*0\)$|transparent/.test(colour);
  if (!clear(style.backgroundColor)) return style.backgroundColor;
  const side = ['Left', 'Top', 'Right', 'Bottom'].find(
    (name) => style[`border${name}Style`] !== 'none' && parseFloat(style[`border${name}Width`]) > 0,
  );
  return side ? style[`border${side}Color`] : null;
}

// A point with its two coordinates named by axis.
const at = (line, along, across) => ({ [line.along]: along, [line.across]: across });

// The route of one connection between a box and a line, from its from end to its to end, or a
// problem where there is none: the points, the run its label goes on, and the dot at the line.
function layOut(line, rect, anchor, toLine) {
  const { along, across } = line;
  const [start, size] = along === 'y' ? ['y', 'h'] : ['x', 'w'];
  const [crossStart, crossSize] = along === 'y' ? ['x', 'w'] : ['y', 'h'];
  const before = rect[crossStart] + rect[crossSize] <= line.at - 1,
    after = rect[crossStart] >= line.at + 1;
  const lo = Math.max(line.lo + CLEAR, rect[start]),
    hi = Math.min(line.hi - CLEAR, rect[start] + rect[size]);
  // Beside the line: a branch square to it, from the box's side facing it.
  if ((before || after) && hi > lo) {
    const foot = Math.min(hi, Math.max(lo, anchor.along));
    const fromBox = before ? anchor.reach.after : anchor.reach.before;
    const points = [at(line, foot, fromBox), at(line, foot, line.at)];
    return { points: toLine ? points : points.reverse(), dot: true, side: before ? 'after' : 'before' };
  }
  // Past one of its ends: on from that end, straight into a box across it, else turning to its side.
  const past = rect[start] >= line.hi - 1 ? 1 : rect[start] + rect[size] <= line.lo + 1 ? -1 : 0;
  if (!past) return null;
  const end = past > 0 ? line.hi : line.lo,
    near = past > 0 ? rect[start] : rect[start] + rect[size];
  const inLine = line.at >= rect[crossStart] + 4 && line.at <= rect[crossStart] + rect[crossSize] - 4;
  const points = inLine
    ? [at(line, end, line.at), at(line, near, line.at)]
    : [
        at(line, end, line.at),
        at(line, anchor.along, line.at),
        at(line, anchor.along, after ? rect[crossStart] : rect[crossStart] + rect[crossSize]),
      ];
  return { points: toLine ? points.reverse() : points, dot: false };
}

// Where a box is met: the middle across the line's axis, or a figure's icon (its middle, and its
// sides, so that a branch starts beside the icon rather than at the edge of the figure's box).
function anchorOf(figure, element, rect, line) {
  const icon = line.along === 'y' ? figureIcon(element) : null,
    box = icon ? figure.boxOf(icon) : null;
  if (box && box.h > 0) {
    return {
      along: box.y + box.h / 2,
      reach: { before: box.x - ICON_GAP, after: box.x + box.w + ICON_GAP },
    };
  }
  const [start, size, crossStart, crossSize] = line.along === 'y' ? ['y', 'h', 'x', 'w'] : ['x', 'w', 'y', 'h'];
  return {
    along: rect[start] + rect[size] / 2,
    reach: { before: rect[crossStart], after: rect[crossStart] + rect[crossSize] },
  };
}

// The connections that end on a line, laid out: one route each (as route.js makes them), on the
// tree of their line. parts: [{ call, edge }] with the line at one end. boxes: every box with its
// key, which a branch must not run through.
export function routeBuses(figure, buses, parts, boxes) {
  const routes = [];
  for (const { call, edge } of parts) {
    const toLine = buses.has(call.to),
      bus = toLine ? call.to : call.from,
      element = toLine ? call.from : call.to;
    const line = buses.get(bus),
      key = toLine ? edge.from : edge.to;
    if (buses.has(element)) {
      figure.problems.push({
        rule: 'bus',
        line: edge.key,
        hint: 'a connection joins a box to a line, not two lines: join each line to the boxes, or draw one line',
      });
      continue;
    }
    const rect = extentOf(figure.boxOf(element)),
      laid = layOut(line, rect, anchorOf(figure, element, rect, line), toLine);
    if (!laid) {
      figure.problems.push({
        rule: 'bus',
        line: edge.key,
        hint: `${bus.id} runs through ${key}: move ${key} to one side of the line, or the line clear of it`,
      });
      continue;
    }
    // From the line on, the line's own look, unless the connection has its own; a line with no
    // paint of its own is drawn in its connections' look, so the connection keeps its own width.
    const painted = Boolean(colourOf(bus));
    const look = toLine
      ? {}
      : {
          ...(edge.color ? {} : { color: colourOf(bus) }),
          ...(edge.width || !painted ? {} : { width: Math.min(4, Math.max(1, line.thick)), lineWidth: true }),
        };
    const drawn = { ...edge, ...look };
    let { points } = laid;
    let ends = drawn.ends;
    // The dot sits on the line, its middle on it: the branch runs on by as much as it sits inside.
    if (laid.dot) {
      const end = toLine ? 'head' : 'tail';
      const given = call.options[end] != null || (end === 'head' && call.options.arrow === false);
      if (!given) {
        ends = { ...ends, [end]: 'dot' };
        points = runOn(points, toLine, DOT_IN * endSize(lineWidth(drawn)));
      }
    }
    const blocker = blockerOf(
      points,
      boxes.filter((box) => box.key !== key),
    );
    if (blocker) {
      figure.problems.push({
        rule: 'bus-blocked',
        warn: true,
        line: edge.key,
        through: blocker.key,
        hint: `the line from ${key} to ${bus.id} runs straight through ${blocker.key}: move one of them`,
      });
    }
    const sideOf = (from, to) => {
      const dx = to.x - from.x,
        dy = to.y - from.y;
      return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
    };
    routes.push({
      edge: { ...drawn, ends },
      bundle: 0,
      tree: `bus.${bus.id}`,
      placed: true,
      points,
      labelPoints: points,
      out: sideOf(points[0], points[1]),
      in: (sideOf(points.at(-2), points.at(-1)) + 2) % 4,
    });
  }
  return routes;
}

// The colour a connection is drawn in (draw-routes.js): muted when disabled, else its own, else
// the accent's or the theme's wire.
function callColour(figure, { from, to, options }) {
  if (options.disabled || [from, to].some((element) => element?.closest('.disabled'))) return 'var(--muted)';
  return figure.colorOf(toneOf(options.color)) || (options.accent ? 'var(--woad)' : 'var(--wire)');
}

// Where a line's branches meet it, along it, and the ends a connection runs on from; the widest
// connection's width.
function meetingsOf(figure, element, line, calls) {
  const feet = [],
    ends = new Set();
  let width = 0;
  for (const call of calls) {
    const toLine = call.to === element,
      other = toLine ? call.from : call.to;
    const rect = extentOf(figure.boxOf(other)),
      laid = layOut(line, rect, anchorOf(figure, other, rect, line), toLine);
    if (!laid) continue;
    width = Math.max(width, lineWidth(call.options));
    const at = laid.points[toLine && !laid.dot ? laid.points.length - 1 : 0][line.along];
    if (laid.dot) feet.push(at);
    else ends.add(Math.abs(at - line.lo) <= Math.abs(at - line.hi) ? 'lo' : 'hi');
  }
  return { feet, ends, width };
}

// How a line placed by hand is drawn (walk/frame.js). With no paint of its own (no background,
// no border) it takes its connections' colour, at its own thickness or, with none, theirs. With
// no length of its own (stretched down the rows it spans: self-stretch, flex-1) it runs from its
// first branch to its last, or on to the end a connection leaves it by, so no stub and no margin
// is worked out by hand. A paint and a length the author set (bg-rust, h-40, a height in a rule)
// stay. element -> { box: the box drawn, colour: null when its own paint stays }.
export function trunksOf(figure, calls) {
  const buses = busesOf(figure, calls),
    trunks = new Map();
  for (const [element, line] of buses) {
    const joined = calls.filter(
      (call) =>
        call.from &&
        call.to &&
        (call.from === element || call.to === element) &&
        !(buses.has(call.from) && buses.has(call.to)),
    );
    if (!joined.length) continue;
    const { feet, ends, width } = meetingsOf(figure, element, line, joined);
    const colour = colourOf(element) ? null : callColour(figure, joined[0]);
    const trim = feet.length > 0 && !lengthSetter(element, line.along);
    if (!colour && !trim) continue;
    // A branch meets the end square: the line runs on by half the branch's width.
    const lo = trim && !ends.has('lo') ? Math.max(line.lo, Math.min(...feet) - width / 2) : line.lo,
      hi = trim && !ends.has('hi') ? Math.min(line.hi, Math.max(...feet) + width / 2) : line.hi;
    const thick = colour && line.thick < 1 ? width : line.thick;
    const box =
      line.along === 'y'
        ? { x: line.at - thick / 2, y: lo, w: thick, h: hi - lo }
        : { x: lo, y: line.at - thick / 2, w: hi - lo, h: thick };
    trunks.set(element, { box, colour });
  }
  return trunks;
}

// The lines' own runs, and the straight runs of the routes laid out on them, which other lines
// keep off.
export const runsOfBuses = (buses, routes) => [
  ...[...buses.values()].map((line) =>
    line.along === 'y'
      ? { x1: line.at, y1: line.lo, x2: line.at, y2: line.hi, placed: true }
      : { x1: line.lo, y1: line.at, x2: line.hi, y2: line.at, placed: true },
  ),
  ...routes.flatMap((route) =>
    route.points.slice(1).map((point, index) => {
      const from = route.points[index];
      return { x1: from.x, y1: from.y, x2: point.x, y2: point.y, placed: true };
    }),
  ),
];
