// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Figures line up on their icons. A figure (an icon over its name and a <small> line) in a row
// that centres its items (items-center) is aligned on its icon's middle, not on its box, as CSS
// aligns text on its baseline: figures side by side share one icon line however many lines their
// words take, and lines between them run straight along it. The other items centred in the row (a
// box, a column of checks, a rail) align their own middles to that line. It is done with the
// layout's own means and adds no room of its own: the icon line sits as far below the row's top as
// the tallest part above it (an icon's top half, half a box), the row is that plus the deepest
// part below it, and each item gets the margin above and below that puts its icon (or middle) on
// the line. self-center on a figure centres the whole figure, icon and words, as CSS does: a large
// icon whose lines fan out to a column of items, the fan centred on the figure as a whole; on
// another item it keeps that item out of the line. Lines meet a figure's sides at its icon's
// middle, or at its box's with self-center (route/ports.js).

const styleOf = (element) => getComputedStyle(element);
const isPlaced = (element) => /^(absolute|fixed)$/.test(styleOf(element).position);

// A figure's own icon.
const iconOf = (element) => element.querySelector(':scope > icon');

// A container whose items it aligns up and down: a grid, or a flex row.
function alignsUpright(container) {
  const style = styleOf(container);
  if (style.display.includes('grid')) return true;
  return style.display.includes('flex') && style.flexDirection.startsWith('row');
}

const SELF = new Set(['auto', 'normal']);
const CENTRE = new Set(['center', 'safe center']);

// The figure centred whole: self-center on it, in a container that aligns it up and down.
const centredWhole = (element) =>
  element.parentElement && alignsUpright(element.parentElement) && styleOf(element).alignSelf === 'center';

// The figure's icon, when lines meet its sides there and it lines up on it; else null.
export function figureIcon(element) {
  if (!element.matches?.('.figure')) return null;
  const icon = iconOf(element);
  return icon && !centredWhole(element) ? icon : null;
}

// An item its container centres up and down by its alignment (items-center), not by its own.
function centredByRow(element) {
  const container = element.parentElement;
  return (
    container &&
    alignsUpright(container) &&
    !isPlaced(element) &&
    styleOf(element).display !== 'none' &&
    SELF.has(styleOf(element).alignSelf) &&
    CENTRE.has(styleOf(container).alignItems)
  );
}

// An element's margin box, up and down.
function marginBox(element) {
  const rect = element.getBoundingClientRect(),
    style = styleOf(element);
  const top = rect.top - parseFloat(style.marginTop),
    bottom = rect.bottom + parseFloat(style.marginBottom);
  return { top, bottom, middle: (top + bottom) / 2 };
}

// The margins each reading added, by element, with the element's own as written in its style
// attribute: put back before the page is read again, so that a reading starts from the source.
const added = new WeakMap();
const linedIn = new WeakMap();

function putBack(lined) {
  for (const element of lined) {
    const own = added.get(element);
    if (!own) continue;
    for (const [property, value, priority] of own) {
      if (value) element.style.setProperty(property, value, priority);
      else element.style.removeProperty(property);
    }
    added.delete(element);
  }
  lined.clear();
}

function addMargins(lined, element, above, below) {
  if (above < 0.5 && below < 0.5) return;
  const style = styleOf(element),
    own = ['margin-top', 'margin-bottom'].map((property) => [
      property,
      element.style.getPropertyValue(property),
      element.style.getPropertyPriority(property),
    ]);
  const top = parseFloat(style.marginTop) + above,
    bottom = parseFloat(style.marginBottom) + below;
  added.set(element, own);
  lined.add(element);
  if (above >= 0.5) element.style.setProperty('margin-top', `${top}px`, own[0][2]);
  if (below >= 0.5) element.style.setProperty('margin-bottom', `${bottom}px`, own[1][2]);
}

// The rows of centred figures: per container, the figures centred on one middle (one grid row,
// one flex line), with the other items centred there that are not figures.
function rowsOf(root) {
  const rows = [];
  const figures = [...root.querySelectorAll('.figure')].filter((element) => iconOf(element) && centredByRow(element));
  for (const element of figures) {
    if (!figureIcon(element)) continue;
    const { middle } = marginBox(element),
      container = element.parentElement;
    let row = rows.find((each) => each.container === container && Math.abs(each.middle - middle) < 1);
    if (!row) rows.push((row = { container, middle, figures: [] }));
    row.figures.push(element);
  }
  // A figure without an icon keeps its icon's room among figures with one (page/block-css.js),
  // which lines its name up with theirs: it is left as it is.
  for (const row of rows) {
    row.others = [...row.container.children].filter(
      (child) =>
        !child.matches('.figure') &&
        centredByRow(child) &&
        child.getBoundingClientRect().height > 0 &&
        Math.abs(marginBox(child).middle - row.middle) < 1,
    );
  }
  return rows;
}

// How tall an item's margin box is above the point it aligns on (a figure's icon's middle, another
// item's own middle), and below it.
function partOf(element, figure) {
  const box = marginBox(element),
    mark = (figure ? iconOf(element) : element).getBoundingClientRect(),
    middle = mark.top + mark.height / 2;
  return { element, above: middle - box.top, below: box.bottom - middle };
}

// Lines the figures up on their icons; what the last reading added is put back first. The page
// is laid out again when it is next read.
export function lineUpFigures(root) {
  if (!linedIn.has(root)) linedIn.set(root, new Set());
  const lined = linedIn.get(root);
  putBack(lined);
  const changes = [];
  for (const row of rowsOf(root)) {
    const parts = [
      ...row.figures.map((element) => partOf(element, true)),
      ...row.others.map((element) => partOf(element, false)),
    ];
    if (parts.length < 2) continue;
    const above = Math.max(...parts.map((part) => part.above)),
      below = Math.max(...parts.map((part) => part.below));
    for (const part of parts) changes.push([part.element, above - part.above, below - part.below]);
  }
  for (const [element, above, below] of changes) addMargins(lined, element, above, below);
}
