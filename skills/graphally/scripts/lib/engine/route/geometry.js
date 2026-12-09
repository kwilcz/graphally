// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Rectangles and polylines, as the router measures them.

// The sides of a box, as the router numbers them: 0 east, 1 south, 2 west, 3 north.
export const SIDES = ['right', 'bottom', 'left', 'top'];

export const inflate = ({ x, y, w, h }, by) => ({ x: x - by, y: y - by, w: w + 2 * by, h: h + 2 * by });
export const center = (rect) => ({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
// Where a line meets the middle of a side: the box's middle, but a figure's left and right sides
// at its icon's middle (rect.iconY, page/line-up.js), where it lines up with the figures beside it.
export const sideMiddle = (rect, side) => (side % 2 === 0 ? (rect.iconY ?? rect.y + rect.h / 2) : rect.x + rect.w / 2);
export const manhattan = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
export const intersects = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// The stretch two spans share on one axis, when it is at least 16px long.
export function sharedSpan(startA, lengthA, startB, lengthB) {
  const lo = Math.max(startA, startB),
    hi = Math.min(startA + lengthA, startB + lengthB);
  return hi - lo >= 16 ? { lo, hi, mid: (lo + hi) / 2 } : null;
}

// How far apart a connection's two boxes are, centre to centre.
export const spanOf = (connection) => manhattan(center(connection.source.rect), center(connection.target.rect));

const same = (a, b) => Math.abs(a - b) < 0.01;
const samePoint = (p, q) => same(p.x, q.x) && same(p.y, q.y);
const inLine = ([a, b, c]) => (same(a.x, b.x) && same(b.x, c.x)) || (same(a.y, b.y) && same(b.y, c.y));

// A polyline without repeated points and without the middle point of three in a line.
export function simplify(points) {
  const simple = [];
  for (const point of points) {
    if (simple.length && samePoint(simple.at(-1), point)) continue;
    simple.push({ x: point.x, y: point.y });
    while (simple.length >= 3 && inLine(simple.slice(-3))) simple.splice(-2, 1);
  }
  return simple;
}

// A line that runs on, steps aside by less than a pixel and runs back: the two ends' first runs
// out of boxes closer than two of them overlap, and the two boxes' middles differ by half a pixel.
// The step goes (every point after it takes the coordinate before it), and the line runs straight.
export function withoutTurnBacks(points) {
  const path = points.map((point) => ({ x: point.x, y: point.y }));
  for (let k = 1; k + 2 < path.length; k++) {
    const [a, b, c, d] = path.slice(k - 1, k + 3);
    const jogAxis = same(b.x, c.x) ? 'y' : same(b.y, c.y) ? 'x' : null;
    if (!jogAxis || Math.abs(b[jogAxis] - c[jogAxis]) >= 1) continue;
    const along = jogAxis === 'y' ? 'x' : 'y';
    const before = Math.sign(b[along] - a[along]),
      after = Math.sign(d[along] - c[along]);
    if (!before || before !== -after) continue;
    for (let j = k + 1; j < path.length; j++) path[j][jogAxis] = b[jogAxis];
    return simplify(path);
  }
  return points;
}
