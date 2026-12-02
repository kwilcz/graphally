// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// line(points, options) and track(points, options): one long line through points the layout
// placed, as on a transit map or a hand-drawn flow. At each point the line passes in a direction
// of its choosing (level, upright, at an angle, or straight on through); between points it turns
// in rounded right angles or in smooth curves, by itself. It marks any point and labels any leg,
// so a line that climbs, falls back, branches or runs beside another costs no more than a routed
// connection. track is the same line drawn thick and smooth, with a marker at every stop.
import { fmt } from '../svg.js';
import { pointAt } from './geometry.js';

const pair = point => `${fmt(point.x)},${fmt(point.y)}`;
const TURNS = ['round', 'smooth', 'straight'];
const MARKS = ['ring', 'dot', 'diamond', 'end', 'none'];
const EPS = 0.5;

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a, b) => pointAt(a.x + b.x, a.y + b.y);
const scale = (v, k) => ({ x: v.x * k, y: v.y * k });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const length = v => Math.hypot(v.x, v.y);
const unit = v => { const l = length(v) || 1; return { x: v.x / l, y: v.y / l }; };

// A point as the script gives it: an element, a point, or { at, dir, mark, icon, color, size }.
function stopOf(item) {
  const plain = item == null || typeof item !== 'object' || item.el || Array.isArray(item)
    || (Number.isFinite(item.x) && Number.isFinite(item.y) && item.at === undefined);
  return plain ? { at: item } : item;
}

// The direction the line passes each point in, as a unit vector along its travel. dir: 'h'
// (level), 'v' (upright), degrees clockwise from the right (0 is →, 90 is ↓, 45 is ↘), 'through'
// (straight on, the way the points before and after lie, at any angle) or, by default, the nearer
// of level and upright to that way.
function directions(points, stops) {
  return points.map((point, index) => {
    const before = points[index - 1] || point, after = points[index + 1] || point;
    const spec = stops[index].dir ?? 'auto';
    // The way the line travels here: from the point before to the one after, else along the leg.
    const ways = [sub(after, before), sub(point, before), sub(after, point)];
    const along = axis => Math.sign(ways.find(way => Math.abs(way[axis]) > EPS)?.[axis] ?? 1) || 1;
    if (typeof spec === 'number') return { x: Math.cos(spec * Math.PI / 180), y: Math.sin(spec * Math.PI / 180) };
    if (spec === 'h' || spec === 'horizontal') return { x: along('x'), y: 0 };
    if (spec === 'v' || spec === 'vertical') return { x: 0, y: along('y') };
    const way = ways.find(each => length(each) > EPS) || { x: 1, y: 0 };
    if (spec === 'through') return unit(way);
    return Math.abs(way.x) >= Math.abs(way.y) ? { x: along('x'), y: 0 } : { x: 0, y: along('y') };
  });
}

// The corners a rounded leg turns at, leaving p along d0 and arriving at q along d1: one where the
// two directions meet ahead (an elbow), two when they run side by side (out, across, on), none
// when q lies straight ahead. null when no such corners exist (q behind): that leg curves.
function cornersOf(p, q, d0, d1) {
  const v = sub(q, p);
  if (Math.abs(cross(d0, d1)) < 1e-6) {
    if (Math.abs(cross(v, unit(d0))) < EPS && dot(v, d0) > 0) return [];
    const ahead = dot(v, d0);
    if (ahead <= EPS || dot(d0, d1) < 0) return null;
    const first = add(p, scale(d0, ahead / 2));
    return [first, add(first, sub(v, scale(d0, ahead)))];
  }
  // Where p + s·d0 meets q − t·d1.
  const s = cross(v, d1) / cross(d0, d1), t = cross(d0, v) / cross(d0, d1);
  return s > EPS && t > EPS ? [add(p, scale(d0, s))] : null;
}

// Rounded corners through the points: a quadratic at each corner, cut to the radius or to half the
// shorter run beside it.
function rounded(all, radius) {
  let d = '';
  for (let index = 1; index < all.length - 1; index++) {
    const before = all[index - 1], corner = all[index], after = all[index + 1];
    const lengthIn = length(sub(corner, before)), lengthOut = length(sub(after, corner));
    if (lengthIn < 0.01 || lengthOut < 0.01) continue;
    const cut = Math.min(radius, lengthIn / 2, lengthOut / 2);
    const start = add(corner, scale(unit(sub(before, corner)), cut)), end = add(corner, scale(unit(sub(after, corner)), cut));
    d += `L${pair(start)} Q${pair(corner)} ${pair(end)} `;
  }
  return `${d}L${pair(all.at(-1))}`;
}

const axisOf = v => (Math.abs(v.x) >= Math.abs(v.y) ? 'x' : 'y');

// A smooth leg: a cubic leaving p along d0 and arriving at q along d1, each handle half the
// distance covered along its direction.
function smoothLeg(p, q, d0, d1) {
  const v = sub(q, p), reach = length(v);
  const k0 = Math.max(Math.abs(dot(v, d0)), reach * 0.25) / 2, k1 = Math.max(Math.abs(dot(v, d1)), reach * 0.25) / 2;
  const c1 = add(p, scale(d0, k0)), c2 = add(q, scale(d1, -k1));
  const middle = pointAt((p.x + 3 * c1.x + 3 * c2.x + q.x) / 8, (p.y + 3 * c1.y + 3 * c2.y + q.y) / 8);
  return { d: `C${pair(c1)} ${pair(c2)} ${pair(q)}`, points: [c1, c2, q], label: middle, along: axisOf(sub(add(q, c2), add(p, c1))) };
}

// One leg: its path data, the points it passes (control points included, so the page grows to
// hold it) and the point its label hangs from, with the axis the line runs along there.
function legOf(p, q, d0, d1, { turn, radius }) {
  if (turn === 'straight') {
    return { d: `L${pair(q)}`, points: [q], label: pointAt((p.x + q.x) / 2, (p.y + q.y) / 2), along: axisOf(sub(q, p)) };
  }
  const corners = turn === 'round' ? cornersOf(p, q, d0, d1) : null;
  if (!corners) return smoothLeg(p, q, d0, d1);
  const all = [p, ...corners, q];
  // The label hangs from the leg's longest straight run.
  const runs = all.slice(1).map((point, index) => [all[index], point]);
  const [a, b] = runs.reduce((best, run) => (length(sub(run[1], run[0])) > length(sub(best[1], best[0])) ? run : best));
  return { d: rounded(all, radius), points: [...corners, q], label: pointAt((a.x + b.x) / 2, (a.y + b.y) / 2), along: axisOf(sub(b, a)) };
}

// A leg's label as the script gives it: text, or { text, side, color }.
const labelOf = item => (item == null || item === '' ? null : typeof item === 'object' ? item : { text: String(item) });

// The marker drawn at a point: on a track the first a dot, the last a ring with a dot, the rest
// rings; on a line none, unless the point names one.
function markerOf(stop, index, count, options) {
  if (stop.icon) return 'icon';
  if (stop.mark) return MARKS.includes(stop.mark) ? stop.mark : 'ring';
  if (!options.stations) return 'none';
  return index === 0 ? 'dot' : index === count - 1 ? 'end' : 'ring';
}

function drawLine(figure, geometry, addMark, iconSymbol, points, options) {
  if (!Array.isArray(points) || points.length < 2) throw new Error('a line takes a list of two or more points');
  const turn = { curve: 'smooth', step: 'round', elbow: 'round' }[options.turn] || options.turn || 'round';
  if (!TURNS.includes(turn)) throw new Error(`turn "${options.turn}": one of ${TURNS.join(', ')}`);
  const stops = points.map(stopOf), at = stops.map(stop => geometry.point(stop.at));
  const width = Number(options.width) || 1.5, radius = options.radius ?? Math.max(12, width * 3);
  const dirs = directions(at, stops);
  const legs = at.slice(1).map((q, index) => legOf(at[index], q, dirs[index], dirs[index + 1], { turn, radius }));
  const color = options.color || (options.stations ? 'woad' : 'wire');
  // Every line lies under every station marker, so a branch leaving a station starts beneath its
  // marker; what the script draws later stays on top.
  const lineMark = {
    kind: 'path', path: `M${pair(at[0])} ${legs.map(leg => leg.d).join(' ')}`, track: true,
    points: [at[0], ...legs.flatMap(leg => leg.points)], ends: [at[0], at.at(-1)],
    options: { cap: 'round', join: 'round', ...options, color, width },
  };
  const firstStation = figure.drawings.findIndex(drawing => drawing.station);
  if (firstStation < 0) figure.drawings.push(lineMark);
  else figure.drawings.splice(firstStation, 0, lineMark);
  // Labels on the legs: above a level run, beside an upright one.
  const labels = [].concat(options.labels || []);
  legs.forEach((leg, index) => {
    const label = labelOf(labels[index]);
    if (!label) return;
    const side = label.side || (leg.along === 'y' ? 'right' : 'above'), gap = width / 2 + 6;
    const spot = {
      above: leg.label.up(gap + 2), below: leg.label.down(gap + 10), right: leg.label.right(gap), left: leg.label.left(gap),
    }[side] || leg.label.up(gap);
    figure.drawings.push({
      kind: 'label', at: spot, text: String(label.text), anchor: side === 'right' ? 'start' : side === 'left' ? 'end' : 'middle',
      options: { labelColor: label.color ?? options.labelColor, lineColor: color },
    });
  });
  // A marker at each point that has one, over every line.
  const station = item => addMark(figure, { ...item, station: true });
  const size = options.stationSize || Math.max(12, width * 2.4);
  stops.forEach((stop, index) => {
    const mark = markerOf(stop, index, stops.length, options), spot = at[index], own = stop.size || size;
    const tone = stop.color || color, ring = { fill: 'card', stroke: tone, width: Math.max(2, width / 2.5), size: own };
    if (mark === 'none') return;
    if (mark === 'icon') {
      const disc = Math.max(own, 26), symbol = iconSymbol(figure, stop.icon);
      station({ kind: 'shape', shape: 'circle', at: spot, options: { ...ring, size: disc } });
      if (symbol) station({ kind: 'icon', at: spot, symbol, options: { size: disc * 0.6, color: tone } });
    } else if (mark === 'dot') station({ kind: 'shape', shape: 'circle', at: spot, options: { fill: tone, stroke: tone, width: 1, size: own } });
    else if (mark === 'diamond') station({ kind: 'shape', shape: 'diamond', at: spot, options: { ...ring, w: own * 1.3, h: own * 1.3 } });
    else if (mark === 'end') {
      station({ kind: 'shape', shape: 'circle', at: spot, options: { ...ring, size: own * 1.25 } });
      station({ kind: 'shape', shape: 'circle', at: spot, options: { fill: tone, stroke: tone, width: 1, size: own * 0.55 } });
    } else station({ kind: 'shape', shape: 'circle', at: spot, options: ring });
  });
  return { mark: lineMark };
}

// The points as either form gives them: a list, or from, to and via points between them, as
// connect takes them: line('a', 'f', { via: ['b', 'c', 'd', 'e'] }).
function pointsAndOptions(first, second, third) {
  if (Array.isArray(first)) return [first, second || {}];
  const options = third || {};
  return [[first, ...[].concat(options.via || []), second], options];
}

export function linesThroughPoints(figure, geometry, addMark, iconSymbol) {
  return {
    // A line through the points, an arrowhead at its end: any flow drawn freely.
    line: (first, second, third) => {
      const [points, options] = pointsAndOptions(first, second, third);
      return drawLine(figure, geometry, addMark, iconSymbol, points, { arrow: true, width: 1.5, ...options });
    },
    // The same line drawn thick and smooth, with a marker at every stop: a transit map.
    track: (first, second, third) => {
      const [points, options] = pointsAndOptions(first, second, third);
      return drawLine(figure, geometry, addMark, iconSymbol, points,
        { arrow: false, width: 6, turn: 'smooth', stations: true, ...options });
    },
  };
}
