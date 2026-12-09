// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The page's boxes as route.js sees them: a box that holds other boxes is a group (a line may
// cross into it), the rest are nodes (lines go round them). Text that sits in no node is an
// obstacle too, so lines do not run through headings or free text.
import { excerpt } from '../shared/messages.js';
import { anchorOf, middleOf } from '../shared/text-mark.js';
import { markBox } from '../script/geometry.js';
import { shortSelector } from '../checks/boxes.js';
import { figureIcon } from '../page/line-up.js';

// Whole pixels: the router's grid is rounded, and a fractional box edge (a 1fr column) rounds
// inside its own box and blocks every port on that side.
function wholePixels(rect) {
  const x = Math.round(rect.x),
    y = Math.round(rect.y);
  return { x, y, w: Math.round(rect.x + rect.w) - x, h: Math.round(rect.y + rect.h) - y };
}

const near = (a, b) => Math.abs(a - b) <= 2;
const holds = (outer, inner) =>
  inner.x >= outer.x - 0.5 &&
  inner.y >= outer.y - 0.5 &&
  inner.x + inner.w <= outer.x + outer.w + 0.5 &&
  inner.y + inner.h <= outer.y + outer.h + 0.5;
const sidesDrawn = (element) => {
  const style = getComputedStyle(element);
  return ['Top', 'Right', 'Bottom', 'Left'].filter(
    (side) => style[`border${side}Style`] !== 'none' && parseFloat(style[`border${side}Width`]) > 0,
  ).length;
};
const isFramed = (element) => sidesDrawn(element) === 4;

const PATH_COMMAND = /([MLQCAZ])\s*(?:(-?[\d.]+),(-?[\d.]+))?/g;

// A line from a point to the next, when it runs straight across or down.
function straightRun({ x: x1, y: y1 }, point) {
  if (Math.abs(point.x - x1) < 0.5) return { x1, y1, x2: x1, y2: point.y };
  if (Math.abs(point.y - y1) < 0.5) return { x1, y1, x2: point.x, y2: y1 };
  return null;
}

// The straight runs of a path's L commands; only M and L end where their first pair says.
function runsOfPath(path) {
  const runs = [];
  let previous = null;
  for (const [, command, x, y] of path.matchAll(PATH_COMMAND)) {
    const point = command === 'M' || command === 'L' ? { x: +x, y: +y } : null;
    const run = point && command === 'L' && previous ? straightRun(previous, point) : null;
    if (run) runs.push(run);
    previous = point;
  }
  return runs;
}

// The script's straight lines (gate lines, arrows) are taken: connections avoid running on them.
// An area's outline is not a line.
const takenRuns = (drawings) =>
  drawings.filter((drawing) => drawing.kind === 'path' && !drawing.area).flatMap((drawing) => runsOfPath(drawing.path));

// A box turned a quarter about a point: its extent along x becomes its extent along y.
function turnedBox(box, at, degrees) {
  const corners = [
    [box.x, box.y],
    [box.x + box.w, box.y],
    [box.x, box.y + box.h],
    [box.x + box.w, box.y + box.h],
  ].map(([x, y]) => (degrees > 0 ? [at.x - (y - at.y), at.y + (x - at.x)] : [at.x + (y - at.y), at.y - (x - at.x)]));
  const xs = corners.map((corner) => corner[0]),
    ys = corners.map((corner) => corner[1]);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
}

// The script's marks at a point (an icon, a shape, a gate, a text), which line labels keep off. A
// text's width is estimated from its size and length: close enough to keep a label clear of it.
export function markRects(drawings) {
  return drawings
    .filter((drawing) => drawing.at)
    .map((drawing) => {
      if (drawing.kind !== 'text' && drawing.kind !== 'label') return markBox(drawing);
      const { at } = drawing,
        options = drawing.kind === 'label' ? { anchor: drawing.anchor, baseline: 'middle' } : drawing.options || {};
      const size = options.size || 12,
        anchor = anchorOf(options);
      const w = drawing.text.length * size * 0.56,
        h = size * 1.3;
      const x = anchor === 'start' ? at.x : anchor === 'end' ? at.x - w : at.x - w / 2;
      const box = { x, y: middleOf(at, options) - h / 2, w, h };
      // Turned upright (rotate ±90), the box turns about the point with it.
      if (Math.abs(Math.abs(Number(options.rotate) || 0) - 90) > 1) return box;
      return turnedBox(box, at, Number(options.rotate));
    });
}

// Each box's name for the router: its id, else a short selector and a number (div.lane@2).
function keysOf(boxes) {
  const keys = new Map();
  let unnamed = 0;
  for (const entry of boxes) {
    const { element } = entry;
    keys.set(entry, element.id || `${shortSelector(element)}@${unnamed++}`);
  }
  return keys;
}

// What each box is to the router: a group when it holds boxes, else a node; or part of the box
// it sits in.
class BoxRoles {
  constructor(boxes, calls, buses) {
    this.boxes = boxes;
    this.buses = buses;
    this.holdsBoxes = new Set(
      boxes
        .filter((entry) => !this.isDecor(entry) && !buses.has(entry.element))
        .map((entry) => entry.parent)
        .filter(Boolean),
    );
    this.lineEnds = new Set(calls.flatMap((call) => [call.from, call.to]));
  }

  // An icon without an id is part of the box it sits in: that box stays one solid card.
  isDecor({ element }) {
    return element.tagName === 'ICON' && !element.id;
  }

  isGroup(entry) {
    return this.holdsBoxes.has(entry);
  }

  // A full-width strip without an id (a section's header bar, a divider) is decoration: lines
  // may cross it; its text still blocks them.
  isStrip(entry) {
    return (
      !entry.element.id &&
      !this.isGroup(entry) &&
      entry.parent &&
      Math.abs(entry.box.w - entry.parent.box.w) <= 6 &&
      entry.box.h <= 48
    );
  }

  // So is a rule beside words (a section's name over a line, a quote's bar): a box no line ends
  // at, without a fill, that draws some of its sides. A line crosses the rule; the words still
  // block it.
  isRule(entry) {
    const { element } = entry,
      sides = sidesDrawn(element);
    return !this.isGroup(entry) && !this.lineEnds.has(element) && !entry.background && sides > 0 && sides < 4;
  }

  // So is a box painted behind boxes it does not hold in the HTML (a lane's or a band's
  // background in the same grid cells): it would otherwise wall in everything on top of it.
  isBackdrop(entry) {
    const { boxes } = this;
    return (
      !this.isGroup(entry) &&
      !this.lineEnds.has(entry.element) &&
      boxes.some((other, index) => index > boxes.indexOf(entry) && holds(entry.box, other.box))
    );
  }

  // And a layer of marks over the page (walk.js), unless a line ends at it.
  isLayer(entry) {
    return Boolean(entry.layer) && !this.lineEnds.has(entry.element);
  }

  // A line connections end on (connect/buses.js) is crossed, as a line is, not gone round.
  isPartOfParent(entry) {
    return (
      this.buses.has(entry.element) ||
      this.isLayer(entry) ||
      this.isStrip(entry) ||
      this.isRule(entry) ||
      this.isBackdrop(entry) ||
      (this.isDecor(entry) && entry.parent && !this.isGroup(entry.parent))
    );
  }

  // A row of a stack (a BPMN lane, a band of a phase chart) is a band to cross, not a box to
  // keep out of: a line between two rows runs straight over the rows between them. A row spans
  // its parent, a row of the same width lies above or below it, and it has no frame of its own
  // (a framed box, a subnet in a network, is a container whatever its width).
  isRow(entry) {
    return (
      this.isGroup(entry) &&
      !this.lineEnds.has(entry.element) &&
      entry.parent &&
      entry.box.w >= entry.parent.box.w * 0.9 &&
      !isFramed(entry.element) &&
      this.hasRowBeside(entry)
    );
  }

  hasRowBeside(entry) {
    return this.boxes.some(
      (other) =>
        other !== entry &&
        other.parent === entry.parent &&
        this.isGroup(other) &&
        near(other.box.x, entry.box.x) &&
        near(other.box.w, entry.box.w),
    );
  }
}

const insideNode = (text, rect) =>
  text.x >= rect.x - 1 &&
  text.y >= rect.y - 1 &&
  text.x + text.w <= rect.x + rect.w + 1 &&
  text.y + text.h <= rect.y + rect.h + 1;

class PageModel {
  constructor({ boxes, drawings, calls, problems, previous, size, buses = new Map() }) {
    this.rootGroup = { id: '__root', style: 'root', parent: null, depth: -1 };
    // previous: the layout of the last render; a line keeps the sides it used there (soft).
    this.model = {
      nodes: new Map(),
      groups: new Map([['__root', this.rootGroup]]),
      edges: [],
      problems,
      previous: previous || null,
    };
    // The author set the gaps; a 6px clearance lets lines use any gap wider than 12px.
    this.geometry = {
      nodes: new Map(),
      groups: new Map(),
      extraObstacles: [],
      paintedEdges: [],
      ...size,
      nodePad: 6,
      taken: takenRuns(drawings),
      marks: markRects(drawings),
    };
    this.roles = new BoxRoles(boxes, calls, buses);
    this.boxOfElement = new Map(boxes.map((entry) => [entry.element, entry.box]));
    this.keyOf = keysOf(boxes);
    this.objectOf = new Map();
  }

  // The router's object for a box: its own, or its parent's when it is part of it.
  ensure(entry) {
    if (!entry) return this.rootGroup;
    if (!this.objectOf.has(entry)) {
      const object = this.roles.isPartOfParent(entry) ? this.ensure(entry.parent) : this.add(entry);
      this.objectOf.set(entry, object);
    }
    return this.objectOf.get(entry);
  }

  add(entry) {
    const parent = this.ensure(entry.parent),
      id = this.keyOf.get(entry),
      box = wholePixels(entry.box);
    // A figure's sides are met at its icon's middle (page/line-up.js).
    const icon = figureIcon(entry.element),
      iconBox = icon && this.boxOfElement.get(icon);
    const atIcon = iconBox && iconBox.h > 0 ? { iconY: Math.round(iconBox.y + iconBox.h / 2) } : {};
    if (!this.roles.isGroup(entry)) {
      const node = { id, parent };
      this.model.nodes.set(id, node);
      this.geometry.nodes.set(id, { ...box, node, round: entry.round, ...atIcon });
      return node;
    }
    const group = { id, style: entry.plain || !entry.painted ? 'plain' : 'box', parent, depth: parent.depth + 1 };
    this.model.groups.set(id, group);
    this.geometry.groups.set(id, { ...box, group, ...(this.roles.isRow(entry) ? { lane: true } : {}), ...atIcon });
    return group;
  }

  // An unframed item (a figure: an icon over its name) shows only its icon and its words: those
  // are what a line's label keeps off, not the empty room of its box around them.
  addVisibleParts(boxes, texts) {
    for (const entry of boxes) {
      if (entry.painted && !entry.plain) continue;
      const id = this.keyOf.get(entry),
        rect = this.geometry.nodes.get(id);
      if (!rect || rect.virtual || this.objectOf.get(entry)?.id !== id) continue;
      const icons = boxes
        .filter((other) => other.element.tagName === 'ICON' && entry.element.contains(other.element))
        .map((other) => wholePixels(other.box));
      const words = texts.filter((text) => insideNode(text, rect)).map(({ x, y, w, h }) => ({ x, y, w, h }));
      if (icons.length + words.length) rect.parts = [...icons, ...words];
    }
  }

  addTextObstacles(texts) {
    const nodes = [...this.geometry.nodes.values()];
    for (const text of texts.filter((each) => !nodes.some((rect) => insideNode(each, rect)))) {
      this.geometry.extraObstacles.push({ id: `text "${excerpt(text.text)}"`, ...wholePixels(text) });
    }
  }

  // The edges the page paints, which a line's label keeps clear of (route/labels.js): each side of
  // a box (a field, a card, a group) that draws a border, or where its fill meets another colour.
  // A row of a stack keeps its top and bottom only, as its sides are its stack's. A shape's outline
  // is not its box, and a line connections end on or a layer of marks is no edge.
  addPaintedEdges(boxes) {
    const area = ({ box }) => box.w * box.h;
    const colourAround = (entry) =>
      boxes
        .filter((other) => other !== entry && other.background && holds(other.box, entry.box))
        .reduce((inner, other) => (!inner || area(other) < area(inner) ? other : inner), null)?.background ??
      'var(--bg)';
    for (const entry of boxes) {
      const { element, box } = entry;
      if (!entry.painted || entry.plain || entry.trunk || entry.layer || entry.round || this.roles.buses.has(element))
        continue;
      const style = getComputedStyle(element);
      if (box.w <= 0 || box.h <= 0 || element.hasAttribute('shape') || style.clipPath !== 'none') continue;
      const filled = Boolean(entry.background) && entry.background !== colourAround(entry),
        row = this.roles.isRow(entry);
      const width = (side) =>
        style[`border${side}Style`] !== 'none' && style[`border${side}Style`] !== 'hidden'
          ? parseFloat(style[`border${side}Width`]) || 0
          : 0;
      const sides = [
        { side: 'top', w: width('Top'), rect: (w) => ({ x: box.x, y: box.y, w: box.w, h: w }) },
        { side: 'right', w: width('Right'), rect: (w) => ({ x: box.x + box.w - w, y: box.y, w, h: box.h }) },
        { side: 'bottom', w: width('Bottom'), rect: (w) => ({ x: box.x, y: box.y + box.h - w, w: box.w, h: w }) },
        { side: 'left', w: width('Left'), rect: (w) => ({ x: box.x, y: box.y, w, h: box.h }) },
      ];
      for (const { side, w, rect } of sides) {
        if ((!w && !filled) || (row && (side === 'left' || side === 'right'))) continue;
        this.geometry.paintedEdges.push({ ...rect(w), side, element });
      }
    }
  }
}

export function pageModel(page) {
  const built = new PageModel(page);
  page.boxes.forEach((entry) => built.ensure(entry));
  built.addTextObstacles(page.texts);
  built.addVisibleParts(page.boxes, page.texts);
  built.addPaintedEdges(page.boxes);
  return { model: built.model, geometry: built.geometry, keyOf: built.keyOf, rootGroup: built.rootGroup };
}
