// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The script's connections, routed by route.js round the page's boxes.
import { routeEdges } from '../route/route.js';
import { SIDES } from '../route/geometry.js';
import { endsOf } from '../page/markers.js';
import { pageModel } from './page-model.js';

// The sides a line leaves and enters by, where the author fixed them, as route.js's numbers.
function sidesFixed(options, problems) {
  for (const end of ['out', 'in']) {
    if (options[end] == null || SIDES.includes(options[end])) continue;
    problems.push({
      rule: 'bad-option', option: end, value: String(options[end]),
      hint: 'a side: top, right, bottom or left',
    });
  }
  const fixed = ['out', 'in'].filter(end => SIDES.includes(options[end]));
  return Object.fromEntries(fixed.map(end => [end, SIDES.indexOf(options[end])]));
}

// The end a line's label sits near, 'from' or 'to'; by default, none: the middle.
function nearEnd(options, problems) {
  if (options.near == null || ['from', 'to'].includes(options.near)) return options.near || null;
  problems.push({ rule: 'bad-option', option: 'near', value: String(options.near), hint: 'from or to' });
  return null;
}

// The step an element appears in: its own, or that of the stepped box it sits in.
const stepIn = element => Number(element.closest('[data-step]')?.getAttribute('data-step')) || 0;

// A connection as a route.js edge between the boxes named from and to.
function edgeOf(call, index, from, to, key, problems) {
  const { options } = call;
  const override = sidesFixed(options, problems);
  // A line to or from a disabled part is disabled too: grey and dashed, like the part.
  const off = !!options.disabled || [call.from, call.to].some(element => element.closest('.disabled'));
  const ends = endsOf(options, true, problems);
  if (off && !ends.dash) ends.dash = '5 4';
  return {
    id: `e${index}`, key, from, to, label: options.label || '', near: nearEnd(options, problems), ends, off,
    // A line appears with the later of its two ends.
    step: Math.max(stepIn(call.from), stepIn(call.to)),
    flow: !!options.flow, accent: !!options.accent, color: options.color, width: options.width,
    stmt: call.statement,
    ...(Object.keys(override).length ? { override } : {}),
  };
}

// The centre of each stop of a line: its ends' boxes and its waypoints; null where one is unknown.
function stopCentres(geometry, stops) {
  const centre = id => {
    const box = geometry.nodes.get(id) || geometry.groups.get(id);
    return box && { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  };
  const points = stops.map(centre);
  return points.some(point => !point) ? null : points;
}

// The leg that carries a line's label: the longest from stop to stop, so the label has room (a
// waypoint on a boundary leaves a short leg beside it). The middle leg when a stop is unknown.
function labelLeg(points, count) {
  if (!points) return count >> 1;
  const lengths = points.slice(1).map((point, index) => Math.abs(point.x - points[index].x) + Math.abs(point.y - points[index].y));
  return lengths.indexOf(Math.max(...lengths));
}

// A waypoint the line runs on through, the stops before and after it on either side of it along
// the line's main direction, is passed straight: the leg into it enters by the side facing the
// stop before, the leg out leaves by the opposite side. Free to turn there, a leg could leave it
// backwards and loop round it (a waypoint on a boundary between two items in a row).
function throughSides(points) {
  const sides = new Map();
  if (!points) return sides;
  const first = points[0], last = points.at(-1);
  const across = Math.abs(last.x - first.x) >= Math.abs(last.y - first.y);
  const [axis, before, after] = across ? ['x', 'left', 'right'] : ['y', 'top', 'bottom'];
  for (let index = 1; index < points.length - 1; index++) {
    const into = Math.sign(points[index][axis] - points[index - 1][axis]);
    const onward = Math.sign(points[index + 1][axis] - points[index][axis]);
    if (into && into === onward) sides.set(index, (into > 0 ? [before, after] : [after, before]).map(side => SIDES.indexOf(side)));
  }
  return sides;
}

// via: each waypoint is a point the router passes through (it blocks nothing), and the line is
// routed leg by leg; joinLegs joins the legs again. The label goes on the longest leg.
function addLegs({ model, geometry, rootGroup }, edge, via) {
  const waypoints = via.map((point, index) => {
    const id = `${edge.key}~${index + 1}`, node = { id, parent: rootGroup };
    model.nodes.set(id, node);
    const at = { x: Math.round(point.x), y: Math.round(point.y), w: 0, h: 0 };
    geometry.nodes.set(id, { ...at, node, round: true, virtual: true });
    return id;
  });
  const stops = [edge.from, ...waypoints, edge.to], count = stops.length - 1;
  const points = stopCentres(geometry, stops), labelled = labelLeg(points, count), through = throughSides(points);
  const { override, ...shared } = edge;
  for (let index = 0; index < count; index++) {
    const fixed = {
      ...(through.has(index) ? { out: through.get(index)[1] } : {}),
      ...(through.has(index + 1) ? { in: through.get(index + 1)[0] } : {}),
      ...(index === 0 && override?.out != null ? { out: override.out } : {}),
      ...(index === count - 1 && override?.in != null ? { in: override.in } : {}),
    };
    model.edges.push({
      ...shared, id: `${edge.id}~${index}`, key: `${edge.key}~${index}`,
      from: stops[index], to: stops[index + 1],
      label: index === labelled ? edge.label : '', stmt: 0, leg: { edge, index, count },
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
  const axis = level(a, b) ? 'y' : 'x', along = axis === 'y' ? 'x' : 'y';
  if (Math.abs(a[axis] - c[axis]) >= 0.5) return null;
  const shared = [d, c].find(point => within(point[along], a[along], b[along]));
  return shared ? { ...shared } : null;
}

// A joined route that comes back onto itself (a waypoint closer to an end than the line's first
// run out of it, so the leg overshoots and turns back) runs on from where it meets itself: the
// loop goes, and nothing new is drawn, as what is left was already part of the route.
function withoutLoops(points) {
  let path = points.map(point => ({ x: point.x, y: point.y }));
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
    const before = path[index - 1], after = path[index + 1];
    if (!before || !after) return true;
    const same = (p, q) => Math.abs(p.x - q.x) < 0.5 && Math.abs(p.y - q.y) < 0.5;
    if (same(point, before)) return false;
    return !((Math.abs(before.x - point.x) < 0.5 && Math.abs(point.x - after.x) < 0.5)
      || (Math.abs(before.y - point.y) < 0.5 && Math.abs(point.y - after.y) < 0.5));
  });
}

// The legs of a line routed through waypoints, joined back into one route.
function joinLegs(routes) {
  const joined = [], legsOf = new Map();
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
    if (routed.length !== routed[0].edge.leg.count) continue;   // a leg failed: reported as unroutable
    joined.push({
      edge,
      points: withoutLoops(legs.flatMap((route, index) => (index ? route.points.slice(1) : route.points))),
      label: legs.find(route => route.label)?.label,
      labelCrowded: legs.some(route => route.labelCrowded),
      legs: legs.length,
      out: legs[0].out,
      in: legs.at(-1).in,
    });
  }
  return joined;
}

export function routeConnections(figure, size) {
  const { boxes, texts, drawings, edges: calls, problems } = figure;
  if (!calls.length) return [];
  const { previous } = figure.options;
  const page = pageModel({ boxes, texts, drawings, calls, problems, previous, size });
  const boxOf = element => boxes.find(entry => entry.element === element);
  const repeats = new Map();
  calls.forEach((call, index) => {
    const fromBox = boxOf(call.from), toBox = boxOf(call.to);
    if (!fromBox || !toBox) {
      const missing = fromBox ? call.to : call.from;
      problems.push({ rule: 'unknown-id', id: missing.id || '(element without id)' });
      return;
    }
    const from = page.keyOf.get(fromBox), to = page.keyOf.get(toBox);
    // A second line between the same boxes is told apart by its number: a->b#2.
    const base = call.options.id || `${from}->${to}`, repeat = (repeats.get(base) || 0) + 1;
    repeats.set(base, repeat);
    const edge = edgeOf(call, index, from, to, repeat > 1 ? `${base}#${repeat}` : base, problems);
    if (call.via.length) addLegs(page, edge, call.via);
    else page.model.edges.push(edge);
  });
  return joinLegs(routeEdges(page.model, page.geometry, figure.measurer));
}

// For --debug: the routes and the router's log, on the page for the CLI to read.
export function exposeRoutes(routes) {
  window.__debug = {
    log: globalThis.__routeLog,
    hard: globalThis.__routeHard,
    routes: routes.map(route => ({
      from: route.edge.from, to: route.edge.to,
      points: route.points.map(point => [Math.round(point.x), Math.round(point.y)]),
    })),
  };
}
