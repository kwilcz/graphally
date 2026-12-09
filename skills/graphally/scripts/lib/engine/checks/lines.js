// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Checks on the routed lines and the script's drawn lines: what reads wrong once drawn.
import { endsOf } from '../page/markers.js';
import { pointsOfPath } from '../page/page-size.js';
import { pairsOf } from '../shared/maps.js';
import { lineWidth } from '../page/line-ends.js';
import { columnSpill, inkOf, nameOf, overflowFix, overflowedBoxOf } from './boxes.js';
import { crampedOf, STRAIGHT_ROOM } from '../page/room.js';
import { markRects } from '../connect/page-model.js';
import { anchorOf, middleOf } from '../shared/text-mark.js';
import { gap, readsAsOther, runsOf } from '../shared/label-line.js';

// An end mark needs a run this long before it, or it sits on the bend.
const SHORTEST_END = 12;

const distance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);
const segmentsOf = runsOf;
const isStraight = ([from, to]) => Math.abs(from.x - to.x) < 0.5 || Math.abs(from.y - to.y) < 0.5;

// A label the router could not fit in the gap its line runs through. A flex or grid gap between
// the line's two boxes was widened for it before this (page/room.js), so what is reported had none.
function crowdedLabels(routes, problems) {
  for (const { labelCrowded, edge } of routes) {
    if (!labelCrowded) continue;
    problems.push({
      rule: 'label-crowded',
      edge: `${edge.from} -> ${edge.to}`,
      label: edge.label,
      hint:
        'the line has no room for its label, and the engine found no flex or grid gap between its two boxes to ' +
        'widen for it (boxes placed with position: absolute, a line through via points or joined to another, a ' +
        'gap that would put lined-up boxes out of line or that the layout does not follow): move the boxes ' +
        'apart, or shorten the label',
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
  crossingLines(routes, figure.problems);
  droppedLabels(routes, figure.problems);
  throughText(figure, routes, figure.texts, figure.problems);
  crowdedLabels(routes, figure.problems);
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
// the best the layout allows (each is drawn with a hop). Lines of one tree share runs, not cross.
function crossingLines(routes, problems) {
  pairsOf(routes.map((route, index) => index)).forEach(([i, j]) => {
    const a = routes[i],
      b = routes[j];
    if (a.tree && a.tree === b.tree) return;
    const runsB = segmentsOf(b.points);
    const count = segmentsOf(a.points).reduce((sum, run) => sum + crossingsOf(run, runsB), 0);
    if (!count) return;
    problems.push({
      rule: 'lines-cross',
      warn: true,
      a: a.edge.key,
      b: b.edge.key,
      ...(count > 1 ? { times: count } : {}),
      hint: 'give one of them other sides (out, in) or via points, or move a box so the two do not cross',
    });
  });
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

// How many times the routed lines cross each other, for the render's stats.
export function countCrossings(routes) {
  // The lines to one thin element meet at it, which is no crossing.
  const parts = routes.map((route) => ({ runs: segmentsOf(route.points), tree: route.placed && route.tree }));
  const crossingsBetween = ([a, b]) =>
    a.tree && a.tree === b.tree ? 0 : a.runs.reduce((count, run) => count + crossingsOf(run, b.runs), 0);
  return pairsOf(parts).reduce((count, pair) => count + crossingsBetween(pair), 0);
}
