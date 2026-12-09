// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Which line a label reads as. A reader gives a label to the nearest line (proximity, Wertheimer
// 1923), so a label that another line comes nearly as close to as its own may read as the
// other's. The check on the routed lines (checks/lines.js) and the placing of the labels
// (route/labels.js) ask it the same way: a label is reported only where no better place was free.

// The straight runs of a route, point to point.
export const runsOf = (points) => points.slice(1).map((point, index) => [points[index], point]);

// How far a box lies from a straight run (0 where they touch).
export function gap(box, [p, q]) {
  const x1 = Math.min(p.x, q.x),
    x2 = Math.max(p.x, q.x),
    y1 = Math.min(p.y, q.y),
    y2 = Math.max(p.y, q.y);
  const dx = Math.max(0, x1 - (box.x + box.w), box.x - x2),
    dy = Math.max(0, y1 - (box.y + box.h), box.y - y2);
  return Math.hypot(dx, dy);
}

// Whether two straight segments cross (touching ends aside).
function cross([a, b], [c, d]) {
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

// The point of a straight run nearest a point.
const nearestOn = ([p, q], point) => ({
  x: Math.min(Math.max(point.x, Math.min(p.x, q.x)), Math.max(p.x, q.x)),
  y: Math.min(Math.max(point.y, Math.min(p.y, q.y)), Math.max(p.y, q.y)),
});

// A label that may read as another line's: the other line is nearer than three times the label's
// gap to its own line, and within 24px, unless the label's own line runs between them (the label
// on the outside of its line). Gives the two gaps, or null.
export function readsAsOther(label, ownRuns, otherRuns) {
  const own = Math.min(...ownRuns.map((run) => gap(label, run)));
  const runs = otherRuns.map((run) => ({ run, near: gap(label, run) }));
  const { run, near } = runs.reduce((best, each) => (each.near < best.near ? each : best));
  if (near > 24 || near >= 3 * Math.max(own, 3)) return null;
  const middle = { x: label.x + label.w / 2, y: label.y + label.h / 2 };
  const toOther = [middle, nearestOn(run, middle)];
  return ownRuns.some((ownRun) => cross(toOther, ownRun)) ? null : { own, near };
}
