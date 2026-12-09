// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A line that meets an item away from its centre, or steps aside a little between two items: the
// items nearly line up, and a near alignment reads as a mistake rather than a choice; a straight
// line is the easiest to follow (Purchase, Graph Drawing, 1997). Lines that share a side of an
// item (a fan, a merge) spread along it on purpose, and a box that holds others takes lines anywhere.
// And a line between two items that do line up which goes round: the text in its straight way
// (a group's title, as a rule) is named.
import { excerpt } from '../shared/messages.js';
import { figureIcon } from '../page/line-up.js';
import { nameOf, overflowFix, overflowedBoxOf } from './boxes.js';

// An offset this small is not seen; a step longer than STEP, or a line further than FAR from an
// item's centre (a long bar met at one end), is a layout, not a slip.
const LEAST = 3;
const STEP = 24;
const FAR = 64;
// A box this many times longer across the line than a figure at its other end (a tall bar beside
// a row of figures) is met on the figure's icon line (page/line-up.js): nothing to line up there.
const BAR = 4;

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
  const holdsNamed = (element) =>
    boxes.some((other) => other.element.id && other.element !== element && element.contains(other.element));
  for (const entry of boxes) {
    const { element } = entry;
    if (!element.id || items.has(element.id) || element.closest('.key') || holdsNamed(element)) continue;
    const icon = boxes.find((other) => other.element.tagName === 'ICON' && other.element.parentElement === element);
    const onIcon = Boolean(icon && figureIcon(element) === icon.element);
    items.set(element.id, { box: entry.box, icon: icon?.box, framed: entry.painted && !entry.plain, onIcon });
  }
  return items;
}

// How many lines leave or enter each item by each side.
function linesPerSide(routes) {
  const count = new Map(),
    add = (key) => count.set(key, (count.get(key) || 0) + 1);
  for (const { edge, out, in: into } of routes) {
    add(`${edge.from}|${out}`);
    add(`${edge.to}|${into}`);
  }
  return count;
}

// Two items whose centres across a line agree: a line between them that still meets one off its
// centre was moved there by the lines that share the other's side, not by the layout.
function linedUp(items, axis) {
  const centres = items.map((item) => centreOf(item, axis));
  return (
    centres.length === 2 && centres.every((centre) => centre !== null) && Math.abs(centres[0] - centres[1]) < LEAST
  );
}

// A straight line that meets a lone end away from its centre: how far off, at the worse end.
// Not between two items that are lined up: there is nothing in the layout to line up.
function offCentre(points, ends, both) {
  if (points.length !== 2) return null;
  const axis = flat(points[0], points[1]) ? 'y' : 'x',
    at = points[0][axis];
  if (linedUp(both, axis)) return null;
  const across = (item) => (axis === 'y' ? item.box.h : item.box.w);
  const bar = (item) =>
    axis === 'y' && both.some((other) => other !== item && other.onIcon && across(item) > BAR * across(other));
  const offsets = ends
    .filter((item) => !bar(item))
    .map((item) => centreOf(item, axis))
    .filter((centre) => centre !== null)
    .map((centre) => Math.abs(at - centre))
    .filter((offset) => offset <= FAR);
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

const crosses = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// The strip a straight line would take between two items that share a column or a row, or null.
function straightWay(a, b) {
  const apart = (p, q, axis, size) => p[axis] + p[size] <= q[axis] || q[axis] + q[size] <= p[axis];
  if (Math.abs(middle(a, 'x') - middle(b, 'x')) < LEAST && apart(a, b, 'y', 'h')) {
    const top = Math.min(a.y + a.h, b.y + b.h),
      bottom = Math.max(a.y, b.y);
    return { x: (middle(a, 'x') + middle(b, 'x')) / 2 - 1, y: top, w: 2, h: bottom - top };
  }
  if (Math.abs(middle(a, 'y') - middle(b, 'y')) < LEAST && apart(a, b, 'x', 'w')) {
    const left = Math.min(a.x + a.w, b.x + b.w),
      right = Math.max(a.x, b.x);
    return { x: left, y: (middle(a, 'y') + middle(b, 'y')) / 2 - 1, w: right - left, h: 2 };
  }
  return null;
}

// The text named: a group's whole title when the text is part of one. Text that has run out of a
// box of a fixed size stands there because of that size: the size is the fix.
function detourMessage(figure, edge, text) {
  const title = text.owner?.closest?.('h4');
  const words = title ? title.textContent.trim().replace(/\s+/g, ' ') : text.text;
  const overflowed = text.owner && overflowedBoxOf(figure, text);
  return {
    rule: 'detour',
    warn: true,
    line: edge.key,
    [title ? 'title' : 'text']: `"${excerpt(words)}"`,
    hint: overflowed
      ? `it has run out of ${nameOf(overflowed.element)} into the straight way from ${edge.from} to ${edge.to}, so the line goes round it: ${overflowFix(overflowed)}`
      : `it stands in the straight way from ${edge.from} to ${edge.to}, so the line goes round it: move it ` +
        'clear (order: 9 on a title puts it below the items; justify-end at the far end, if it is short) or move the items',
  };
}

const slipMessage = (edge, slip) => ({
  rule: 'off-centre',
  warn: true,
  line: edge.key,
  by: `${Math.round(slip.offset)}px`,
  hint:
    `${edge.from} and ${edge.to} nearly share a ${slip.axis === 'x' ? 'column' : 'row'}, so the line ` +
    `${slip.step ? 'steps' : 'meets one off its centre'}: line up their centres (one grid column or row, ` +
    'matching widths, justify-self or align-self: center)',
});

// The lines whose two items are lined up neither across nor down, by their middles. A
// layout changed for a label's room (page/room.js) is kept only where it adds none: it must not
// put two connected items out of line.
export function linesOutOfLine(figure, routes) {
  const items = itemsById(figure.boxes);
  // A figure lines up on its icon (page/line-up.js), not on its box.
  const centre = ({ box, icon, onIcon }, axis) => middle(axis === 'y' && onIcon ? icon : box, axis);
  const apart = ([a, b], axis) => Math.abs(centre(a, axis) - centre(b, axis)) >= LEAST;
  return routes
    .map(({ edge }) => ({ edge, both: [edge.from, edge.to].filter((id) => items.has(id)).map((id) => items.get(id)) }))
    .filter(({ both }) => both.length === 2 && apart(both, 'x') && apart(both, 'y'))
    .map(({ edge }) => edge.key);
}

export function checkAlignment(figure, routes) {
  const items = itemsById(figure.boxes),
    sides = linesPerSide(routes);
  for (const { edge, points, tree, out, in: into, legs } of routes) {
    // A line joined to another line (a note's association) meets its item where the target allows.
    if (tree || edge.join) continue;
    const way =
      points.length > 2 &&
      !legs &&
      items.has(edge.from) &&
      items.has(edge.to) &&
      straightWay(items.get(edge.from).box, items.get(edge.to).box);
    // Text of an item in the way (its name) means the item is in the way: not this warning.
    const inItem = (each) =>
      [...items.values()].some(
        ({ box }) =>
          each.x >= box.x - 1 &&
          each.y >= box.y - 1 &&
          each.x + each.w <= box.x + box.w + 1 &&
          each.y + each.h <= box.y + box.h + 1,
      );
    const text = way && figure.texts.find((each) => crosses(each, way) && !inItem(each));
    if (text) {
      figure.problems.push(detourMessage(figure, edge, text));
      continue;
    }
    const lone = [
      [edge.from, out],
      [edge.to, into],
    ]
      .filter(([id, side]) => items.has(id) && sides.get(`${id}|${side}`) === 1)
      .map(([id]) => items.get(id));
    const both = [edge.from, edge.to].filter((id) => items.has(id)).map((id) => items.get(id));
    const slip = offCentre(points, lone, both) || stepped(points, lone);
    if (slip) figure.problems.push(slipMessage(edge, slip));
  }
}
