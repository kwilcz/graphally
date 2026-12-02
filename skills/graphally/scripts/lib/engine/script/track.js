// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// track(stops, options): a line through stations, as on a transit map. The stops are elements or
// points the layout placed; between two stops on different levels the line bends smoothly (an S
// or a rounded step), it carries a marker at each stop and a label on any leg, all drawn by the
// engine, so a line that climbs, falls back or branches costs no more than a routed connection.
import { fmt } from '../svg.js';
import { pointAt } from './geometry.js';

const pair = point => `${fmt(point.x)},${fmt(point.y)}`;
const TURNS = ['curve', 'step', 'elbow', 'straight'];
const MARKS = ['ring', 'dot', 'diamond', 'end', 'none'];

// A stop as the script gives it: an element, a point, or { at, mark, icon, size, label }.
function stopOf(item) {
  const plain = item == null || typeof item !== 'object' || item.el || Array.isArray(item)
    || (Number.isFinite(item.x) && Number.isFinite(item.y) && item.at === undefined);
  return plain ? { at: item } : item;
}

// The axis a leg runs along: the one it covers more of, unless the track names one.
const axisOf = (p, q, axis) => axis || (Math.abs(q.x - p.x) >= Math.abs(q.y - p.y) ? 'x' : 'y');

// One leg from p to q: its path data, the points it passes (control points included, so the page
// grows to hold it) and the point its label hangs from, with the direction there.
function legOf(p, q, { turn, radius, axis }) {
  const dx = q.x - p.x, dy = q.y - p.y;
  if (turn === 'straight' || Math.abs(dx) < 0.5 || Math.abs(dy) < 0.5) {
    return { d: `L${pair(q)}`, points: [q], label: pointAt((p.x + q.x) / 2, (p.y + q.y) / 2), along: Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y' };
  }
  const main = axisOf(p, q, axis);
  if (turn === 'curve') {
    const c1 = main === 'x' ? pointAt(p.x + dx / 2, p.y) : pointAt(p.x, p.y + dy / 2);
    const c2 = main === 'x' ? pointAt(q.x - dx / 2, q.y) : pointAt(q.x, q.y - dy / 2);
    // At its middle the S runs across the main axis: a label goes beside it there.
    return { d: `C${pair(c1)} ${pair(c2)} ${pair(q)}`, points: [c1, c2, q], label: pointAt(p.x + dx / 2, p.y + dy / 2), along: main === 'x' ? 'y' : 'x' };
  }
  // elbow: along the main axis, one rounded turn; step: along, across at the middle, along again.
  const corners = turn === 'elbow'
    ? [main === 'x' ? pointAt(q.x, p.y) : pointAt(p.x, q.y)]
    : main === 'x'
      ? [pointAt(p.x + dx / 2, p.y), pointAt(p.x + dx / 2, q.y)]
      : [pointAt(p.x, p.y + dy / 2), pointAt(q.x, p.y + dy / 2)];
  const all = [p, ...corners, q];
  let d = '';
  for (let index = 1; index < all.length - 1; index++) {
    const before = all[index - 1], corner = all[index], after = all[index + 1];
    const lengthIn = Math.hypot(corner.x - before.x, corner.y - before.y), lengthOut = Math.hypot(after.x - corner.x, after.y - corner.y);
    const cut = Math.min(radius, lengthIn / 2, lengthOut / 2);
    const start = pointAt(corner.x - (corner.x - before.x) / lengthIn * cut, corner.y - (corner.y - before.y) / lengthIn * cut);
    const end = pointAt(corner.x + (after.x - corner.x) / lengthOut * cut, corner.y + (after.y - corner.y) / lengthOut * cut);
    d += `L${pair(start)} Q${pair(corner)} ${pair(end)} `;
  }
  d += `L${pair(q)}`;
  // The label hangs from the leg's longest straight run: the cross run of a step, the first of an elbow.
  const middle = turn === 'step' ? pointAt((corners[0].x + corners[1].x) / 2, (corners[0].y + corners[1].y) / 2)
    : pointAt((p.x + corners[0].x) / 2, (p.y + corners[0].y) / 2);
  const along = turn === 'step' ? (main === 'x' ? 'y' : 'x') : main;
  return { d, points: [...corners, q], label: middle, along };
}

// A leg's label as the script gives it: text, or { text, side, color }.
const labelOf = item => (item == null || item === '' ? null : typeof item === 'object' ? item : { text: String(item) });

// The marker drawn at a stop: the first a dot, the last a ring with a dot, the rest rings, unless
// the stop names its own.
function markerOf(stop, index, count, options) {
  if (options.stations === false && !stop.mark && !stop.icon) return 'none';
  const mark = stop.mark || (index === 0 ? 'dot' : index === count - 1 ? 'end' : 'ring');
  return MARKS.includes(mark) ? mark : 'ring';
}

export function trackApi(figure, geometry, addMark, iconSymbol) {
  return function track(stops, options = {}) {
    if (!Array.isArray(stops) || stops.length < 2) throw new Error('track takes a list of two or more stops');
    const turn = options.turn || 'curve';
    if (!TURNS.includes(turn)) throw new Error(`track turn "${turn}": one of ${TURNS.join(', ')}`);
    const items = stops.map(stopOf), points = items.map(item => geometry.point(item.at));
    const width = options.width ?? 6, radius = options.radius ?? Math.max(12, width * 3);
    const legs = points.slice(1).map((q, index) => legOf(points[index], q, { turn, radius, axis: options.axis }));
    const path = `M${pair(points[0])} ${legs.map(leg => leg.d).join(' ')}`;
    const color = options.color || 'woad';
    // Every track's line lies under every station marker, so a branch leaving a station starts
    // beneath its marker; what the script draws later stays on top.
    const lineMark = {
      kind: 'path', path, track: true, points: [points[0], ...legs.flatMap(leg => leg.points)], ends: [points[0], points.at(-1)],
      options: { arrow: false, cap: 'round', join: 'round', ...options, color, width },
    };
    const firstStation = figure.drawings.findIndex(drawing => drawing.station);
    if (firstStation < 0) figure.drawings.push(lineMark);
    else figure.drawings.splice(firstStation, 0, lineMark);
    const line = { mark: lineMark };
    const station = item => addMark(figure, { ...item, station: true });
    // Labels on the legs, at their middle: above a level run, beside an upright one.
    const labels = [].concat(options.labels || []);
    legs.forEach((leg, index) => {
      const label = labelOf(labels[index]);
      if (!label) return;
      const side = label.side || (leg.along === 'y' ? 'right' : 'above');
      const gap = width / 2 + 6;
      const at = {
        above: leg.label.up(gap + 2), below: leg.label.down(gap + 10), right: leg.label.right(gap), left: leg.label.left(gap),
      }[side] || leg.label.up(gap);
      const anchor = side === 'right' ? 'start' : side === 'left' ? 'end' : 'middle';
      figure.drawings.push({
        kind: 'label', at, text: String(label.text), anchor,
        options: { labelColor: label.color ?? options.labelColor, lineColor: color },
      });
    });
    // A marker at each stop, over the line.
    const size = options.stationSize || Math.max(12, width * 2.4);
    items.forEach((stop, index) => {
      const mark = markerOf(stop, index, items.length, options), at = points[index], own = stop.size || size;
      if (mark === 'none' && !stop.icon) return;
      const ring = { fill: 'card', stroke: stop.color || color, width: Math.max(2, width / 2.5), size: own };
      if (stop.icon) {
        const disc = Math.max(own, 26), symbol = iconSymbol(figure, stop.icon);
        station({ kind: 'shape', shape: 'circle', at, options: { ...ring, size: disc } });
        if (symbol) station({ kind: 'icon', at, symbol, options: { size: disc * 0.6, color: stop.color || color } });
        return;
      }
      if (mark === 'dot') station({ kind: 'shape', shape: 'circle', at, options: { fill: stop.color || color, stroke: stop.color || color, width: 1, size: own } });
      else if (mark === 'diamond') station({ kind: 'shape', shape: 'diamond', at, options: { ...ring, w: own * 1.3, h: own * 1.3 } });
      else if (mark === 'end') {
        station({ kind: 'shape', shape: 'circle', at, options: { ...ring, size: own * 1.25 } });
        station({ kind: 'shape', shape: 'circle', at, options: { fill: stop.color || color, stroke: stop.color || color, width: 1, size: own * 0.55 } });
      } else station({ kind: 'shape', shape: 'circle', at, options: ring });
    });
    return line;
  };
}
