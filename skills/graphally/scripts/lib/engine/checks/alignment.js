// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A line that meets an item away from its centre, or steps aside a little between two items: the
// items nearly line up, and a near alignment reads as a mistake rather than a choice; a straight
// line is the easiest to follow (Purchase, Graph Drawing, 1997). Lines that share a side of an
// item (a fan, a merge) spread along it on purpose, and a box that holds others takes lines anywhere.

// An offset this small is not seen; a step longer than STEP, or a line further than FAR from an
// item's centre (a long bar met at one end), is a layout, not a slip.
const LEAST = 3;
const STEP = 24;
const FAR = 64;

const flat = (from, to) => Math.abs(from.y - to.y) < 0.5;
const middle = (box, axis) => (axis === 'x' ? box.x + box.w / 2 : box.y + box.h / 2);

// An item's centre across a line, or null where it has no one centre: an unframed item with its
// icon above its name reads as its icon, which a line from the side meets at the box's middle.
function centreOf(item, axis) {
  const { box, icon, framed } = item;
  const stacked = icon && Math.abs(middle(icon, 'x') - middle(box, 'x')) < 4;
  return axis === 'y' && stacked && !framed ? null : middle(box, axis);
}

// The items by id: not a box that holds other named boxes, nor a sample in a key.
function itemsById(boxes) {
  const items = new Map();
  const holdsNamed = element => boxes.some(other => other.element.id && other.element !== element
    && element.contains(other.element));
  for (const entry of boxes) {
    const { element } = entry;
    if (!element.id || items.has(element.id) || element.closest('.key') || holdsNamed(element)) continue;
    const icon = boxes.find(other => other.element.tagName === 'ICON' && other.element.parentElement === element);
    items.set(element.id, { box: entry.box, icon: icon?.box, framed: entry.painted && !entry.plain });
  }
  return items;
}

// How many lines leave or enter each item by each side.
function linesPerSide(routes) {
  const count = new Map(), add = key => count.set(key, (count.get(key) || 0) + 1);
  for (const { edge, out, in: into } of routes) {
    add(`${edge.from}|${out}`);
    add(`${edge.to}|${into}`);
  }
  return count;
}

// A straight line that meets a lone end away from its centre: how far off, at the worse end.
function offCentre(points, ends) {
  if (points.length !== 2) return null;
  const axis = flat(points[0], points[1]) ? 'y' : 'x', at = points[0][axis];
  const offsets = ends.map(item => centreOf(item, axis)).filter(centre => centre !== null)
    .map(centre => Math.abs(at - centre)).filter(offset => offset <= FAR);
  const offset = Math.max(0, ...offsets);
  return offset >= LEAST ? { offset, axis } : null;
}

// A line that runs, steps aside a little and runs on the same way between two lone ends.
function stepped(points, ends) {
  if (points.length !== 4 || ends.length < 2) return null;
  const [p, q, r, s] = points;
  if (flat(p, q) !== flat(r, s) || flat(p, q) === flat(q, r)) return null;
  const offset = Math.hypot(r.x - q.x, r.y - q.y);
  return offset >= LEAST && offset <= STEP ? { offset, axis: flat(p, q) ? 'y' : 'x', step: true } : null;
}

const slipMessage = (edge, slip) => ({
  rule: 'off-centre', warn: true, line: edge.key, by: `${Math.round(slip.offset)}px`,
  hint: `${edge.from} and ${edge.to} nearly share a ${slip.axis === 'x' ? 'column' : 'row'}, so the line `
    + `${slip.step ? 'steps' : 'meets one off its centre'}: line up their centres (one grid column or row, `
    + 'matching widths, justify-self or align-self: center)',
});

export function checkAlignment(figure, routes) {
  const items = itemsById(figure.boxes), sides = linesPerSide(routes);
  for (const { edge, points, tree, out, in: into } of routes) {
    if (tree) continue;
    const lone = [[edge.from, out], [edge.to, into]]
      .filter(([id, side]) => items.has(id) && sides.get(`${id}|${side}`) === 1).map(([id]) => items.get(id));
    const slip = offCentre(points, lone) || stepped(points, lone);
    if (slip) figure.problems.push(slipMessage(edge, slip));
  }
}
