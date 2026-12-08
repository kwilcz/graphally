// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// An item that stands alone in a figure of connected items: no line reaches it or a group that
// holds it (lines to a group stand for what it holds), no badge says who uses it, no arrow the
// script drew ends at it. A reviewer asks what it is for.

// How near a drawn arrow's end must come to an item to count as reaching it.
const REACH = 14;

const near = (point, box) =>
  point.x >= box.x - REACH &&
  point.x <= box.x + box.w + REACH &&
  point.y >= box.y - REACH &&
  point.y <= box.y + box.h + REACH;

// The ends of everything the script drew: arrows and curves, and each path's first and last point.
function drawnEnds(drawings) {
  return drawings.flatMap(
    (drawing) => drawing.ends || (drawing.points ? [drawing.points[0], drawing.points.at(-1)] : []),
  );
}

// The names of the icons used as badges: the shared services some item says it uses.
function badgeIcons(root) {
  return new Set([...root.querySelectorAll('.badge icon')].map((icon) => icon.getAttribute('name')));
}

export function checkLoneItems(figure) {
  const { edges, drawings, boxes } = figure;
  if (edges.length < 3) return;
  const ends = edges.flatMap((edge) => [edge.from, edge.to]).filter(Boolean),
    drawn = drawnEnds(drawings);
  const badges = badgeIcons(figure.root);
  for (const { element, box } of boxes) {
    if (!element.classList.contains('figure') || element.closest('.key')) continue;
    if (ends.some((end) => end.contains(element) || element.contains(end))) continue;
    const icon = element.querySelector(':scope > icon')?.getAttribute('name');
    if (icon && badges.has(icon)) continue;
    if (drawn.some((point) => near(point, box))) continue;
    const name = [...element.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent.trim())
      .join(' ')
      .trim();
    figure.problems.push({
      rule: 'item-alone',
      warn: true,
      item: element.id || name || element.tagName.toLowerCase(),
      hint: 'nothing reaches it: connect it, put its icon as a badge on what uses it, or say in the note what it is for',
    });
  }
}
