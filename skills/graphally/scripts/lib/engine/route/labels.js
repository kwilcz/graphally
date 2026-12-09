// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Line labels, each where it collides with nothing: near the middle of its line (or the end it is
// near), above or below a horizontal run, beside an upright one, or on the line itself in a narrow
// channel.
import { T } from '../style.js';
import { intersects } from './geometry.js';
import { readsAsOther, runsOf } from '../shared/label-line.js';
import { inkOf } from '../checks/boxes.js';

// What a label may not cover: nodes (their routing margin aside), drawn lines, the script's marks
// (a lock where a line crosses a boundary), and the borders of boxes, which a label straddling
// them would read as part of.
// What of an obstacle a label keeps off: an unframed item's icon and words, 6px clear, so a label
// may sit in the empty room of its box but not against its name, where it would read as part of
// it; a framed one's box.
const WORDS_CLEAR = 6;
function solidOf(o, inner) {
  if (o.parts)
    return o.parts.map((part) => ({
      x: part.x - WORDS_CLEAR,
      y: part.y - WORDS_CLEAR,
      w: part.w + 2 * WORDS_CLEAR,
      h: part.h + 2 * WORDS_CLEAR,
    }));
  return [
    {
      x: o.x + (o.node ? inner : 0),
      y: o.y + (o.node ? inner : 0),
      w: o.w - (o.node ? 2 * inner : 0),
      h: o.h - (o.node ? 2 * inner : 0),
    },
  ];
}

function blocksOf(router) {
  const { geometry, obstacles, clearance } = router,
    inner = clearance - 3,
    edge = 3;
  const blocks = obstacles.flatMap((o) => solidOf(o, inner));
  // The runs of lines laid out by rule are routes, kept off as lines are, not as drawn lines.
  for (const run of (geometry.taken || []).filter((each) => !each.placed)) {
    const x = Math.min(run.x1, run.x2) - 3,
      y = Math.min(run.y1, run.y2) - 3;
    blocks.push({ x, y, w: Math.abs(run.x2 - run.x1) + 6, h: Math.abs(run.y2 - run.y1) + 6 });
  }
  for (const mark of geometry.marks || []) blocks.push({ x: mark.x - 2, y: mark.y - 2, w: mark.w + 4, h: mark.h + 4 });
  for (const rect of geometry.groups.values()) {
    if (rect.group.style === 'plain') continue;
    blocks.push({ x: rect.x - edge, y: rect.y - edge, w: rect.w + 2 * edge, h: 2 * edge });
    blocks.push({ x: rect.x - edge, y: rect.y + rect.h - edge, w: rect.w + 2 * edge, h: 2 * edge });
    if (rect.lane) continue;
    blocks.push({ x: rect.x - edge, y: rect.y - edge, w: 2 * edge, h: rect.h + 2 * edge });
    blocks.push({ x: rect.x + rect.w - edge, y: rect.y - edge, w: 2 * edge, h: rect.h + 2 * edge });
  }
  return blocks;
}

// A label's letters keep this far off an edge the page paints (a field's border, the end of a
// fill; connect/page-model.js): its halo takes half, and the edge stays a line of its own.
export const EDGE_CLEAR = 4;

// How far a label's letters lie from an edge, below 0 how far across it they reach: its box less
// the room above and below its letters (inset), which keeps it off an edge above or below it
// less than off one beside it.
function edgeClearance(spot, edge) {
  const ink = { x: spot.x, w: spot.w, y: spot.y + spot.inset.top, h: spot.h - spot.inset.top - spot.inset.bottom };
  if (intersects(ink, edge)) {
    const out = (start, size) => Math.min(edge[start] + edge[size] - ink[start], ink[start] + ink[size] - edge[start]);
    return -Math.min(out('x', 'w'), out('y', 'h'));
  }
  const dx = Math.max(0, edge.x - (ink.x + ink.w), ink.x - (edge.x + edge.w)),
    dy = Math.max(0, edge.y - (ink.y + ink.h), ink.y - (edge.y + edge.h));
  return Math.hypot(dx, dy);
}

// The edges a spot's letters come within EDGE_CLEAR of, nearest first, each with how far off it
// they are; null when none.
function edgesNear(edges, spot) {
  const near = edges
    .map((edge) => ({ edge, clear: edgeClearance(spot, edge) }))
    .filter((each) => each.clear < EDGE_CLEAR)
    .sort((a, b) => a.clear - b.clear);
  return near.length ? near : null;
}

// The room above and below a label's letters in its box (checks/boxes.js reads letters alike).
function insetOf(measurer, text, h) {
  const base = measurer.baseline(0, h, T.edge),
    ink = inkOf({ text, base, size: measurer.size(T.edge) });
  return { top: Math.max(0, ink.y), bottom: Math.max(0, h - ink.y - ink.h) };
}

const runLength = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function routeLength(points) {
  let total = 0;
  for (let index = 1; index < points.length; index++) total += runLength(points[index], points[index - 1]);
  return total;
}

// Every few pixels along a run, its middle first.
function fractionsAlong(length) {
  const fractions = [0.5];
  for (let d = 6; d < length / 2; d += 6) fractions.push(0.5 - d / length, 0.5 + d / length);
  return fractions;
}

// Every few pixels along a run, its ends aside: for a label near one end of the line, which the
// scores order.
function fractionsAcross(length) {
  const fractions = [];
  for (let d = 9; d <= length - 9; d += 6) fractions.push(d / length);
  return fractions;
}

// The places for a label at a fraction along a run: above or below a horizontal run, beside an
// upright one, or on the line itself, its halo interrupting it, in a narrow channel. A label
// near one end scores by its distance from that end (away, a share of the line's length).
function spotsAt(run, t, { w: width, h: height }, away = null) {
  const { a, b, length, middle, horizontal } = run;
  const cx = a.x + (b.x - a.x) * t,
    cy = a.y + (b.y - a.y) * t;
  const score = away ?? middle + Math.abs(t - 0.5) * 0.4;
  const at = (x, y, extra, inline) => ({ x, y, w: width, h: height, score: score + extra, along: [a, b], ...inline });
  const spots = [];
  // Above or below a level run is a label's best place, so a short run takes one a little longer
  // than itself, overhanging its ends.
  if (horizontal && length >= Math.min(width + 16, width * 0.75 + 24, width * 0.8)) {
    spots.push(at(cx - width / 2, cy - height - 3, 0), at(cx - width / 2, cy + 4, 0.15));
  }
  if (!horizontal && length >= height + 16) {
    const beside = (side) => ({ side, runX: cx });
    spots.push(
      at(cx + 7, cy - height / 2, 0.25, beside('right')),
      at(cx - 7 - width, cy - height / 2, 0.35, beside('left')),
    );
  }
  if (!horizontal && length >= height + 24) spots.push(at(cx - width / 2, cy - height / 2, 0.6, { inline: true }));
  if (horizontal && length >= width + 24) spots.push(at(cx - width / 2, cy - height / 2, 0.7, { inline: true }));
  return spots;
}

// The places a label may go on a route, best first: lower scores lie nearer the line's middle,
// or the end it is near ('from' or 'to'), and on the better side of it. Runs shorter than 18px
// hold none.
function candidatesOf(points, size, near) {
  const total = routeLength(points) || 1,
    candidates = [],
    aim = { from: 0, to: total }[near];
  let travelled = 0;
  for (let s = 0; s + 1 < points.length; s++) {
    const a = points[s],
      b = points[s + 1],
      length = runLength(a, b),
      start = travelled;
    const middle = Math.abs(travelled + length / 2 - total / 2) / total;
    travelled += length;
    const run = { a, b, length, middle, horizontal: Math.abs(a.y - b.y) < 0.01 };
    if (length < 18) continue;
    const spots =
      aim === undefined
        ? fractionsAlong(length).flatMap((t) => spotsAt(run, t, size))
        : fractionsAcross(length).flatMap((t) => spotsAt(run, t, size, Math.abs(start + t * length - aim) / total));
    candidates.push(...spots);
  }
  return candidates.sort((a, b) => a.score - b.score);
}

// A label keeps this far off the runs of its line other than the one it is beside.
const OWN_CLEAR = 3;

// Two straight runs on one track (level at one height, or upright at one x).
const onTrack = ([p, q], [a, b]) =>
  Math.abs(p.y - q.y) < 0.5 && Math.abs(a.y - b.y) < 0.5
    ? Math.abs(p.y - a.y) < 0.5
    : Math.abs(p.x - q.x) < 0.5 && Math.abs(a.x - b.x) < 0.5 && Math.abs(p.x - a.x) < 0.5;

// Each run of a line, widened by 6px: another label there would read as on that line.
const nearBoxes = (points) =>
  points.slice(1).map((q, index) => {
    const p = points[index],
      x = Math.min(p.x, q.x) - 6,
      y = Math.min(p.y, q.y) - 6;
    return { x, y, w: Math.abs(p.x - q.x) + 12, h: Math.abs(p.y - q.y) + 12 };
  });
const covered = (spot, rects) => rects.filter((rect) => intersects(spot, rect)).length;

// Where labels may go: what blocks them, the labels placed so far, and the lines near each route.
class LabelSpace {
  constructor(router, routes) {
    this.geometry = router.geometry;
    this.obstacles = router.obstacles;
    this.solids = router.obstacles.flatMap((o) =>
      solidOf(o, router.clearance - 3).map((rect) => ({ ...rect, node: o.node, id: o.id })),
    );
    this.blocks = blocksOf(router);
    this.edges = router.geometry.paintedEdges || [];
    this.placed = [];
    this.nearLines = routes.map((route) => nearBoxes(route.points));
    // Each route's own runs and those of the lines it merges with (its tree), as drawn: a label
    // beside one run must not lie across another, nor crowd it at a bend.
    this.ownRuns = routes.map((route) =>
      routes
        .filter((other) => other === route || (route.tree && other.tree === route.tree))
        .flatMap((other) => runsOf(other.points)),
    );
    // Each route as a line a label reads as: its runs, its tree, and the line it is a leg of.
    this.lines = routes.map((route) => ({
      runs: runsOf(route.points),
      tree: route.tree,
      line: route.edge.leg?.edge || route.edge,
    }));
  }

  // A spot where the label may read as another line's (shared/label-line.js): the routed lines
  // are checked the same way, so a label is put there only when no better place is free. The
  // legs of a line through via points are one line; a tree's lines share their label.
  strays(spot, index) {
    const mine = this.lines[index],
      own = this.lines.filter((each) => each.line === mine.line).flatMap((each) => each.runs);
    const another = (each) => each.line !== mine.line && !(mine.tree && mine.tree === each.tree) && each.runs.length;
    return this.lines.some((each) => another(each) && readsAsOther(spot, own, each.runs));
  }

  // A label off its line (not on it, halo and all) that lies across its own line elsewhere, or
  // within OWN_CLEAR of another of its runs (or of its tree's), where its halo cuts the bend.
  crossesOwn(spot, index) {
    if (spot.inline) return false;
    return this.ownRuns[index].some(([p, q]) => {
      const margin = spot.along && onTrack([p, q], spot.along) ? 1 : OWN_CLEAR;
      const x = Math.min(p.x, q.x) - margin,
        y = Math.min(p.y, q.y) - margin;
      return intersects(spot, { x, y, w: Math.abs(p.x - q.x) + 2 * margin, h: Math.abs(p.y - q.y) + 2 * margin });
    });
  }

  offPage(r) {
    const { width, height } = this.geometry;
    return r.x < 2 || r.y < 2 || r.x + r.w > width - 2 || r.y + r.h > height - 2;
  }

  hits(r) {
    return this.blocks.some((b) => intersects(r, b)) || this.placed.some((b) => intersects(r, b)) || this.offPage(r);
  }

  // Within EDGE_CLEAR of an edge the page paints, where the label's halo cuts it.
  onEdge(spot) {
    return this.edges.some((edge) => edgeClearance(spot, edge) < EDGE_CLEAR);
  }

  crossesLine(spot, index) {
    return this.nearLines.some((boxes, other) => other !== index && boxes.some((b) => intersects(spot, b)));
  }

  // Best: touches nothing. Next: lies over another line (its halo cuts the line). Of either,
  // first a spot where the label reads as its own line's, and of those first one beside its line
  // clear of the edges the page paints (a label on its line stays the last resort it is): a label
  // on an edge still reads as its line's, so the check names it.
  cleanSpot(candidates, index) {
    const free = (c) => !this.hits(c) && !this.crossesOwn(c, index),
      clear = (c) => free(c) && !this.crossesLine(c, index),
      own = (c) => !this.strays(c, index),
      offEdges = (c) => !c.inline && !this.onEdge(c);
    for (const place of [clear, free]) {
      const spot =
        candidates.find((c) => place(c) && own(c) && offEdges(c)) ||
        candidates.find((c) => place(c) && own(c)) ||
        candidates.find((c) => place(c) && offEdges(c)) ||
        candidates.find(place);
      if (spot) return spot;
    }
    return null;
  }

  // Nowhere clean: the spot that covers the least, text and boxes weighing most; one where the
  // label may read as another line's weighs more than a box's border, less than a box.
  leastCovering(candidates, index) {
    const cost = (c) =>
      10 * covered(c, this.solids) +
      10 * covered(c, this.placed) +
      3 * covered(c, this.blocks) +
      (this.onEdge(c) ? 3 : 0) +
      (this.crossesLine(c, index) ? 1 : 0) +
      (this.crossesOwn(c, index) ? 10 : 0) +
      (this.strays(c, index) ? 8 : 0) +
      c.score +
      (this.offPage(c) ? 100 : 0);
    return candidates.reduce((best, c) => (!best || cost(c) < cost(best) ? c : best), null);
  }

  // Only a label over a node, over an obstacle whose id has a '#', over another label or across
  // a line the script drew (a separator) is a problem worth a re-render; touching a box border
  // is the best the space allows.
  isCrowded(spot) {
    return (
      this.solids.some((o) => intersects(spot, o) && (o.node || o.id.includes('#'))) ||
      this.placed.some((b) => intersects(spot, b)) ||
      this.overDrawnLine(spot)
    );
  }

  // Over a line the script drew (a separator).
  overDrawnLine(spot) {
    return (this.geometry.taken || []).some(
      (run) =>
        !run.placed &&
        intersects(spot, {
          x: Math.min(run.x1, run.x2) - 1,
          y: Math.min(run.y1, run.y2) - 1,
          w: Math.abs(run.x2 - run.x1) + 2,
          h: Math.abs(run.y2 - run.y1) + 2,
        }),
    );
  }

  // A placed label keeps its neighbours a little apart.
  place(spot) {
    this.placed.push(this.margin(spot));
  }

  margin(spot) {
    return { x: spot.x - 4, y: spot.y - 1, w: spot.w + 8, h: spot.h + 2 };
  }

  // A label's spot on the other side of its upright run, at the same height, when it is clean.
  otherSide(route, index, side) {
    const spot = route.labelSpot,
      x = side === 'left' ? spot.runX - 7 - spot.w : spot.runX + 7;
    const there = { ...spot, x, side };
    const own = this.placed[spot.placed];
    this.placed[spot.placed] = { x: -1e6, y: -1e6, w: 0, h: 0 };
    const clean =
      !this.hits(there) && !this.crossesOwn(there, index) && !this.crossesLine(there, index) && !this.onEdge(there);
    this.placed[spot.placed] = own;
    return clean ? there : null;
  }

  move(route, spot) {
    delete route.labelOff;
    delete route.labelEdges;
    this.placed[spot.placed] = this.margin(spot);
    route.labelSpot = spot;
    route.label = { ...route.label, x: spot.x, y: spot.y };
  }
}

// With no candidate at all: the middle between the line's ends.
function middleSpot(points, { w, h }) {
  const a = points[0],
    b = points.at(-1);
  return { x: (a.x + b.x) / 2 - w / 2, y: (a.y + b.y) / 2 - h / 2, w, h };
}

// A label near one end of its line ("near": "from") keeps NEAR_GAP clear of the box at that end,
// as any label keeps clear of a figure's words, so that it reads as the line's and not as part
// of the box: a place closer to the box moves out to that gap, along the line.
const NEAR_GAP = 6;
function clearOfEnd(router, edge, candidates) {
  const rect = edge.near && router.rectOf(edge.near === 'from' ? edge.from : edge.to);
  if (!rect || rect.virtual || rect.parts) return candidates;
  const kept = { x: rect.x - NEAR_GAP, y: rect.y - NEAR_GAP, w: rect.w + 2 * NEAR_GAP, h: rect.h + 2 * NEAR_GAP };
  const beside = (c) => c.y < rect.y + rect.h && c.y + c.h > rect.y;
  return candidates.map((c) => {
    if (!intersects(c, kept)) return c;
    if (beside(c)) return { ...c, x: c.x + c.w / 2 > rect.x + rect.w / 2 ? kept.x + kept.w : kept.x - c.w };
    return { ...c, y: c.y + c.h / 2 > rect.y + rect.h / 2 ? kept.y + kept.h : kept.y - c.h };
  });
}

// A label beside a level run wants the run 8px longer than itself at each end; beside an upright
// one, 9px (page/room.js asks the gaps for as much).
const LEVEL_CLEAR = 16;
const UPRIGHT_CLEAR = 18;

// A label with no clean place, drawn where it covers least: what it covers that reads wrong (a
// box or its words, text, another label, a line the script drew; a border, a line passing by or
// its own line under its halo is the best a tight space allows, and the page's edge is text-cut),
// the room it needs beside its line along the line's longer runs, and the longest such run. Null
// when it covers nothing that reads wrong.
function offLine(space, points, size, spot) {
  const over = [
    ...space.solids.filter((o) => intersects(spot, o)).map((o) => o.id.replace(/#.*/, '')),
    ...(space.placed.some((b) => intersects(spot, b)) ? ['another label'] : []),
    ...(space.overDrawnLine(spot) ? ['a line the script drew'] : []),
  ];
  if (!over.length) return null;
  const runs = points
    .slice(1)
    .map((q, i) => ({ length: runLength(points[i], q), level: Math.abs(points[i].y - q.y) < 0.01 }));
  const longest = (level) =>
    Math.floor(Math.max(0, ...runs.filter((run) => run.level === level).map((run) => run.length)));
  const level = longest(true) >= longest(false);
  const needs = level ? Math.ceil(size.w) + LEVEL_CLEAR : Math.ceil(size.h) + UPRIGHT_CLEAR;
  return { level, needs, longest: longest(level), over: [...new Set(over)].slice(0, 2) };
}

function placeLabel(space, route, index, size, router) {
  // A line laid out by rule takes its label on the run it gives (connect/buses.js).
  const points = route.labelPoints || route.points,
    inset = insetOf(router.measurer, route.edge.label, size.h);
  const candidates = clearOfEnd(router, route.edge, candidatesOf(points, size, route.edge.near)).map((c) => ({
    ...c,
    inset,
  }));
  let spot = space.cleanSpot(candidates, index);
  if (!spot) {
    spot = space.leastCovering(candidates, index) || { ...middleSpot(points, size), inset };
    route.labelCrowded = space.isCrowded(spot);
    route.labelOff = offLine(space, points, size, spot);
  }
  // Clear of what reads wrong, it may still lie on an edge the page paints: the check names it.
  route.labelEdges = route.labelOff ? null : edgesNear(space.edges, spot);
  space.place(spot);
  route.label = { text: route.edge.label, x: spot.x, y: spot.y, w: size.w, h: size.h };
  route.labelSpot = { ...spot, placed: space.placed.length - 1 };
}

// Labels beside the upright runs of one column sit on one side of it: where one has to sit left
// (a box or a line takes its right), the others move left too when their left is free; else it
// moves right when its right is free. The right is the default, as an upright line's label reads
// after it.
function oneSidePerColumn(space, routes) {
  const columns = new Map();
  routes.forEach((route, index) => {
    const spot = route.labelSpot;
    if (!spot?.side || spot.inline) return;
    const key = Math.round(spot.runX);
    if (!columns.has(key)) columns.set(key, []);
    columns.get(key).push(index);
  });
  for (const members of columns.values()) {
    const sides = new Set(members.map((index) => routes[index].labelSpot.side));
    if (sides.size < 2) continue;
    for (const side of ['left', 'right']) {
      const moving = members.filter((index) => routes[index].labelSpot.side !== side);
      const moved = moving.map((index) => space.otherSide(routes[index], index, side));
      if (moved.some((spot) => !spot)) continue;
      moving.forEach((index, k) => space.move(routes[index], moved[k]));
      break;
    }
  }
}

// Longest labels first: they have the fewest places to go. The lines of a bundle that merged
// into one tree carry one label, drawn on the first of them to be placed; a line of the bundle
// that runs on its own keeps its label. Then each column's labels are put on one side.
export function placeLabels(router, routes) {
  // A label is as wide and as tall as it measures, in the lines' label font.
  const space = new LabelSpace(router, routes),
    { measurer } = router;
  const widthOf = (edge) => measurer.width(edge.label, T.edge),
    height = Math.ceil(measurer.text('Hg', T.edge).h);
  const order = routes
    .map((route, index) => index)
    .filter((index) => routes[index].edge.label)
    .sort((a, b) => widthOf(routes[b].edge) - widthOf(routes[a].edge));
  // The lines of a tree share its one label (the lines to a thin element keep each theirs,
  // connect/buses.js). One written apart from the line whose label is drawn had a label of its
  // own: the render says so.
  const labelledTrees = new Map();
  for (const index of order) {
    const { tree, edge, placed } = routes[index];
    const shared = tree && !placed ? labelledTrees.get(tree) : null;
    if (shared) {
      if (shared.edge.stmt !== edge.stmt) sharedLabel(router.model.problems, edge, shared.edge);
      continue;
    }
    if (tree && !placed) labelledTrees.set(tree, routes[index]);
    placeLabel(space, routes[index], index, { w: widthOf(edge), h: height }, router);
  }
  oneSidePerColumn(space, routes);
}

// A line's label left out because its line merged with another line labelled alike.
function sharedLabel(problems, edge, drawn) {
  problems.push({
    rule: 'label-shared',
    warn: true,
    line: edge.key,
    label: edge.label,
    on: drawn.key,
    hint:
      `lines labelled alike that meet one box merge into one trunk and show their label once, on ${drawn.key}: ` +
      'to label each branch, place a trunk of your own (a thin element with an id, w-0.5 self-stretch) and connect each box to it, ' +
      'each connection with its label; or tell them apart with another label, colour or dash',
  });
}
