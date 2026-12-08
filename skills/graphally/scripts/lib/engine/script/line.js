// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The drawn line: one long line through points the layout placed. At each point it passes in a
// direction of its choosing (level, upright, at an angle, or straight on through); between points
// it turns in rounded right angles, in smooth curves, or straight. It marks any point, labels any
// leg, may swell and narrow from point to point, and may close round into an area. Every line the
// script draws through points is this one: line, track, area, a connection with "route": "direct",
// and arrow or curve given via points.
import { fmt, roundedPath } from '../svg.js';
import { pointAt } from './geometry.js';
import { samplesOf } from '../shared/path-samples.js';

const pair = (point) => `${fmt(point.x)},${fmt(point.y)}`;
const TURNS = ['round', 'smooth', 'straight'];
const MARKS = ['ring', 'dot', 'diamond', 'end', 'none'];
const EPS = 0.5;

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a, b) => pointAt(a.x + b.x, a.y + b.y);
const scale = (v, k) => ({ x: v.x * k, y: v.y * k });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const length = (v) => Math.hypot(v.x, v.y);
const unit = (v) => {
  const l = length(v) || 1;
  return { x: v.x / l, y: v.y / l };
};
const halfway = (p, q) => pointAt((p.x + q.x) / 2, (p.y + q.y) / 2);

// A point as the script gives it: an element, a point, or { at, dir, mark, icon, color, size, width }.
export function stopOf(item) {
  const plain =
    item == null ||
    typeof item !== 'object' ||
    item.el ||
    Array.isArray(item) ||
    (Number.isFinite(item.x) && Number.isFinite(item.y) && item.at === undefined);
  return plain ? { at: item } : item;
}

// The direction the line passes each point in, as a unit vector along its travel. dir: 'h'
// (level), 'v' (upright), degrees clockwise from the right (0 is →, 90 is ↓, 45 is ↘), 'through'
// (straight on, the way the points before and after lie, at any angle) or 'auto': the nearer of
// level and upright to that way. A closed line wraps round: its first point follows its last.
function directions(points, stops, { closed, dir }) {
  const n = points.length;
  return points.map((point, index) => {
    const before = points[index - 1] || (closed ? points[n - 1] : point);
    const after = points[index + 1] || (closed ? points[0] : point);
    const spec = stops[index].dir ?? dir;
    // The way the line travels here: from the point before to the one after, else along the leg.
    const ways = [sub(after, before), sub(point, before), sub(after, point)];
    const along = (axis) => Math.sign(ways.find((way) => Math.abs(way[axis]) > EPS)?.[axis] ?? 1) || 1;
    if (typeof spec === 'number') return { x: Math.cos((spec * Math.PI) / 180), y: Math.sin((spec * Math.PI) / 180) };
    if (spec === 'h' || spec === 'horizontal') return { x: along('x'), y: 0 };
    if (spec === 'v' || spec === 'vertical') return { x: 0, y: along('y') };
    const way = ways.find((each) => length(each) > EPS) || { x: 1, y: 0 };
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
  const s = cross(v, d1) / cross(d0, d1),
    t = cross(d0, v) / cross(d0, d1);
  return s > EPS && t > EPS ? [add(p, scale(d0, s))] : null;
}

// A smooth leg: a cubic leaving p along d0 and arriving at q along d1, each handle half the
// distance covered along its direction.
function smoothLeg(p, q, d0, d1) {
  const v = sub(q, p),
    reach = length(v);
  const k0 = Math.max(Math.abs(dot(v, d0)), reach * 0.25) / 2,
    k1 = Math.max(Math.abs(dot(v, d1)), reach * 0.25) / 2;
  const c1 = add(p, scale(d0, k0)),
    c2 = add(q, scale(d1, -k1));
  const middle = pointAt((p.x + 3 * c1.x + 3 * c2.x + q.x) / 8, (p.y + 3 * c1.y + 3 * c2.y + q.y) / 8);
  // The curve's direction at its middle: B'(½) = ¾(c1 − p) + 1½(c2 − c1) + ¾(q − c2).
  const tangent = unit(add(add(scale(sub(c1, p), 0.75), scale(sub(c2, c1), 1.5)), scale(sub(q, c2), 0.75)));
  return { d: `C${pair(c1)} ${pair(c2)} ${pair(q)}`, points: [c1, c2, q], label: middle, tangent };
}

// One leg: its path data (without the move to its start), the points it passes (control points
// included, so the page grows to hold it) and the point its label hangs from, with the line's
// direction there.
function legOf(p, q, d0, d1, { turn, radius }) {
  if (turn === 'straight') return { d: `L${pair(q)}`, points: [q], label: halfway(p, q), tangent: unit(sub(q, p)) };
  const corners = turn === 'round' ? cornersOf(p, q, d0, d1) : null;
  if (!corners) return smoothLeg(p, q, d0, d1);
  const all = [p, ...corners, q];
  // The label hangs from the leg's longest straight run.
  const runs = all.slice(1).map((point, index) => [all[index], point]);
  const [a, b] = runs.reduce((best, run) => (length(sub(run[1], run[0])) > length(sub(best[1], best[0])) ? run : best));
  // The corners rounded as a routed connection's are.
  const d = roundedPath(all, radius).replace(/^M\S+\s*/, '');
  return { d, points: [...corners, q], label: halfway(a, b), tangent: unit(sub(b, a)) };
}

// The whole line's path data. Straight, its corners are the points themselves, rounded by the
// radius; an area's path closes.
function pathOf(at, legs, { turn, radius, closed }) {
  if (turn === 'straight' && radius > 0) {
    if (!closed) return roundedPath(at, radius);
    const seam = halfway(at.at(-1), at[0]);
    return `${roundedPath([seam, ...at, seam], radius)} Z`;
  }
  return `M${pair(at[0])} ${legs.map((leg) => leg.d).join(' ')}${closed ? ' Z' : ''}`;
}

// Where a line leaves or meets a box: the box's edge along the line's direction from its middle.
function edgePoint(box, direction) {
  const tx = Math.abs(direction.x) > 1e-6 ? box.w / 2 / Math.abs(direction.x) : Infinity;
  const ty = Math.abs(direction.y) > 1e-6 ? box.h / 2 / Math.abs(direction.y) : Infinity;
  const t = Math.min(tx, ty);
  return pointAt(box.center.x + direction.x * t, box.center.y + direction.y * t);
}

// The same outline in fewer points: a run of points that all lie within a fifth of a pixel of the
// straight line from its first to its last becomes that line.
function straightened(points) {
  const kept = [points[0]];
  let from = 0;
  const offLine = (start, end) => {
    const run = sub(points[end], points[start]),
      reach = length(run);
    for (let k = start + 1; k < end; k++) {
      const off = sub(points[k], points[start]);
      if ((reach < 1e-6 ? length(off) : Math.abs(cross(run, off)) / reach) > 0.2) return true;
    }
    return false;
  };
  for (let end = 2; end < points.length; end++) {
    if (!offLine(from, end)) continue;
    kept.push(points[end - 1]);
    from = end - 1;
  }
  return [...kept, points.at(-1)];
}

// A line whose width changes from point to point, as the outline of the ribbon it covers. Within
// each leg the width eases from one point's to the next (smoothstep), so a change of size reads as
// a swell, not a step. With a head, the ribbon ends in a point as wide as the line plus a margin.
function ribbonOf(start, legs, widths, head) {
  const along = [];
  let from = start,
    travelled = 0;
  legs.forEach((leg, index) => {
    const samples = [from, ...samplesOf(`M${pair(from)} ${leg.d}`).slice(1)];
    // Where the width changes, runs split into steps of 8px at most, so it eases along a straight
    // run too.
    const fine = [samples[0]],
      steady = Math.abs(widths[index + 1] - widths[index]) < 0.01;
    for (let k = 1; k < samples.length; k++) {
      const p = samples[k - 1],
        q = samples[k],
        pieces = steady ? 1 : Math.max(1, Math.ceil(length(sub(q, p)) / 8));
      for (let step = 1; step <= pieces; step++)
        fine.push(pointAt(p.x + ((q.x - p.x) * step) / pieces, p.y + ((q.y - p.y) * step) / pieces));
    }
    const total = fine.slice(1).reduce((sum, point, k) => sum + length(sub(point, fine[k])), 0) || 1;
    let own = 0;
    fine.forEach((point, k) => {
      if (k) own += length(sub(point, fine[k - 1]));
      if (k === 0 && index > 0) return;
      const f = own / total,
        eased = f * f * (3 - 2 * f);
      along.push({ point, width: widths[index] + (widths[index + 1] - widths[index]) * eased, s: travelled + own });
    });
    travelled += own;
    from = leg.end;
  });
  const end = along.at(-1),
    endWidth = end.width;
  const headLength = head ? Math.max(10, endWidth * 1.6) : 0;
  const body = head ? along.filter((item) => item.s <= end.s - headLength) : along;
  const offsets = body.map(({ point, width }, k) => {
    const tangent = unit(sub(body[Math.min(k + 1, body.length - 1)].point, body[Math.max(k - 1, 0)].point));
    const normal = { x: -tangent.y, y: tangent.x };
    return [add(point, scale(normal, width / 2)), add(point, scale(normal, -width / 2))];
  });
  const left = offsets.map((side) => side[0]),
    right = offsets.map((side) => side[1]).reverse();
  let tip = [];
  if (head && body.length) {
    const base = body.at(-1).point,
      toward = unit(sub(end.point, base)),
      normal = { x: -toward.y, y: toward.x };
    const half = endWidth / 2 + Math.max(4, endWidth * 0.4);
    tip = [add(base, scale(normal, half)), end.point, add(base, scale(normal, -half))];
  }
  const outline = straightened([...left, ...tip, ...right]);
  return { path: `M${outline.map(pair).join(' L')} Z`, points: outline };
}

// Where a leg's label stands, and which way its text runs from there. side: above, below, left or
// right; else above a level leg, right of an upright one, and on the upper side of a slanting one,
// anchored so the text runs away from the line.
function labelSpot({ label: at, tangent }, side, gap) {
  const slope = Math.abs(tangent.y) / (Math.abs(tangent.x) || 1e-6);
  const chosen = side || (slope < 0.36 ? 'above' : slope > 2.75 ? 'right' : null);
  if (chosen) {
    const spot =
      { above: at.up(gap + 2), below: at.down(gap + 10), right: at.right(gap), left: at.left(gap) }[chosen] ||
      at.up(gap);
    return { at: spot, anchor: chosen === 'right' ? 'start' : chosen === 'left' ? 'end' : 'middle' };
  }
  const normal = { x: -tangent.y, y: tangent.x },
    up = normal.y > 0 ? scale(normal, -1) : normal;
  return { at: add(at, scale(up, gap + 4)), anchor: up.x > 0 ? 'start' : 'end' };
}

// The point a fraction of the way along a leg, and the line's direction there.
function alongLeg(start, leg, fraction) {
  const points = [start, ...samplesOf(`M${pair(start)} ${leg.d}`).slice(1)];
  const runs = points.slice(1).map((point, index) => length(sub(point, points[index])));
  let left = Math.min(1, Math.max(0, fraction)) * runs.reduce((sum, run) => sum + run, 0);
  for (let index = 0; index < runs.length; index++) {
    if (left <= runs[index] || index === runs.length - 1) {
      const p = points[index],
        q = points[index + 1],
        f = runs[index] ? Math.min(1, left / runs[index]) : 0;
      return { label: pointAt(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f), tangent: unit(sub(q, p)) };
    }
    left -= runs[index];
  }
  return leg;
}

// A leg's label as the script gives it: text, or { text, side, along, color }.
const labelOf = (item) =>
  item == null || item === '' ? null : typeof item === 'object' ? item : { text: String(item) };

// The marker at a point: on a track the first a dot, the last a ring with a dot, the rest rings;
// elsewhere none, unless the point names one. An icon sits in a ring, or in the diamond or dot
// the point names.
function markerOf(stop, index, count, options) {
  if (stop.icon) return ['diamond', 'dot'].includes(stop.mark) ? stop.mark : 'ring';
  if (stop.mark) return MARKS.includes(stop.mark) ? stop.mark : 'ring';
  if (!options.stations) return 'none';
  return index === 0 ? 'dot' : index === count - 1 ? 'end' : 'ring';
}

export function createLineTools(figure, geometry, addMark, iconSymbol) {
  const station = (item) => addMark(figure, { ...item, station: true });

  // A marker at a point, over every line: a ring, a dot, an end (a ring with a dot) or a diamond,
  // with the point's icon inside when it has one.
  function markStop(stop, spot, mark, { color, width = 1.5, size }) {
    if (mark === 'none') return;
    const own = stop.size || size || Math.max(12, width * 2.4),
      tone = stop.color || color;
    const ring = { fill: 'card', stroke: tone, width: Math.max(2, width / 2.5), size: own };
    const symbol = stop.icon ? iconSymbol(figure, stop.icon) : null,
      disc = stop.icon ? Math.max(own, 26) : own;
    if (mark === 'dot')
      station({
        kind: 'shape',
        shape: 'circle',
        at: spot,
        options: { fill: tone, stroke: tone, width: 1, size: disc },
      });
    else if (mark === 'diamond')
      station({ kind: 'shape', shape: 'diamond', at: spot, options: { ...ring, w: disc * 1.3, h: disc * 1.3 } });
    else if (mark === 'end') {
      station({ kind: 'shape', shape: 'circle', at: spot, options: { ...ring, size: own * 1.25 } });
      station({
        kind: 'shape',
        shape: 'circle',
        at: spot,
        options: { fill: tone, stroke: tone, width: 1, size: own * 0.55 },
      });
    } else station({ kind: 'shape', shape: 'circle', at: spot, options: { ...ring, size: disc } });
    if (symbol)
      station({
        kind: 'icon',
        at: spot,
        symbol,
        options: { size: disc * (mark === 'diamond' ? 0.55 : 0.6), color: mark === 'dot' ? 'card' : tone },
      });
  }

  // A marker on a routed connection's via point, in the connection's colour.
  function markVia(item, options) {
    const stop = stopOf(item),
      mark = markerOf(stop, 1, 3, {});
    const color = options.color || (options.accent ? 'woad' : 'wire');
    if (mark !== 'none') markStop(stop, geometry.point(stop.at), mark, { color, width: options.width || 1.5 });
  }

  // Every line lies under every station marker, so a branch leaving a stop starts beneath its
  // marker; what the script draws later stays on top.
  function placeLine(mark) {
    const firstStation = figure.drawings.findIndex((drawing) => drawing.station);
    if (firstStation < 0) figure.drawings.push(mark);
    else figure.drawings.splice(firstStation, 0, mark);
  }

  function draw(points, options, closed = false, form = 'a drawn line') {
    if (!Array.isArray(points) || points.length < (closed ? 3 : 2)) {
      throw new Error(
        closed ? 'an area takes a list of three or more points' : 'a line takes a list of two or more points',
      );
    }
    const turn = { curve: 'smooth', step: 'round', elbow: 'round' }[options.turn] || options.turn || 'round';
    if (!TURNS.includes(turn)) throw new Error(`turn "${options.turn}": one of ${TURNS.join(', ')}`);
    const stops = points.map(stopOf),
      spots = stops.map((stop) => geometry.spot(stop.at));
    const at = spots.map((spot) => (spot.el ? spot.center : spot));
    const width = Number(options.width) || 1.5;
    const radius = options.radius ?? (turn === 'straight' ? 0 : Math.max(12, width * 3));
    const dirs = directions(at, stops, {
      closed,
      dir: options.dir ?? (closed && turn === 'smooth' ? 'through' : 'auto'),
    });
    // A connection's ends meet its boxes at their edges, not their middles.
    if (options.attach === 'edge' && !closed) {
      if (spots[0].el) at[0] = edgePoint(spots[0], dirs[0]);
      if (spots.at(-1).el) at[at.length - 1] = edgePoint(spots.at(-1), scale(dirs.at(-1), -1));
    }
    const legs = Array.from({ length: closed ? at.length : at.length - 1 }, (_, index) => {
      const next = (index + 1) % at.length;
      return { ...legOf(at[index], at[next], dirs[index], dirs[next], { turn, radius }), end: at[next] };
    });
    const color = options.color || (options.stations ? 'woad' : 'wire');
    const listed = [].concat(options.widths || []);
    const widths = stops.map((stop, index) => Number(stop.width) || Number(listed[index]) || width);
    const swells = !closed && widths.some((each) => Math.abs(each - widths[0]) > 0.01);
    const extent = [at[0], ...legs.flatMap((leg) => leg.points)];
    let lineMark;
    if (closed) {
      // An area: filled, outlined only when given a colour, behind the page unless it says otherwise.
      lineMark = {
        kind: 'path',
        path: pathOf(at, legs, { turn, radius, closed }),
        points: extent,
        ends: [],
        area: true,
        options: {
          ...options,
          arrow: false,
          fill: options.fill || 'wash',
          color,
          width: options.color ? width : 0,
          layer: options.layer || 'back',
        },
      };
    } else if (swells) {
      const ribbon = ribbonOf(at[0], legs, widths, options.arrow && options.head !== 'none');
      lineMark = {
        kind: 'path',
        path: ribbon.path,
        points: ribbon.points,
        ends: [at[0], at.at(-1)],
        track: true,
        ribbon: true,
        form,
        centre: pathOf(at, legs, { turn, radius }),
        options: { ...options, fill: color, color, width: 0, arrow: false, head: 'none', tail: 'none', dashed: false },
      };
    } else {
      lineMark = {
        kind: 'path',
        path: pathOf(at, legs, { turn, radius }),
        points: extent,
        ends: [at[0], at.at(-1)],
        track: true,
        form,
        options: { cap: 'round', join: 'round', ...options, color, width },
      };
    }
    placeLine(lineMark);
    // Labels on the legs: above a level run, beside an upright one, and off a slanting one on its
    // upper side, the text running away from the line; on the leg's longest straight run, or a
    // fraction along it (along: 0.25). One label alone sits on the middle leg.
    const labels = [].concat(options.labels || []);
    if (options.label && !labels.length) labels[Math.floor((legs.length - 1) / 2)] = options.label;
    legs.forEach((leg, index) => {
      const label = labelOf(labels[index]);
      if (!label) return;
      const gap = Math.max(widths[index], widths[(index + 1) % widths.length]) / 2 + 6;
      figure.drawings.push({
        kind: 'label',
        text: String(label.text),
        of: lineMark,
        ...labelSpot(Number.isFinite(label.along) ? alongLeg(at[index], leg, label.along) : leg, label.side, gap),
        options: { labelColor: label.color ?? options.labelColor, lineColor: color },
      });
    });
    stops.forEach((stop, index) =>
      markStop(stop, at[index], markerOf(stop, index, stops.length, options), {
        color,
        width: widths[index],
        size: options.stationSize,
      }),
    );
    return { mark: lineMark };
  }

  // The points as either form gives them: a list, or from, to and via points between them, as
  // connect takes them: line('a', 'f', { via: ['b', 'c', 'd', 'e'] }).
  const pointsAndOptions = (first, second, third) =>
    Array.isArray(first)
      ? [first, second || {}]
      : [[first, ...[].concat((third || {}).via || []), second], third || {}];

  return {
    draw,
    markVia,
    tools: {
      // A line through the points, an arrowhead at its end: any flow drawn freely.
      line: (first, second, third) => {
        const [points, options] = pointsAndOptions(first, second, third);
        return draw(points, { arrow: true, width: 1.5, ...options });
      },
      // The same line drawn thick and smooth, with a marker at every stop: a transit map.
      track: (first, second, third) => {
        const [points, options] = pointsAndOptions(first, second, third);
        return draw(points, { arrow: false, width: 6, turn: 'smooth', stations: true, ...options }, false, 'a track');
      },
      // A closed area through the points, filled, behind the page: a zone, a band, a beam.
      area: (points, options = {}) => draw(points, { turn: 'straight', ...options }, true),
    },
  };
}
