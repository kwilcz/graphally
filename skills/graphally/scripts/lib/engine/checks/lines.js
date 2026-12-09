// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Checks on the routed lines and the script's drawn lines: what reads wrong once drawn.
import { endsOf } from '../page/markers.js';
import { pointsOfPath } from '../page/page-size.js';
import { listAt, pairsOf } from '../shared/maps.js';
import { TRUNK } from '../route/costs.js';
import { lineWidth } from '../page/line-ends.js';
import { columnSpill, inkOf, nameOf, overflowFix, overflowedBoxOf } from './boxes.js';
import { crampedOf, STRAIGHT_ROOM } from '../page/room.js';
import { markRects } from '../connect/page-model.js';
import { anchorOf, middleOf } from '../shared/text-mark.js';
import { gap, readsAsOther, runsOf } from '../shared/label-line.js';
import { EDGE_CLEAR } from '../route/labels.js';

// An end mark needs a run this long before it, or it sits on the bend.
const SHORTEST_END = 12;

const distance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);
const segmentsOf = runsOf;
const isStraight = ([from, to]) => Math.abs(from.x - to.x) < 0.5 || Math.abs(from.y - to.y) < 0.5;

// A label with no clean place beside its line, drawn over a box or its words, text, another label
// or a line the script drew (route/labels.js), after a flex or grid gap between the line's two boxes was
// widened for it where one could be (page/room.js): named with what it covers and the room it
// needs beside its line.
function crowdedLabels(routes, problems) {
  for (const route of routes) {
    const off = route.labelOff;
    if (!off || !route.label) continue;
    const over = off.over.join(' and '),
      run = off.level ? 'a level' : 'an upright';
    const room = off.longest < off.needs ? { room: `${off.longest}px`, needs: `${off.needs}px` } : {};
    problems.push({
      rule: 'label-crowded',
      edge: lineName(routes, route),
      label: route.edge.label,
      ...room,
      hint: room.needs
        ? `the label needs ${run} run of ${off.needs}px beside its line and the longest is ${off.longest}px, so it is drawn over ${over}: ` +
          `make that run ${off.needs - off.longest}px longer (move the boxes apart), or shorten the label`
        : `every place beside its line is taken, so the label is drawn over ${over}: move what stands there, or give the line out, in or via`,
    });
  }
}

// A label with no place beside its line clear of the edges the page paints (a field's or a card's
// border, the end of a fill), drawn across one or within EDGE_CLEAR of it, where its halo cuts the
// edge: named with the edge's box and how much further apart the two must be. A label is placed
// clear of them where its line has room (route/labels.js), so what is reported had none.
function labelsOnEdges(routes, problems) {
  const whereOn = ({ edge, clear }) => {
    const gap = Math.round(clear),
      side = `the ${edge.side} edge of ${nameOf(edge.element)}`;
    return gap < 0 ? `run ${-gap}px across ${side}` : gap > 0 ? `are ${gap}px from ${side}` : `touch ${side}`;
  };
  for (const route of routes) {
    const near = route.labelEdges;
    if (!near || !route.label) continue;
    const [{ edge, clear }] = near,
      needs = Math.ceil(EDGE_CLEAR - clear);
    problems.push({
      rule: 'label-on-edge',
      warn: true,
      label: route.edge.label,
      box: nameOf(edge.element),
      side: edge.side,
      gap: `${Math.round(clear)}px`,
      needs: `${needs}px`,
      hint:
        `the label's letters ${near.slice(0, 2).map(whereOn).join(' and ')}, and no place beside its line keeps the ${EDGE_CLEAR}px a label needs off an edge: ` +
        `move that edge and the line ${needs}px further apart (the box's margin or size, the gap between the boxes the line joins), or shorten the label`,
    });
  }
}

// An element of the page by the router's name for it, when it has an id.
const elementOf = (figure, key) =>
  key && !/[@~]|^text /.test(key) ? figure.root.querySelector(`#${CSS.escape(key)}`) : null;

// Why an element reaches into the gap beside it, when it is wider than its grid column.
function spillOf(figure, key) {
  const spill = columnSpill(elementOf(figure, key));
  return spill > 1
    ? `; ${key} is ${spill}px wider than its grid column and reaches into the gap: narrow it (w-full, min-w-0, a smaller width) or widen the column`
    : '';
}

// A line between two boxes that face each other across a gap too narrow for it runs round one of
// them; room.js widened the gap of the flex or grid container that holds them where it could, so
// what is reported had none to widen.
function crampedLines(figure, routes) {
  const blocked = new Set(figure.problems.filter((each) => each.rule === 'override-ignored').map((each) => each.id));
  for (const route of routes) {
    const cramped = !blocked.has(route.edge.key) && crampedOf(figure, route);
    if (!cramped) continue;
    const { from, to } = route.edge,
      room = Math.max(0, Math.round(cramped.room));
    figure.problems.push({
      rule: 'line-cramped',
      warn: true,
      line: route.edge.key,
      gap: `${room}px`,
      hint:
        `${from} and ${to} face each other ${room}px apart, too close for the line: ` +
        `${route.points.length > 2 ? 'it runs round one of them' : 'its arrowhead leaves no shaft'}; ` +
        `move them ${STRAIGHT_ROOM}px apart${spillOf(figure, from) || spillOf(figure, to)}`,
    });
  }
}

// A side the author fixed that is blocked: what blocks it, how far off, and what to do.
function explainBlockedSides(figure, routes) {
  const SIDE_NAMES = ['right', 'bottom', 'left', 'top'];
  for (const problem of figure.problems) {
    if (problem.rule !== 'override-ignored' || problem.hint) continue;
    const route = routes.find((each) => each.edge.key === problem.id),
      edge = route?.edge;
    const end = edge && (problem.attr === 'out' ? edge.from : edge.to),
      side = edge?.override?.[problem.attr];
    if (end == null || side == null) continue;
    const own = elementOf(figure, end),
      blocker = elementOf(figure, problem.by);
    let distance = '';
    if (own && blocker) {
      const a = figure.boxOf(own),
        b = figure.boxOf(blocker);
      const apart = [b.x - a.x - a.w, b.y - a.y - a.h, a.x - b.x - b.w, a.y - b.y - b.h][side];
      problem.gap = `${Math.round(apart)}px`;
      distance = ` ${Math.max(0, Math.round(apart))}px off it`;
    }
    const what = problem.by ? `${problem.by} stands${distance}` : 'something stands right beside it';
    problem.hint =
      `${end}'s ${SIDE_NAMES[side]} side has no room for the line: ${what}, and a line there needs 16px ` +
      `(${STRAIGHT_ROOM}px to run straight across to a box): widen the gap, move ${problem.by || 'it'} away, or let the line take another side` +
      (spillOf(figure, end) || spillOf(figure, problem.by));
  }
}

// A label that another line comes nearly as close to as its own (shared/label-line.js): between
// two lines it may read as the other's. The labels are placed clear of this where a place is
// free (route/labels.js), so what is reported had none.
function ambiguousLabels(routes, problems) {
  for (const route of routes) {
    if (!route.label) continue;
    const ownRuns = segmentsOf(route.points);
    for (const other of routes) {
      if (other === route || (route.tree && route.tree === other.tree)) continue;
      const gaps = readsAsOther(route.label, ownRuns, segmentsOf(other.points));
      if (!gaps) continue;
      problems.push({
        rule: 'label-ambiguous',
        label: route.edge.label,
        line: route.edge.key,
        near: other.edge.key,
        hint:
          `the label is ${Math.round(gaps.own)}px from its line and ${Math.round(gaps.near)}px from ${other.edge.key}, so it may read as that line's: ` +
          "give its line a level run with room above it, move the lines apart, or set near: 'from' or 'to'",
      });
      break;
    }
  }
}

// A mark the script drew on a line (a crossing on a zone's edge, on a waypoint or not) that
// leaves the arrowhead next to it too little line to be seen as one: 16px from the mark's edge
// to the end with a head, 8px without.
function marksNearEnds(routes, drawings, problems) {
  // A track's station marker is where a line may end, not a mark drawn on it.
  const marks = markRects(drawings.filter((drawing) => !drawing.station))
    .filter((m) => m.w > 0 && m.h > 0)
    .map((m) => ({ ...m, centre: { x: m.x + m.w / 2, y: m.y + m.h / 2 } }));
  const along = (points, point) => {
    let travelled = 0;
    for (const [p, q] of segmentsOf(points)) {
      if (gap({ x: point.x, y: point.y, w: 0, h: 0 }, [p, q]) < 1) return travelled + distance(p, point);
      travelled += distance(p, q);
    }
    return null;
  };
  for (const route of routes) {
    const total = segmentsOf(route.points).reduce((sum, [p, q]) => sum + distance(p, q), 0);
    const check = (point, end, mark) => {
      const at = along(route.points, point);
      if (at == null) return;
      const room = (end === 'head' ? total - at : at) - Math.max(mark.w, mark.h) / 2;
      const needs = route.edge.ends?.[end] !== 'none' ? 16 : 8;
      if (room >= needs) return;
      const shown = Math.max(0, Math.floor(room));
      problems.push({
        rule: 'mark-near-end',
        line: route.edge.key,
        end,
        room: `${shown}px`,
        hint:
          `the mark on the line leaves ${shown}px before its ${end === 'head' ? 'arrowhead' : 'start'}: ` +
          `move ${end === 'head' ? route.edge.to : route.edge.from} further from the mark (${needs}px of line at least)`,
      });
    };
    // The marks whose middle lies on the line, the largest of those drawn at one place (an icon
    // on its disc): the one nearest each end is checked.
    const onLine = marks
      .map((mark) => ({ mark, at: along(route.points, mark.centre) }))
      .filter((each) => each.at != null)
      .filter(
        (each, _, all) =>
          !all.some(
            (other) =>
              Math.abs(other.at - each.at) < 1 &&
              Math.max(other.mark.w, other.mark.h) > Math.max(each.mark.w, each.mark.h),
          ),
      );
    if (!onLine.length) continue;
    const byPlace = onLine.sort((a, b) => a.at - b.at),
      head = byPlace.at(-1),
      tail = byPlace[0];
    check(head.mark.centre, 'head', head.mark);
    if (tail !== head) check(tail.mark.centre, 'tail', tail.mark);
  }
}

// Two straight segments on the same track, side by side for more than 12px.
function shareTrack([p, q], [u, v]) {
  const flat = Math.abs(p.y - q.y) < 0.5;
  const sameTrack = flat
    ? Math.abs(u.y - v.y) < 0.5 && Math.abs(p.y - u.y) < 2
    : Math.abs(u.x - v.x) < 0.5 && Math.abs(p.x - u.x) < 2;
  if (!sameTrack) return false;
  const axis = flat ? 'x' : 'y';
  const start = Math.max(Math.min(p[axis], q[axis]), Math.min(u[axis], v[axis]));
  const end = Math.min(Math.max(p[axis], q[axis]), Math.max(u[axis], v[axis]));
  return end - start > 12;
}

// Two routed lines on one stretch of the same track read as one line; a bundle's lines merged
// into one trunk are meant to.
function overlappingLines(routes, problems) {
  const lines = routes.map((route) => ({ route, runs: segmentsOf(route.points).filter(isStraight) }));
  for (const [a, b] of pairsOf(lines)) {
    if (a.route.tree && a.route.tree === b.route.tree) continue;
    if (!a.runs.some((run) => b.runs.some((other) => shareTrack(run, other)))) continue;
    problems.push({
      rule: 'lines-overlap',
      a: a.route.edge.key,
      b: b.route.edge.key,
      hint: 'give one of them via points or other sides',
    });
  }
}

// An arrowhead or tail mark on an end segment shorter than 12px sits on the bend before it.
function shortEnds(routes, drawings, problems) {
  const checkEnds = (points, ends, line) => {
    const report = (end) =>
      problems.push({
        rule: 'short-end',
        line,
        end,
        hint: 'the mark sits on a bend: give the line more room before the box, or other sides or via points',
      });
    if (ends.head !== 'none' && distance(points.at(-2), points.at(-1)) < SHORTEST_END) report('head');
    if (ends.tail !== 'none' && distance(points[0], points[1]) < SHORTEST_END) report('tail');
  };
  for (const route of routes) checkEnds(route.points, route.edge.ends, route.edge.key);
  for (const drawing of drawings) {
    if (drawing.kind !== 'path' || /[QCA]/.test(drawing.path)) continue; // curves and arcs: their own shape
    const points = pointsOfPath(drawing.path);
    if (points.length < 2) continue;
    checkEnds(points, endsOf(drawing.options, false, []), drawing.options.label || 'a drawn line');
  }
}

// Connections drawn alike (one colour, one dash) in different widths. A width is a meaning: the
// figure states it (a key, a label), or the lines are drawn alike. A line that runs on from a
// trunk at the trunk's thickness (connect/buses.js) is left out: the author set no width on it.
const lookOf = (edge) =>
  [edge.color || '', edge.accent ? 'accent' : '', edge.off ? 'off' : '', edge.ends.dash || ''].join('|');
function unevenWidths(routes, problems) {
  const looks = new Map();
  for (const { edge } of routes) {
    if (edge.lineWidth) continue;
    if (!looks.has(lookOf(edge))) looks.set(lookOf(edge), new Map());
    const widths = looks.get(lookOf(edge));
    if (!widths.has(lineWidth(edge))) widths.set(lineWidth(edge), edge.key);
  }
  for (const widths of [...looks.values()].filter((each) => each.size > 1)) {
    problems.push({
      rule: 'line-widths',
      warn: true,
      widths: [...widths.keys()].join(','),
      lines: [...widths.values()].join(' '),
      hint: 'lines drawn alike have different widths: draw them alike, or give the width a meaning the key states',
    });
  }
}

// A straight run that cuts through a box by more than 2px on both axes.
function cutsBox([from, to], box) {
  const left = Math.min(from.x, to.x),
    right = Math.max(from.x, to.x);
  const top = Math.min(from.y, to.y),
    bottom = Math.max(from.y, to.y);
  const acrossX = Math.min(right, box.x + box.w - 2) - Math.max(left, box.x + 2);
  const acrossY = Math.min(bottom, box.y + box.h - 2) - Math.max(top, box.y + 2);
  return acrossX >= 0 && acrossY >= 0 && (acrossX > 0 || acrossY > 0);
}

// A line drawn through text, judged by the band its glyphs fill: the words read struck through.
// Text that has run out of a box of a fixed size (a figure given too small a height) is where the
// line meets that box, and the fix is the box's size: the problem says so.
function throughText(figure, routes, texts, problems) {
  const inks = texts.map((text) => ({ line: text, text: text.text, box: { x: text.x, w: text.w, ...inkOf(text) } }));
  for (const { points, edge } of routes) {
    const hit = inks.find((ink) => segmentsOf(points).some((segment) => cutsBox(segment, ink.box)));
    if (!hit) continue;
    const overflowed = hit.line.owner && overflowedBoxOf(figure, hit.line);
    problems.push({
      rule: 'line-through-text',
      line: edge.key,
      text: `"${String(hit.text).slice(0, 40)}"`,
      hint: overflowed
        ? `the text has run out of ${nameOf(overflowed.element)}, so the line that meets that box runs through it: ${overflowFix(overflowed)}`
        : 'move the text or the line clear: widen the gap, move the title, or give the line out, in or via',
    });
  }
}

export function checkLines(figure, routes) {
  explainBlockedSides(figure, routes);
  crampedLines(figure, routes);
  crossingLines(figure, routes);
  droppedLabels(routes, figure.problems);
  throughText(figure, routes, figure.texts, figure.problems);
  crowdedLabels(routes, figure.problems);
  labelsOnEdges(routes, figure.problems);
  overlappingLines(routes, figure.problems);
  shortEnds(routes, figure.drawings, figure.problems);
  marksNearEnds(routes, figure.drawings, figure.problems);
  ambiguousLabels(routes, figure.problems);
  unevenWidths(routes, figure.problems);
}

// A drawn text's box, its width judged leniently (half the size a character), so only text that
// is plainly cut is reported; it stands at at as SVG text does (shared/text-mark.js). Turned (rotate), the box is
// the one its turned corners span: the text turns about at.
function drawnTextBox({ at, text, options = {} }) {
  const size = options.size || 12,
    width = text.length * size * 0.5;
  const left = { start: 0, middle: width / 2, end: width }[anchorOf(options)] ?? width / 2;
  const box = { x: at.x - left, y: middleOf(at, options) - size / 2, w: width, h: size };
  const turn = ((Number(options.rotate) || 0) * Math.PI) / 180;
  if (!turn) return box;
  const corners = [
    [box.x, box.y],
    [box.x + box.w, box.y],
    [box.x, box.y + box.h],
    [box.x + box.w, box.y + box.h],
  ].map(([x, y]) => ({
    x: at.x + (x - at.x) * Math.cos(turn) - (y - at.y) * Math.sin(turn),
    y: at.y + (x - at.x) * Math.sin(turn) + (y - at.y) * Math.cos(turn),
  }));
  const xs = corners.map((c) => c.x),
    ys = corners.map((c) => c.y);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
}
const outside = (box, { width, height }) =>
  box.x < -1 || box.y < -1 || box.x + box.w > width + 1 || box.y + box.h > height + 1;

// A line's label or a drawn text the page's edge cuts: the SVG shows the page and nothing past it.
export function checkCutText(figure, routes, size) {
  const labels = routes.filter((route) => route.label).map(({ label }) => ({ box: label, text: label.text }));
  const drawn = figure.drawings
    .filter((drawing) => drawing.kind === 'text' || drawing.kind === 'label')
    .map((drawing) => ({
      box: drawnTextBox(
        drawing.kind === 'label' ? { ...drawing, options: { anchor: drawing.anchor, baseline: 'middle' } } : drawing,
      ),
      text: drawing.text,
    }));
  for (const { box, text } of [...labels, ...drawn]) {
    if (!outside(box, size)) continue;
    figure.problems.push({
      rule: 'text-cut',
      text: `"${String(text).slice(0, 40)}"`,
      hint: 'the page edge cuts it: move it in, or give it room with padding or width',
    });
  }
}

// A horizontal run of one line through a vertical run of another, away from their ends.
function crosses([a, b], [c, d]) {
  const firstFlat = Math.abs(a.y - b.y) < 0.5,
    secondFlat = Math.abs(c.y - d.y) < 0.5;
  if (firstFlat === secondFlat) return false;
  const [flat, upright] = firstFlat
    ? [
        [a, b],
        [c, d],
      ]
    : [
        [c, d],
        [a, b],
      ];
  const x = upright[0].x,
    y = flat[0].y;
  return (
    x > Math.min(flat[0].x, flat[1].x) + 1 &&
    x < Math.max(flat[0].x, flat[1].x) - 1 &&
    y > Math.min(upright[0].y, upright[1].y) + 1 &&
    y < Math.max(upright[0].y, upright[1].y) - 1
  );
}

// Two lines that cross, named, so the author knows which to move: a warning, as a crossing may be
// the best the layout allows (each is drawn with a hop). The lines of a bundle cross each other
// only where they could not meet on one trunk: that is the bundle's problem (tangledBundles).
function crossingLines(figure, routes) {
  const tangled = new Map();
  for (const { a, b, times } of crossingPairs(routes)) {
    if (a.tree && a.tree === b.tree) {
      tangled.set(a.tree, (tangled.get(a.tree) || 0) + times);
      continue;
    }
    figure.problems.push({
      rule: 'lines-cross',
      warn: true,
      a: a.edge.key,
      b: b.edge.key,
      ...(times > 1 ? { times } : {}),
      hint: 'give one of them other sides (out, in) or via points, or move a box so the two do not cross',
    });
  }
  tangledBundles(figure, routes, tangled);
}

// The way a line of a bundle runs away from the box it shares, by the side it leaves (or enters)
// it on: 0 right, 1 bottom, 2 left, 3 top.
const AWAY = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

// A bundle's shared box and side, the boxes at its other ends, and the gap between them along
// that side's axis (the room its lines have to meet in): null where the boxes are not all beyond
// that side (the lines must run round, and may turn back).
function bundleGap(figure, lines) {
  const fanIn = new Set(lines.map((route) => route.edge.to)).size === 1,
    shared = fanIn ? lines[0].edge.to : lines[0].edge.from,
    side = fanIn ? lines[0].in : lines[0].out;
  const others = [...new Set(lines.map((route) => (fanIn ? route.edge.from : route.edge.to)))];
  const box = (key) => {
    const element = elementOf(figure, key);
    return element && figure.boxOf(element);
  };
  const own = box(shared),
    boxes = others.map(box);
  if (!own || boxes.some((each) => !each) || side == null) return { fanIn, shared, others, side, gap: null };
  const apart = (other) =>
    [
      other.x - own.x - own.w, // right of the shared box
      other.y - own.y - own.h,
      own.x - other.x - other.w,
      own.y - other.y - other.h,
    ][side];
  const gap = Math.min(...boxes.map(apart));
  return { fanIn, shared, others, side, gap: gap > 0 ? gap : null };
}

// A bundle by its ends, in the order its lines were written: "a, b, c -> d"; a line by its key.
const written = (route) => Number(String(route.edge.id).slice(1));
function bundleName(lines) {
  const ordered = [...lines].sort((a, b) => written(a) - written(b)),
    ends = (end) => [...new Set(ordered.map((route) => route.edge[end]))].join(', ');
  return `${ends('from')} -> ${ends('to')}`;
}
function lineName(routes, route) {
  const tree = route.tree && !route.placed ? routes.filter((other) => other.tree === route.tree) : [];
  return tree.length > 1 ? bundleName(tree) : `${route.edge.from} -> ${route.edge.to}`;
}

// A line of a bundle that runs back towards the box it shares (a loop at its trunk).
function turnsBack(route, side, fanIn) {
  const away = AWAY[side];
  return segmentsOf(route.points).some(([p, q]) => {
    const along = (q.x - p.x) * away.x + (q.y - p.y) * away.y;
    return fanIn ? along > 1 : along < -1;
  });
}

// A bundle whose lines could not meet on one trunk: they cross each other, or, with every box
// they join beyond one side of the shared box, one of them turns back to reach the trunk. It is
// named, with the gap it had and the gap it needs where too narrow a gap is the cause: its trunk
// runs TRUNK straight into the box it shares (route/costs.js), and in a narrower gap the trunk
// turns among the boxes at the other ends, so the lines loop back to it.
function tangledBundles(figure, routes, tangled) {
  // Each bundle's lines in the order they were written.
  const trees = new Map();
  const inOrder = [...routes].sort((a, b) => written(a) - written(b));
  for (const route of inOrder) if (route.tree && !route.placed) listAt(trees, route.tree).push(route);
  for (const [tree, lines] of trees) {
    if (lines.length < 2) continue;
    const room = bundleGap(figure, lines),
      times = tangled.get(tree) || 0;
    if (!times && !(room.gap !== null && lines.some((route) => turnsBack(route, room.side, room.fanIn)))) continue;
    const name = bundleName(lines),
      crossed = times ? ` and cross ${times} time${times > 1 ? 's' : ''}` : '';
    const narrow = room.gap !== null && room.gap < TRUNK ? Math.round(room.gap) : null;
    figure.problems.push({
      rule: 'bundle-unmerged',
      bundle: name,
      ...(narrow !== null ? { gap: `${narrow}px`, needs: `${TRUNK}px` } : {}),
      hint:
        narrow !== null
          ? `its lines turn back${crossed} where they should meet on one trunk: ${room.others.join(', ')} ${room.others.length > 1 ? 'are' : 'is'} ${narrow}px from ${room.shared}, ` +
            `and a bundle's trunk runs ${TRUNK}px straight into it: move them ${TRUNK - narrow}px further apart, or write each line as a connection of its own`
          : `its lines cross each other${times ? ` ${times} time${times > 1 ? 's' : ''}` : ''} where they should meet on one trunk: put the boxes it joins on one side of ${room.shared}, give it that side (in or out), or write each line as a connection of its own`,
    });
  }
}

// A connection whose label is drawn nowhere: not by its tree (the one label of lines written in
// one statement), and for no reason reported already (label-shared).
function droppedLabels(routes, problems) {
  const shared = new Set(problems.filter((each) => each.rule === 'label-shared').map((each) => each.line));
  const drawn = new Set(
    routes.filter((route) => route.tree && route.label).map((route) => `${route.tree}\n${route.label.text}`),
  );
  for (const route of routes) {
    if (!route.edge.label || route.label || shared.has(route.edge.key)) continue;
    if (!route.placed && drawn.has(`${route.tree}\n${route.edge.label}`)) continue;
    // Lines of one statement merge into one tree, which shows one label.
    const merged = !route.placed && route.tree && routes.some((other) => other.tree === route.tree && other.label);
    problems.push({
      rule: 'label-dropped',
      line: route.edge.key,
      label: route.edge.label,
      hint: merged
        ? 'the lines of one statement merge into one trunk that shows one label: to label each branch, write each as a connection of its own'
        : "the line has no run long enough to hold its label: give it a straight run of the label's length",
    });
  }
}

// How many of the other runs one run crosses.
const crossingsOf = (run, others) => others.filter((other) => crosses(run, other)).length;

// The pairs of routed lines that cross, and how many times. The lines to one thin element meet at
// it, which is no crossing.
function crossingPairs(routes) {
  const parts = routes.map((route) => ({ route, runs: segmentsOf(route.points) }));
  return pairsOf(parts)
    .filter(([a, b]) => !(a.route.placed && b.route.placed && a.route.tree === b.route.tree))
    .map(([a, b]) => ({
      a: a.route,
      b: b.route,
      times: a.runs.reduce((count, run) => count + crossingsOf(run, b.runs), 0),
    }))
    .filter((pair) => pair.times);
}

// How many times the routed lines cross each other, for the render's stats: each is named by a
// problem (crossingLines).
export function countCrossings(routes) {
  return crossingPairs(routes).reduce((count, pair) => count + pair.times, 0);
}
