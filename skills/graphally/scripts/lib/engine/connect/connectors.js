// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The script's connections, routed by route.js round the page's boxes.
import { routeEdges } from '../route/route.js';
import { SIDES } from '../route/geometry.js';
import { endsOf } from '../page/markers.js';
import { pageModel } from './page-model.js';
import { closestName } from '../shared/messages.js';
import { busesOf, routeBuses, runsOfBuses, extentOf } from './buses.js';

// The sides a line leaves and enters by, where the author fixed them, as route.js's numbers.
function sidesFixed(options, problems) {
  for (const end of ['out', 'in']) {
    if (options[end] == null || SIDES.includes(options[end])) continue;
    problems.push({
      rule: 'bad-option',
      option: end,
      value: String(options[end]),
      hint: 'a side: top, right, bottom or left',
    });
  }
  const fixed = ['out', 'in'].filter((end) => SIDES.includes(options[end]));
  return Object.fromEntries(fixed.map((end) => [end, SIDES.indexOf(options[end])]));
}

// The end a line's label sits near, 'from' or 'to'; by default, none: the middle.
function nearEnd(options, problems) {
  if (options.near == null || ['from', 'to'].includes(options.near)) return options.near || null;
  problems.push({ rule: 'bad-option', option: 'near', value: String(options.near), hint: 'from or to' });
  return null;
}

// A label is one text. A list (one per line of a bundle) is reported once, and its first drawn.
const listed = new WeakSet();
function labelOf(options, problems) {
  if (!Array.isArray(options.label)) return options.label || '';
  if (listed.has(options)) return String(options.label[0] ?? '');
  listed.add(options);
  problems.push({
    rule: 'bad-option',
    option: 'label',
    value: JSON.stringify(options.label),
    hint: 'one text per connection: to label each line, write each as a connection of its own',
  });
  return String(options.label[0] ?? '');
}

// The step an element appears in: its own, or that of the stepped box it sits in.
const stepIn = (element) => Number(element?.closest('[data-step]')?.getAttribute('data-step')) || 0;

// A connection as a route.js edge between the boxes named from and to.
function edgeOf(call, index, from, to, key, problems) {
  const { options } = call;
  const override = sidesFixed(options, problems);
  // A line to or from a disabled part is disabled too: grey and dashed, like the part.
  const off = !!options.disabled || [call.from, call.to].some((element) => element?.closest('.disabled'));
  const ends = endsOf(options, true, problems);
  if (off && !ends.dash) ends.dash = '5 4';
  return {
    id: `e${index}`,
    key,
    from,
    to,
    label: labelOf(options, problems),
    near: nearEnd(options, problems),
    ends,
    off,
    // A line appears with the later of its two ends.
    step: Math.max(stepIn(call.from), stepIn(call.to)),
    flow: !!options.flow,
    accent: !!options.accent,
    color: options.color,
    width: options.width,
    labelColor: options.labelColor,
    radius: options.radius,
    stmt: call.statement,
    ...(Object.keys(override).length ? { override } : {}),
  };
}

// The centre of each stop of a line: its ends' boxes and its waypoints; null where one is unknown.
function stopCentres(geometry, stops) {
  const centre = (id) => {
    const box = geometry.nodes.get(id) || geometry.groups.get(id);
    return box && { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  };
  const points = stops.map(centre);
  return points.some((point) => !point) ? null : points;
}

// The leg that carries a line's label: the longest from stop to stop, so the label has room (a
// waypoint on a boundary leaves a short leg beside it). The middle leg when a stop is unknown.
function labelLeg(points, count) {
  if (!points) return count >> 1;
  const lengths = points
    .slice(1)
    .map((point, index) => Math.abs(point.x - points[index].x) + Math.abs(point.y - points[index].y));
  return lengths.indexOf(Math.max(...lengths));
}

// The axis a waypoint on a group's border crosses it along: 'y' on a top or bottom edge, 'x' on a
// side; null for a waypoint on no border.
function borderAxis(geometry, point) {
  const near = (a, b) => Math.abs(a - b) <= 1.5,
    between = (v, a, b) => v >= a - 1.5 && v <= b + 1.5;
  for (const rect of geometry.groups.values()) {
    if (rect.w == null) continue;
    const { x, y, w, h } = rect;
    if ((near(point.y, y) || near(point.y, y + h)) && between(point.x, x, x + w)) return 'y';
    if ((near(point.x, x) || near(point.x, x + w)) && between(point.y, y, y + h)) return 'x';
  }
  return null;
}

// A waypoint the line runs on through is passed straight: the leg into it enters by the side
// facing the stop before, the leg out leaves by the opposite side. A waypoint on a group's border
// is crossed square to that border; any other, along the line's main direction, when the stops
// before and after lie on either side of it. Free to turn there, a leg could leave it backwards and
// loop round it, or turn under the mark drawn on it, so that the line looks broken.
function throughSides(geometry, points) {
  const sides = new Map();
  if (!points) return sides;
  const first = points[0],
    last = points.at(-1);
  const main = Math.abs(last.x - first.x) >= Math.abs(last.y - first.y) ? 'x' : 'y';
  for (let index = 1; index < points.length - 1; index++) {
    const axis = borderAxis(geometry, points[index]) || main;
    const [before, after] = axis === 'x' ? ['left', 'right'] : ['top', 'bottom'];
    const into = Math.sign(points[index][axis] - points[index - 1][axis]);
    const onward = Math.sign(points[index + 1][axis] - points[index][axis]);
    if (into && into === onward)
      sides.set(
        index,
        (into > 0 ? [before, after] : [after, before]).map((side) => SIDES.indexOf(side)),
      );
    else {
      const turn = turnSides(points[index - 1], points[index], points[index + 1]);
      if (turn) sides.set(index, turn);
    }
  }
  return sides;
}

// The side of a point that faces another point straight across or down from it; null when the
// two are not in line.
function facingSide(point, other) {
  if (Math.abs(point.x - other.x) <= 1.5 && Math.abs(point.y - other.y) > 1.5)
    return other.y > point.y ? 'bottom' : 'top';
  if (Math.abs(point.y - other.y) <= 1.5 && Math.abs(point.x - other.x) > 1.5)
    return other.x > point.x ? 'right' : 'left';
  return null;
}

// A waypoint the line turns at, with the stops before and after both in line with it (a corner
// the author placed): the leg in enters by the side facing the stop before, the leg out leaves by
// the side facing the stop after, so the line turns on the point rather than stepping beside it.
function turnSides(before, point, after) {
  const into = facingSide(point, before),
    onward = facingSide(point, after);
  return into && onward && into !== onward ? [into, onward].map((side) => SIDES.indexOf(side)) : null;
}

// via: each waypoint is a point the router passes through (it blocks nothing), and the line is
// routed leg by leg; joinLegs joins the legs again. The label goes on the longest leg.
// The mark the script drew on a waypoint (a disc, an icon): the line runs straight through it.
function markAt(geometry, point) {
  return (
    (geometry.marks || []).find(
      (mark) =>
        point.x >= mark.x &&
        point.x <= mark.x + mark.w &&
        point.y >= mark.y &&
        point.y <= mark.y + mark.h &&
        mark.w > 0 &&
        mark.h > 0,
    ) || null
  );
}

function addLegs({ model, geometry, rootGroup }, edge, via) {
  edge.waypoints = via.map((point) => ({ x: point.x, y: point.y }));
  const waypoints = via.map((point, index) => {
    const id = `${edge.key}~${index + 1}`,
      node = { id, parent: rootGroup };
    model.nodes.set(id, node);
    // A waypoint with a mark on it is as big as the mark, centred on the waypoint: the legs meet
    // its sides, so the line runs straight across the mark rather than turning under it.
    const mark = markAt(geometry, point);
    const half = mark
      ? {
          w: Math.min(point.x - mark.x, mark.x + mark.w - point.x),
          h: Math.min(point.y - mark.y, mark.y + mark.h - point.y),
        }
      : null;
    const at = half
      ? {
          x: Math.round(point.x - half.w),
          y: Math.round(point.y - half.h),
          w: Math.round(2 * half.w),
          h: Math.round(2 * half.h),
        }
      : { x: Math.round(point.x), y: Math.round(point.y), w: 0, h: 0 };
    geometry.nodes.set(id, { ...at, node, round: true, virtual: true });
    return id;
  });
  const stops = [edge.from, ...waypoints, edge.to],
    count = stops.length - 1;
  const points = stopCentres(geometry, stops),
    labelled = labelLeg(points, count),
    through = throughSides(geometry, points);
  const { override, ...shared } = edge;
  for (let index = 0; index < count; index++) {
    const fixed = {
      ...(through.has(index) ? { out: through.get(index)[1] } : {}),
      ...(through.has(index + 1) ? { in: through.get(index + 1)[0] } : {}),
      ...(index === 0 && override?.out != null ? { out: override.out } : {}),
      ...(index === count - 1 && override?.in != null ? { in: override.in } : {}),
    };
    model.edges.push({
      ...shared,
      id: `${edge.id}~${index}`,
      key: `${edge.key}~${index}`,
      from: stops[index],
      to: stops[index + 1],
      label: index === labelled ? edge.label : '',
      stmt: 0,
      leg: { edge, index, count },
      ...(Object.keys(fixed).length ? { override: fixed } : {}),
    });
  }
}

// Where two upright or level runs meet: the crossing of a vertical and a horizontal one, or,
// for two on one line, the shared point furthest along the second; null where they do not meet.
function meeting([a, b], [c, d]) {
  const within = (value, p, q) => value >= Math.min(p, q) - 0.5 && value <= Math.max(p, q) + 0.5;
  const level = (p, q) => Math.abs(p.y - q.y) < 0.5;
  if (level(a, b) !== level(c, d)) {
    const [h1, h2, v1, v2] = level(a, b) ? [a, b, c, d] : [c, d, a, b];
    return within(v1.x, h1.x, h2.x) && within(h1.y, v1.y, v2.y) ? { x: v1.x, y: h1.y } : null;
  }
  const axis = level(a, b) ? 'y' : 'x',
    along = axis === 'y' ? 'x' : 'y';
  if (Math.abs(a[axis] - c[axis]) >= 0.5) return null;
  const shared = [d, c].find((point) => within(point[along], a[along], b[along]));
  return shared ? { ...shared } : null;
}

// A joined route that comes back onto itself (a waypoint closer to an end than the line's first
// run out of it, so the leg overshoots and turns back) runs on from where it meets itself: the
// loop goes, and nothing new is drawn, as what is left was already part of the route.
function withoutLoops(points) {
  let path = points.map((point) => ({ x: point.x, y: point.y }));
  for (let again = true; again;) {
    again = false;
    for (let j = 2; j < path.length - 1 && !again; j++) {
      for (let i = 0; i < j - 1 && !again; i++) {
        const at = meeting([path[i], path[i + 1]], [path[j], path[j + 1]]);
        if (!at) continue;
        path = [...path.slice(0, i + 1), at, ...path.slice(j + 1)];
        again = true;
      }
    }
  }
  // Points in the middle of a straight run say nothing.
  return path.filter((point, index) => {
    const before = path[index - 1],
      after = path[index + 1];
    if (!before || !after) return true;
    const same = (p, q) => Math.abs(p.x - q.x) < 0.5 && Math.abs(p.y - q.y) < 0.5;
    if (same(point, before)) return false;
    return !(
      (Math.abs(before.x - point.x) < 0.5 && Math.abs(point.x - after.x) < 0.5) ||
      (Math.abs(before.y - point.y) < 0.5 && Math.abs(point.y - after.y) < 0.5)
    );
  });
}

// The legs of a line routed through waypoints, joined back into one route.
function joinLegs(routes) {
  const joined = [],
    legsOf = new Map();
  for (const route of routes) {
    const { leg } = route.edge;
    if (!leg) {
      joined.push(route);
      continue;
    }
    if (!legsOf.has(leg.edge)) legsOf.set(leg.edge, []);
    legsOf.get(leg.edge)[leg.index] = route;
  }
  for (const [edge, legs] of legsOf) {
    const routed = legs.filter(Boolean);
    if (routed.length !== routed[0].edge.leg.count) continue; // a leg failed: reported as unroutable
    joined.push({
      edge,
      // Legs meet at a point, or at the two sides of a waypoint's mark: then the run across it joins them.
      points: withoutLoops(
        legs.flatMap((route, index) => {
          const last = index && legs[index - 1].points.at(-1),
            first = route.points[0];
          const meets = last && Math.abs(last.x - first.x) < 0.5 && Math.abs(last.y - first.y) < 0.5;
          return index && meets ? route.points.slice(1) : route.points;
        }),
      ),
      label: legs.find((route) => route.label)?.label,
      labelCrowded: legs.some((route) => route.labelCrowded),
      labelOff: legs.find((route) => route.labelOff)?.labelOff,
      labelEdges: legs.find((route) => route.labelEdges)?.labelEdges,
      legs: legs.length,
      out: legs[0].out,
      in: legs.at(-1).in,
    });
  }
  return joined;
}

// Where a line joins another line: on the target's straight run nearest the item, at the foot of
// the item's centre on that run (so the joining line meets it square, straight when it can), kept
// off the run's ends and off the target's label.
const JOIN_CLEAR = 12;
function joinPoint(route, centre) {
  const runs = route.points
    .slice(1)
    .map((point, index) => [route.points[index], point])
    .filter(([p, q]) => Math.hypot(q.x - p.x, q.y - p.y) >= 2 * JOIN_CLEAR + 4);
  if (!runs.length) return null;
  const footOn = ([p, q]) => {
    const level = Math.abs(p.y - q.y) < 0.5,
      [lo, hi] = level ? [Math.min(p.x, q.x), Math.max(p.x, q.x)] : [Math.min(p.y, q.y), Math.max(p.y, q.y)];
    const along = Math.min(hi - JOIN_CLEAR, Math.max(lo + JOIN_CLEAR, level ? centre.x : centre.y));
    const point = level ? { x: along, y: p.y } : { x: p.x, y: along };
    return { point, level, lo, hi, distance: Math.hypot(point.x - centre.x, point.y - centre.y) };
  };
  const foot = runs.map(footOn).sort((a, b) => a.distance - b.distance)[0];
  // Clear of the label by as much as a label must be from any other line, so it stays its line's.
  const label = route.label,
    clear = 18;
  const covered = (point) =>
    label &&
    point.x >= label.x - clear &&
    point.x <= label.x + label.w + clear &&
    point.y >= label.y - clear &&
    point.y <= label.y + label.h + clear;
  if (covered(foot.point)) {
    // Step past the label along the run, to whichever side has room.
    const axis = foot.level ? 'x' : 'y',
      [start, size] = foot.level ? [label.x, label.w] : [label.y, label.h];
    const before = start - clear,
      after = start + size + clear;
    const fits = (value) => value >= foot.lo + JOIN_CLEAR && value <= foot.hi - JOIN_CLEAR;
    const value = [before, after]
      .filter(fits)
      .sort((a, b) => Math.abs(a - foot.point[axis]) - Math.abs(b - foot.point[axis]))[0];
    if (value != null) foot.point = { ...foot.point, [axis]: value };
  }
  return { ...foot.point, level: foot.level };
}

// The lines that end on another line, routed once the others are: each to a point on its target.
function routeOntoLines(figure, page, routes, joins) {
  const { boxes, problems } = figure,
    edges = [];
  const keys = routes.map((route) => route.edge.key);
  for (const { call, index } of joins) {
    const name = call.toLine || call.fromLine,
      target = routes.find((route) => route.edge.key === name);
    if (!target) {
      const suggestion = closestName(name, keys);
      problems.push({
        rule: 'unknown-line',
        id: name,
        ...(suggestion ? { suggest: suggestion } : {}),
        hint: 'give the line an "id" and join it as "line:<id>"',
      });
      continue;
    }
    const item = boxes.find((entry) => entry.element === (call.toLine ? call.from : call.to));
    if (!item) continue;
    const centre = { x: item.box.x + item.box.w / 2, y: item.box.y + item.box.h / 2 };
    const point = joinPoint(target, centre);
    if (!point) {
      problems.push({ rule: 'unknown-line', id: name, hint: 'the line has no straight run long enough to join' });
      continue;
    }
    const id = `line:${name}~${index}`,
      node = { id, parent: page.rootGroup };
    page.model.nodes.set(id, node);
    page.geometry.nodes.set(id, {
      x: Math.round(point.x),
      y: Math.round(point.y),
      w: 0,
      h: 0,
      node,
      round: true,
      virtual: true,
    });
    const itemKey = page.keyOf.get(item);
    const key = call.options.id || (call.toLine ? `${itemKey}->line:${name}` : `line:${name}->${itemKey}`);
    const edge = {
      ...edgeOf(call, index, call.toLine ? itemKey : id, call.toLine ? id : itemKey, key, problems),
      join: true,
    };
    // It meets its target square, from the side the item is on.
    const side = point.level ? (centre.y < point.y ? 'top' : 'bottom') : centre.x < point.x ? 'left' : 'right';
    const end = call.toLine ? 'in' : 'out';
    if (edge.override?.[end] == null) edge.override = { ...(edge.override || {}), [end]: SIDES.indexOf(side) };
    edges.push(edge);
  }
  return edges.length ? routeEdges({ ...page.model, edges }, page.geometry, figure.measurer) : [];
}

export function routeConnections(figure, size) {
  const { boxes, texts, drawings, edges: allCalls, problems } = figure;
  if (!allCalls.length) return [];
  const { previous } = figure.options;
  // The lines that end on another line wait for it to be routed.
  const joins = [];
  allCalls.forEach((call, index) => (call.toLine || call.fromLine) && joins.push({ call, index }));
  // Connections that end on a line in the page (buses.js) are laid out by rule.
  const buses = busesOf(figure, allCalls),
    busParts = [];
  const page = pageModel({ boxes, texts, drawings, calls: allCalls, problems, previous, size, buses });
  const boxOf = (element) => boxes.find((entry) => entry.element === element);
  const repeats = new Map();
  allCalls.forEach((call, index) => {
    if (call.toLine || call.fromLine) return;
    const fromBox = boxOf(call.from),
      toBox = boxOf(call.to);
    if (!fromBox || !toBox) {
      const missing = fromBox ? call.to : call.from;
      problems.push({ rule: 'unknown-id', id: missing.id || '(element without id)' });
      return;
    }
    const from = page.keyOf.get(fromBox),
      to = page.keyOf.get(toBox);
    // A second line between the same boxes is told apart by its number: a->b#2.
    const base = call.options.id || `${from}->${to}`,
      repeat = (repeats.get(base) || 0) + 1;
    repeats.set(base, repeat);
    const edge = edgeOf(call, index, from, to, repeat > 1 ? `${base}#${repeat}` : base, problems);
    if (buses.has(call.from) || buses.has(call.to)) busParts.push({ call, edge });
    else if (call.via.length) addLegs(page, edge, call.via);
    else page.model.edges.push(edge);
  });
  const nodes = [...page.geometry.nodes]
    .filter(([, rect]) => !rect.virtual)
    .map(([key, rect]) => ({ key, ...extentOf(rect) }));
  const onBuses = routeBuses(figure, buses, busParts, nodes);
  page.geometry.taken = [...page.geometry.taken, ...runsOfBuses(buses, onBuses)];
  page.model.prebuilt = onBuses;
  const routes = joinLegs(routeEdges(page.model, page.geometry, figure.measurer));
  return joins.length ? [...routes, ...routeOntoLines(figure, page, routes, joins)] : routes;
}

// For --debug: the routes and the router's log, on the page for the CLI to read.
export function exposeRoutes(routes) {
  window.__debug = {
    log: globalThis.__routeLog,
    hard: globalThis.__routeHard,
    routes: routes.map((route) => ({
      from: route.edge.from,
      to: route.edge.to,
      points: route.points.map((point) => [Math.round(point.x), Math.round(point.y)]),
    })),
  };
}
