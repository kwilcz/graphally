// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Checks on the page's boxes and text: what overlaps, and what sticks out of what holds it.
import { excerpt } from '../shared/messages.js';
import { pairsOf } from '../shared/maps.js';
import { utility } from '../css/utilities.js';
import { S } from '../style.js';

const styleOf = (element) => getComputedStyle(element);
const isPositioned = (element) => /^(absolute|fixed)$/.test(styleOf(element).position);
const clipsOverflow = (element) => styleOf(element).overflowX !== 'visible';

// The content reaches past the page's right edge. A page narrower than its content is laid out
// wider before this (page/room.js), so what is left reaches as far past a wider page. The problem
// names what hangs out furthest (the outermost of what reaches as far), by how much, and why. A
// pixel or less (half a stroke drawn along the edge) widens the figure by a pixel: a note says so.
export function checkPageWidth(figure, size) {
  const width = parseFloat(figure.root.style.width);
  if (size.width <= width) return;
  const out = hangingOut(figure, width);
  if (size.width <= width + 1) {
    figure.problems.push({
      rule: 'page-widened',
      warn: true,
      width,
      to: size.width,
      note:
        `figure ${size.width}px wide, ${size.width - width}px wider than width=${width}: ` +
        `${out ? `${out.name} reaches past the page's right edge` : "a drawing or its stroke reaches past the page's right edge"}, as far at any width: bring it in to keep the width`,
    });
    return;
  }
  figure.problems.push({
    rule: 'page-overflow',
    width,
    content: size.width,
    ...(out ? { box: out.name, by: `${out.by}px` } : {}),
    hint: out
      ? `${out.name} hangs ${out.by}px past the page's right edge${out.why}, and as far past a wider page: bring it in`
      : "the content hangs past the page's right edge, and as far past a wider page: bring in what hangs off it " +
        '(a negative margin, a width over 100%, a drawing or a nudge beside a box as wide as the page)',
  });
}

// What reaches furthest past the page's right edge: the outermost element of those that reach as
// far, by how many px, and why (a negative margin; columns and gaps wider than their grid or flex
// row). Null when it is none of the page's elements (a drawing).
function hangingOut(figure, width) {
  const edge = width - S.pad,
    reaching = new Map();
  const add = (element, rect) => {
    const by = rect.x + rect.w - edge;
    if (element && by > 0 && by > (reaching.get(element) || 0)) reaching.set(element, by);
  };
  for (const { element, box } of figure.boxes) if (box.w > 0 && box.h > 0) add(element, box);
  for (const text of figure.texts) add(text.owner, text);
  if (!reaching.size) return null;
  const most = Math.max(...reaching.values());
  const furthest = [...reaching].filter(([, by]) => by >= most - 1).map(([element]) => element);
  const element = furthest.find((each) => !furthest.some((other) => other !== each && other.contains(each)));
  const style = styleOf(element),
    margin = Math.min(parseFloat(style.marginRight) || 0, parseFloat(style.marginLeft) || 0);
  const why = [];
  if (margin < -0.5) why.push(`its margin of ${Math.round(margin)}px`);
  const wide = [element.parentElement, element.parentElement?.parentElement]
    .filter((holder) => holder && figure.root.contains(holder))
    .map((holder) => ({ holder, ...rowOf(holder) }))
    .find(({ needs, inner }) => needs > inner + 1);
  if (wide)
    why.push(
      `${nameOf(wide.holder)}'s columns and gaps need ${Math.round(wide.needs)}px of its ${Math.round(wide.inner)}px`,
    );
  return { name: nameOf(element), by: Math.ceil(most), why: why.length ? `, by ${why.join(' and ')}` : '' };
}

// What a grid's columns or a flex row's items and gaps take across, and the width it has for them:
// needs (columns and gaps), inner (the width inside its padding and borders), and, for a row of
// two or more, its parts (each column, named by the widest item in it alone, or each item, with
// its width), its gap, and its padding and borders (edges).
export function rowOf(holder) {
  const style = styleOf(holder),
    rect = holder.getBoundingClientRect(),
    across = (names) => names.reduce((sum, name) => sum + (parseFloat(style[name]) || 0), 0);
  const edges = across(['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']),
    inner = rect.width - edges,
    gap = parseFloat(style.columnGap) || 0;
  const items = [...holder.children].filter((child) => !isPositioned(child) && styleOf(child).display !== 'none');
  const outer = (child) => {
    const own = styleOf(child);
    return child.getBoundingClientRect().width + (parseFloat(own.marginLeft) || 0) + (parseFloat(own.marginRight) || 0);
  };
  const row = (parts) => ({
    needs: parts.reduce((sum, part) => sum + part.w, 0) + gap * Math.max(0, parts.length - 1),
    inner,
    gap,
    edges,
    parts: parts.length > 1 ? parts : null,
  });
  if (style.display.includes('grid')) {
    const tracks = style.gridTemplateColumns.split(/\s+/).map(parseFloat);
    if (tracks.some((track) => !Number.isFinite(track))) return { needs: 0, inner };
    let at = rect.left + (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.paddingLeft) || 0);
    return row(
      tracks.map((w) => {
        const start = at;
        at += w + gap;
        const alone = items
          .map((item) => ({ item, box: item.getBoundingClientRect() }))
          .filter(
            ({ box }) =>
              box.width > 0 &&
              box.width <= w + 1 &&
              box.left + box.width / 2 > start &&
              box.left + box.width / 2 < start + w,
          )
          .sort((a, b) => b.box.width - a.box.width);
        return { name: alone.length ? nameOf(alone[0].item) : null, w };
      }),
    );
  }
  if (!style.display.includes('flex') || !style.flexDirection.startsWith('row') || style.flexWrap !== 'nowrap')
    return { needs: 0, inner };
  return row(items.map((item) => ({ name: nameOf(item), w: outer(item) })));
}

// A row's parts as words that add up: "merge 104 + build 104 + checks 232, 2 gaps of 40, padding 16".
export function rowWords({ parts, gap, edges }) {
  const sizes = parts.map((part, index) => `${part.name ?? `column ${index + 1}`} ${Math.round(part.w)}`).join(' + ');
  const gaps = parts.length - 1,
    between = gap >= 0.5 ? `, ${gaps} gap${gaps > 1 ? 's' : ''} of ${Math.round(gap)}` : '';
  return `${sizes}${between}${edges >= 0.5 ? `, padding ${Math.round(edges)}` : ''}`;
}

const overlap = (a, b, start, size) => Math.min(a[start] + a[size], b[start] + b[size]) - Math.max(a[start], b[start]);

// Two lines of text of different elements on top of each other, judged by the band their glyphs
// fill, not by their line boxes: display type set tight (a numeral at line-height 1) has line
// boxes that overlap where its glyphs do not. Capitals, figures and ascenders reach about 0.78 of
// the size above the baseline, other lower case 0.55; descenders 0.22 below. Accented letters
// and other scripts count as reaching both.
const TALL = /[A-Z0-9bdfhiklt!?#$%&'"/\\()[\]{}|@^]|[^\x00-\x7F]/;
const LOW = /[gjpqyQ,;()[\]{}|/\\_@]|[^\x00-\x7F]/;
export function inkOf({ text, base, size, sideways, y, h }) {
  if (sideways) return { y, h };
  const top = base - (TALL.test(text) ? 0.78 : 0.55) * size,
    bottom = base + (LOW.test(text) ? 0.22 : 0.02) * size;
  return { y: top, h: bottom - top };
}
const touching = (a, b) => overlap(inkOf(a), inkOf(b), 'y', 'h') <= Math.max(2, Math.min(a.size, b.size) * 0.05);
const quoted = (text) => `"${text.length > 28 ? `${text.slice(0, 27).trimEnd()}…` : text}"`;

const STILL_HINT =
  'only in the still figure (a PNG, a reader without motion), where a looping animation is off and one that ' +
  'ends has ended: fine where the motion sets them apart; to clear it, hide one at rest with opacity: 0';

const overlapOf = (a, b) => ({
  a: nameOf(a.owner),
  b: nameOf(b.owner),
  texts: `${quoted(a.text)} / ${quoted(b.text)}`,
});

// What an animation moves or fades may overlap in the still alone, which the author may mean:
// one warning for the figure, however many pairs. What is not seen in the still overlaps nothing.
function textOverlaps(texts, problems) {
  const inMotion = [];
  for (const [a, b] of pairsOf(texts.filter((text) => !text.hidden))) {
    if (a.owner === b.owner || overlap(a, b, 'x', 'w') <= 2 || touching(a, b)) continue;
    if (a.moving || b.moving) inMotion.push(overlapOf(a, b));
    else
      problems.push({ rule: 'text-overlap', ...overlapOf(a, b), hint: 'give the text more room, or move one of them' });
  }
  if (!inMotion.length) return;
  const more = inMotion.length > 1 ? { more: inMotion.length - 1 } : {};
  problems.push({ rule: 'text-overlap', warn: true, ...inMotion[0], ...more, hint: STILL_HINT });
}

// An element's ancestors up to stop or the page, nearest first.
function* ancestorsOf(element, root, stop = root) {
  for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
    if (ancestor === stop || ancestor === root) return;
    yield ancestor;
  }
}

// The classes that name what an element is: a building block or a class of the author's own; else
// the one that says how it lays out (grid, flex); else its first plain one. Never the whole list.
const LAYOUTS = /^(grid|inline-grid|flex|inline-flex|block|inline-block|table|contents)$/;
function namingClasses(element) {
  const plain = [...element.classList].filter((name) => !/[[\]:/!]/.test(name));
  const own = plain.filter((name) => !utility(name));
  if (own.length) return own.slice(0, 2);
  return [plain.find((name) => LAYOUTS.test(name)) || plain[0]].filter(Boolean);
}

// An element as a short selector: its tag and naming classes (div.grid, div.figure).
export function shortSelector(element) {
  return `${element.tagName.toLowerCase()}${namingClasses(element)
    .map((name) => `.${name}`)
    .join('')}`;
}

// An element's name in a problem: its id, else a short selector; where the page has more than one
// such element, with the start of its text (div.relative "CI"), else its place (div.grid, 2 of 3).
export function nameOf(element) {
  if (element.id) return element.id;
  const selector = shortSelector(element),
    root = element.closest('.graphally-page') || element.ownerDocument;
  const query = `${element.tagName.toLowerCase()}${namingClasses(element)
    .map((name) => `.${CSS.escape(name)}`)
    .join('')}`;
  const alike = [...root.querySelectorAll(query)].filter((each) => !each.id);
  if (alike.length < 2) return selector;
  const text = firstText(element);
  return text ? `${selector} "${excerpt(text)}"` : `${selector} (${alike.indexOf(element) + 1} of ${alike.length})`;
}

// The first words an element shows: its first text that is not blank, a title before the rest.
function firstText(element) {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (parent && /^(STYLE|SCRIPT)$/.test(parent.tagName)) continue;
    const text = node.textContent.trim().replace(/\s+/g, ' ');
    if (text) return text;
  }
  return '';
}

// How far a rect sticks out of its holder on each side, where it is more than a pixel.
const overhangOf = (holder, rect) =>
  [
    ['left', holder.x - rect.x],
    ['right', rect.x + rect.w - holder.x - holder.w],
    ['top', holder.y - rect.y],
    ['bottom', rect.y + rect.h - holder.y - holder.h],
  ].filter(([, distance]) => distance > 1);

// Only a drawn block has an edge to stick out of; a plain wrapper has none, and an inline
// span's box is its line, not a frame.
const isFrame = (entry) =>
  entry.painted && !entry.plain && entry.element.tagName !== 'ICON' && styleOf(entry.element).display !== 'inline';

// The painted boxes that hold what is inside them, and what sticks out of them.
class Holders {
  constructor(boxes, root) {
    this.root = root;
    this.frames = new Map(boxes.filter(isFrame).map((entry) => [entry.element, entry]));
  }

  // The nearest painted box around an element.
  holderOf(element) {
    const ancestor = [...ancestorsOf(element, this.root)].find((each) => this.frames.has(each));
    return ancestor ? this.frames.get(ancestor) : null;
  }

  // A text's holder may be its own element.
  holderOfText(owner) {
    return this.frames.get(owner) || this.holderOf(owner);
  }

  // The element or an ancestor below its holder is absolutely positioned.
  positionedBelow(element, holder) {
    if (element === holder.element) return false;
    return [element, ...ancestorsOf(element, this.root, holder.element)].some(isPositioned);
  }

  // An ancestor clips it (overflow: hidden, truncate).
  clipped(element) {
    return [...ancestorsOf(element, this.root)].some(clipsOverflow);
  }

  // The sides where a rect sticks out of its holder; none when it has none or is left alone.
  sidesOut(element, holder, rect) {
    if (!holder || this.positionedBelow(element, holder) || this.clipped(element)) return [];
    return overhangOf(holder.box, rect);
  }
}

const overflowWarning = (what, holder, sides) => ({
  rule: 'box-overflow',
  warn: true,
  box: what,
  in: nameOf(holder.element),
  by: sides.map(([side, distance]) => `${side} ${Math.round(distance)}px`).join(', '),
  hint: 'widen the box that holds it, or narrow what is inside; leave it when it is meant',
});

// Text: once per element, by the line that sticks out furthest.
function worstTextLines(texts, holders) {
  const worst = new Map();
  for (const line of texts) {
    const holder = holders.holderOfText(line.owner),
      sides = holders.sidesOut(line.owner, holder, line);
    const furthest = Math.max(...sides.map(([, distance]) => distance)),
      known = worst.get(line.owner);
    const furthestSoFar = sides.length && !(known && furthest <= known.furthest);
    if (furthestSoFar) worst.set(line.owner, { furthest, holder, sides, text: line.text });
  }
  return [...worst.values()];
}

// A box, an icon or a line of text that sticks out of the painted box holding it: a node wider
// than its group, a word wider than its card. A warning, not a problem: it may be meant, so the
// render still passes. What is placed with position: absolute is placed on purpose (a badge
// hung on a corner, a BPMN timer on a task's edge, a label beside its bar), and so is all
// inside it: those are left alone.
function boxOverflows(boxes, texts, root, problems, named = new Set()) {
  const holders = new Holders(boxes, root);
  for (const entry of boxes.filter((each) => each.painted)) {
    const holder = holders.holderOf(entry.element),
      sides = holders.sidesOut(entry.element, holder, entry.box);
    if (sides.length) problems.push(overflowWarning(nameOf(entry.element), holder, sides));
  }
  for (const { holder, sides, text } of worstTextLines(texts, holders)) {
    if (!named.has(holder.element)) problems.push(overflowWarning(`text "${excerpt(text)}"`, holder, sides));
  }
}

// What sets an element's size along an axis: a utility class (h-[104px]), its style attribute, or
// a rule of the author's (found by letting the size go: the box then grows). Null when nothing does.
const SIZE_PROPERTIES = { y: ['height', 'min-height', 'max-height'], x: ['width', 'min-width', 'max-width'] };
// A size set to a length (h-[104px], w-40, max-h-20), not left to the content (max-w-none, w-max).
const SIZE_SET = {
  y: /(^|;)\s*(height|min-height|max-height|block-size)\s*:\s*(?!none|auto|min-content|max-content|fit-content)[^;]*\d/,
  x: /(^|;)\s*(width|min-width|max-width|inline-size)\s*:\s*(?!none|auto|min-content|max-content|fit-content)[^;]*\d/,
};
const LENGTH = /^(?!none|auto|min-content|max-content|fit-content).*\d/;
const extentAlong = (element, axis) => element.getBoundingClientRect()[axis === 'y' ? 'height' : 'width'];
function grownUnset(element, axis) {
  const [size, least, most] = SIZE_PROPERTIES[axis],
    { style } = element;
  const saved = [size, least, most].map((name) => [
    name,
    style.getPropertyValue(name),
    style.getPropertyPriority(name),
  ]);
  const before = extentAlong(element, axis);
  style.setProperty(size, 'auto', 'important');
  style.setProperty(least, '0px', 'important');
  style.setProperty(most, 'none', 'important');
  const after = extentAlong(element, axis);
  for (const [name, value, priority] of saved) {
    if (value) style.setProperty(name, value, priority);
    else style.removeProperty(name);
  }
  return after - before;
}
function sizeSetter(element, axis) {
  const inline = SIZE_PROPERTIES[axis].find((name) => LENGTH.test(element.style.getPropertyValue(name)));
  if (inline) return `${inline}: ${element.style.getPropertyValue(inline)}`;
  const named = [...element.classList].find((name) => {
    const meaning = utility(name.replace(/^!|!$/g, '')),
      css = typeof meaning === 'string' ? meaning : meaning?.css;
    return typeof css === 'string' && SIZE_SET[axis].test(css);
  });
  if (named) return named;
  // A width in a rule may be a building block's own (a figure's 104px, figure-overflow): only a height.
  return axis === 'y' && grownUnset(element, axis) > 1 ? 'its height in your CSS' : null;
}

// What sets an element's length along an axis ('x' or 'y'): a utility class, its style attribute,
// or a rule of the author's, found by letting the length go (auto, no least or most) and seeing
// the box change. Null when nothing does: it is stretched, or as long as its content.
export function lengthSetter(element, axis) {
  const inline = SIZE_PROPERTIES[axis].find((name) => LENGTH.test(element.style.getPropertyValue(name)));
  if (inline) return `${inline}: ${element.style.getPropertyValue(inline)}`;
  // A share of what holds it (h-full) stretches it as self-stretch does.
  const named = [...element.classList].find((name) => {
    const meaning = utility(name.replace(/^!|!$/g, '')),
      css = typeof meaning === 'string' ? meaning : meaning?.css;
    return typeof css === 'string' && SIZE_SET[axis].test(css) && !/:\s*[\d.]+%/.test(css);
  });
  if (named) return named;
  const before = extentAlong(element, axis);
  const grown = grownUnset(element, axis);
  return Math.abs(grown) > 1 && before > 0 ? `its ${axis === 'y' ? 'height' : 'width'} in your CSS` : null;
}

// How far a rect runs past a box along an axis, at its far end and its near end.
const pastAlong = (box, rect, axis) =>
  axis === 'y'
    ? { end: rect.y + rect.h - box.y - box.h, start: box.y - rect.y }
    : { end: rect.x + rect.w - box.x - box.w, start: box.x - rect.x };

// Whether a line of text that runs out downwards is one of two or more its element wrapped into,
// not broken by hand (a <br>, kept newlines).
function wraps(figure, line, axis) {
  if (axis !== 'y' || /nowrap|pre/.test(styleOf(line.owner).whiteSpace) || line.owner.querySelector('br')) return false;
  const tops = new Set(figure.texts.filter((text) => text.owner === line.owner).map((text) => Math.round(text.y)));
  return tops.size > 1;
}

// The box of a fixed size that a line of text has run out of: the nearest element around it, the
// text's own included, that the text runs past along an axis the author fixed the size of (a figure
// given h-[104px] too short for its words). Null when there is none. A box of no size along the
// axis (w-0, an anchor for a label) holds nothing on purpose; what is placed absolutely is placed.
export function overflowedBoxOf(figure, line) {
  const holders = new Holders([], figure.root);
  for (let element = line.owner; element && element !== figure.root; element = element.parentElement) {
    if (isPositioned(element) || holders.clipped(line.owner)) return null;
    const box = figure.boxOf(element);
    for (const axis of ['y', 'x']) {
      const past = pastAlong(box, line, axis),
        by = Math.max(past.end, past.start);
      if (by <= 1.5 || (axis === 'y' ? box.h : box.w) < 2) continue;
      const setter = sizeSetter(element, axis);
      if (setter)
        return { element, axis, by, setter, size: axis === 'y' ? box.h : box.w, wrapped: wraps(figure, line, axis) };
    }
  }
  return null;
}

// What a fixed-size box overflowed by, said as its fix: the setter, how much more it needs. Text
// that wrapped onto another line is kept on one line first: the box was sized for one.
export function overflowFix({ axis, by, setter, size, wrapped }) {
  const what = axis === 'y' ? 'height' : 'width',
    least = Math.ceil(size + by);
  const exact = /^(h|w|size)-/.test(setter) ? ` (${axis === 'y' ? 'h' : 'w'}-[${least}px])` : '';
  if (wrapped)
    return `the text wrapped onto another line, which the ${what} (${setter}) has no room for: keep it on one line with whitespace-nowrap, or make the ${what} at least ${least}px${exact}`;
  return `its ${what} is set (${setter}) ${Math.round(by)}px too ${axis === 'y' ? 'short' : 'narrow'} for what it holds: make it at least ${least}px${exact}, or remove the ${what}`;
}

// Content that runs out of a box whose size the author fixed: the box is named, with its fix, once
// by the line of text that runs out furthest. The boxes it is reported on are returned, so that
// box-overflow does not name them again.
function fixedSizeOverflows(figure, texts, problems) {
  const worst = new Map();
  for (const line of texts) {
    const found = overflowedBoxOf(figure, line);
    if (found && !(worst.get(found.element)?.by >= found.by)) worst.set(found.element, { ...found, text: line.text });
  }
  for (const found of worst.values()) {
    problems.push({
      rule: 'content-overflow',
      warn: true,
      box: nameOf(found.element),
      text: `"${excerpt(found.text)}"`,
      by: `${Math.round(found.by)}px`,
      hint: `the text runs out of ${nameOf(found.element)}: ${overflowFix(found)}`,
    });
  }
  return new Set(worst.keys());
}

// A figure's name wider than the figure: a figure is 104px wide and wraps its name, so a name kept
// on one line (whitespace-nowrap) runs out of it, and lines attach to the 104px box, inside the
// words. Once per figure, by its widest line.
function figureOverflows(boxes, texts, root, problems) {
  const holders = new Holders([], root);
  for (const entry of boxes.filter((each) => each.element.matches('.figure'))) {
    const holder = { element: entry.element, box: entry.box };
    const lines = texts.filter((line) => line.owner === entry.element || entry.element.contains(line.owner));
    const out = lines.flatMap((line) =>
      holders.sidesOut(line.owner, holder, line).filter(([side]) => side === 'left' || side === 'right'),
    );
    if (!out.length) continue;
    problems.push({
      rule: 'figure-overflow',
      warn: true,
      box: nameOf(entry.element),
      by: `${Math.round(Math.max(...out.map(([, distance]) => distance)))}px`,
      hint:
        `a figure is ${Math.round(entry.box.w)}px wide and wraps its name; this name runs out of it, so lines attach to that box, inside the words: ` +
        'add w-max to make the figure as wide as its name, or let the name wrap',
    });
  }
}

// A building block wider than the grid column it stands in: a node is 150px at least, a figure
// 104px and a tile 112px, so in a narrower column (grid-cols-4 on a narrow page) it reaches into
// the gap beside it, where lines run. Only in columns the page shares out alike (grid-cols-N):
// columns of widths the author wrote may be narrow on purpose (an item centred over a gutter).
const BLOCK_FIT = { node: 'min-w-0', figure: 'w-auto', tile: 'w-auto' };
function sharedAlike(grid) {
  const tracks = styleOf(grid).gridTemplateColumns.split(/\s+/).map(parseFloat);
  return tracks.length > 1 && tracks.every((track) => Math.abs(track - tracks[0]) < 1);
}
function columnSpills(boxes, problems) {
  for (const { element } of boxes) {
    const block = Object.keys(BLOCK_FIT).find((name) => element.classList.contains(name));
    const fits = !block || isPositioned(element) || !element.parentElement || !sharedAlike(element.parentElement);
    const spill = fits ? 0 : columnSpill(element);
    if (spill <= 1) continue;
    problems.push({
      rule: 'column-spill',
      warn: true,
      box: nameOf(element),
      by: `${spill}px`,
      hint:
        `a ${block} is ${block === 'node' ? '150px wide at least' : `${Math.round(element.getBoundingClientRect().width)}px wide`}, ` +
        `${spill}px wider than its grid column, so it reaches into the gap: add ${BLOCK_FIT[block]} to fit it to the column, or widen the column`,
    });
  }
}

// A task's label under its type's marker, which sits in the top-left corner, 6 to 22px in.
const TASK_TYPES = ['user', 'service', 'send', 'receive', 'manual', 'script', 'business-rule'];
const isTyped = (element) => {
  const words = (element.getAttribute('shape') || '').trim().split(/\s+/);
  return /^(task|activity)$/.test(words[0]) && words.some((word) => TASK_TYPES.includes(word));
};
function markerOverlaps(boxes, texts, problems) {
  for (const { element, box } of boxes.filter((entry) => isTyped(entry.element))) {
    const mark = { x: box.x + 6, y: box.y + 6, w: 16, h: 16 };
    const hit = texts.find(
      (text) => text.owner === element && overlap(text, mark, 'x', 'w') > 0 && overlap(inkOf(text), mark, 'y', 'h') > 0,
    );
    if (!hit) continue;
    problems.push({
      rule: 'marker-overlap',
      box: nameOf(element),
      text: quoted(hit.text),
      hint: 'the label runs under the task type marker: keep padding-left at 26px, or shorten the label',
    });
  }
}

// A field: a tinted or framed area painted behind the items it is placed with, reaching past them
// with negative margins (-mx-4). Two fields that overlap read as one, or as one inside the other:
// their margins reach further into the gap between them than the gap is wide. Not where the
// overlap is unseen (opaque, unbordered bands stacked to meet, as lanes are), nor deeper than
// the margins reach (a frame placed across a band on purpose).
const FIELD_GAP = 4;
const MARGINS = ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'];
const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
const isField = (entry) =>
  entry.painted &&
  !entry.plain &&
  !isPositioned(entry.element) &&
  MARGINS.some((side) => parseFloat(styleOf(entry.element)[side]) < -0.5);
const holdsBox = (outer, inner) =>
  inner.x >= outer.x - 1 &&
  inner.y >= outer.y - 1 &&
  inner.x + inner.w <= outer.x + outer.w + 1 &&
  inner.y + inner.h <= outer.y + outer.h + 1;
const alphaOf = (colour) => {
  const [, comma, slash] = /,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/.exec(colour) || [];
  return comma || slash ? parseFloat(comma ?? slash) : 1;
};
// A field whose overlap shows: it has a border, or a fill seen through.
function showsOverlap(element) {
  const style = styleOf(element);
  const bordered = SIDES.some(
    (side) => parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== 'none',
  );
  return bordered || alphaOf(style.backgroundColor) < 1;
}
// How far two fields' margins reach towards each other: the left's right and the right's left
// margin, or the upper's bottom and the lower's top.
function reachOf(a, b, axis) {
  const [first, second] =
    axis === 'column' ? (a.box.x <= b.box.x ? [a, b] : [b, a]) : a.box.y <= b.box.y ? [a, b] : [b, a];
  const [end, start] = axis === 'column' ? ['marginRight', 'marginLeft'] : ['marginBottom', 'marginTop'];
  return (
    -Math.min(0, parseFloat(styleOf(first.element)[end])) - Math.min(0, parseFloat(styleOf(second.element)[start]))
  );
}
function fieldOverlaps(boxes, problems) {
  for (const [a, b] of pairsOf(boxes.filter(isField))) {
    const across = overlap(a.box, b.box, 'x', 'w'),
      down = overlap(a.box, b.box, 'y', 'h');
    // Side by side (they share rows) or one above the other; overlapping by more than a border.
    const [by, axis] = down > 1 && down >= across ? [across, 'column'] : across > 1 ? [down, 'row'] : [0];
    if (by <= 1 || holdsBox(a.box, b.box) || holdsBox(b.box, a.box) || by > reachOf(a, b, axis) + 1) continue;
    if (!showsOverlap(a.element) && !showsOverlap(b.element)) continue;
    problems.push({
      rule: 'field-overlap',
      warn: true,
      a: nameOf(a.element),
      b: nameOf(b.element),
      by: `${Math.round(by)}px`,
      hint:
        `the two fields overlap: their negative margins take up the ${axis} gap between them; ` +
        `widen that gap by ${Math.round(by) + FIELD_GAP}px or more, or reach less far with the margins`,
    });
  }
}

// Turned boxes and text were read unturned, so the checks leave them out; what is not seen in
// the still (walk.js) sticks out of nothing.
export function checkBoxes(figure) {
  const unturnedTexts = figure.texts.filter((text) => !text.turned),
    seenTexts = unturnedTexts.filter((text) => !text.hidden),
    seenBoxes = figure.boxes.filter((entry) => !entry.turned && !entry.hidden);
  textOverlaps(unturnedTexts, figure.problems);
  markerOverlaps(seenBoxes, seenTexts, figure.problems);
  const fixed = fixedSizeOverflows(figure, seenTexts, figure.problems);
  boxOverflows(seenBoxes, seenTexts, figure.root, figure.problems, fixed);
  figureOverflows(seenBoxes, seenTexts, figure.root, figure.problems);
  columnSpills(seenBoxes, figure.problems);
  fieldOverlaps(seenBoxes, figure.problems);
}

// The width an element is given, as written (w-[0.01%], width: 0.1%), where it is a length above
// zero: a bar for a value too small to see. Null for none.
function widthWritten(element) {
  const some = (value) => !/^\s*(auto|0|0px|0%|min-content|max-content|fit-content)?\s*$/.test(value);
  const inline = element.style.getPropertyValue('width');
  if (inline) return some(inline) ? `width: ${inline}` : null;
  return (
    [...element.classList].find((name) => {
      const meaning = utility(name.replace(/^!|!$/g, '')),
        css = typeof meaning === 'string' ? meaning : meaning?.css;
      const width = typeof css === 'string' && /(^|;)\s*width\s*:\s*([^;]+)/.exec(css);
      return width && some(width[2]);
    }) || null
  );
}

// A painted element (a background, a border) laid out with no width or no height shows nothing:
// a bar with no width of its own in a box that shrinks to its content (a flex row, a shape, a
// grid cell that centres), or one whose height comes only from content it does not have. What is
// not seen in the still, or moves, is left alone.
export function checkZeroSize(figure) {
  for (const entry of figure.boxes) {
    const { box } = entry;
    if (!('background' in entry) || entry.plain || entry.trunk || entry.hidden || entry.moving || entry.turned)
      continue;
    if (box.w >= 0.5 && box.h >= 0.5) continue;
    // A width of its own in a box that has one: a value too small to see.
    const across = box.w < 0.5,
      holder = entry.element.parentElement,
      tiny = across && holder && holder.getBoundingClientRect().width >= 2 && widthWritten(entry.element);
    figure.problems.push({
      rule: 'zero-size',
      warn: true,
      box: nameOf(entry.element),
      size: `${Math.round(box.w * 10) / 10}×${Math.round(box.h * 10) / 10}px`,
      hint: tiny
        ? `its width (${tiny}) comes to under half a pixel, so it does not show: add min-w-[3px] to keep a small value visible`
        : across
          ? 'it is painted but laid out 0px wide, so it does not show: give it a width (w-full, w-40), or let its container stretch it (a block in a plain box fills the width; a flex row or a centring grid shrinks it to its content)'
          : 'it is painted but laid out 0px tall, so it does not show: give it a height (h-3), or content',
    });
  }
}

// How far an element is wider than the grid area it is placed in: a block of a fixed or least
// width in a narrow column reaches into the gap beside it. 0 outside a grid, or where it fits.
export function columnSpill(element) {
  const parent = element?.parentElement;
  if (!parent || !styleOf(parent).display.includes('grid')) return 0;
  const style = styleOf(parent),
    tracks = style.gridTemplateColumns.split(/\s+/).map(parseFloat);
  if (!tracks.length || tracks.some((track) => !Number.isFinite(track))) return 0;
  const gap = parseFloat(style.columnGap) || 0,
    outer = parent.getBoundingClientRect(),
    box = element.getBoundingClientRect();
  const left = outer.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
  const own = styleOf(element),
    span =
      Number(/span (\d+)/.exec(own.gridColumnEnd)?.[1]) || Number(own.gridColumnEnd) - Number(own.gridColumnStart) || 1;
  // The column its middle stands in, and the ones it spans from there.
  let at = left,
    column = 0;
  const middle = box.left + box.width / 2;
  while (column < tracks.length - 1 && middle > at + tracks[column] + gap / 2) at += tracks[column++] + gap;
  const spanned = tracks.slice(column, column + Math.max(1, span));
  const area = spanned.reduce((sum, track) => sum + track, 0) + gap * (spanned.length - 1);
  return Math.max(0, Math.round(box.width - area));
}
