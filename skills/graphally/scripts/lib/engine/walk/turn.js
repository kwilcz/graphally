// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Turns: rotate, scale and transform. A turned element is read unturned and drawn in a group that
// turns it about its transform-origin, with all inside it. Its outline on the page, turned, is
// kept for the page's size; its boxes and text, read unturned, are marked so that the checks
// leave them out.
import { roundTo, openTag } from '../svg.js';
import { turnMatrixOf } from '../css/transform.js';
import { MOVES, plainMove, translateInPixels } from '../page/css-animation.js';

// A matrix that turns about the page's origin, shifted so that it turns about the pivot instead.
function aboutPivot(matrix, pivotX, pivotY) {
  const shiftX = pivotX + matrix.e - matrix.a * pivotX - matrix.c * pivotY;
  const shiftY = pivotY + matrix.f - matrix.b * pivotX - matrix.d * pivotY;
  const placed = [matrix.a, matrix.b, matrix.c, matrix.d, shiftX, shiftY];
  return `matrix(${placed.map((value) => roundTo(value, 4)).join(' ')})`;
}

// The group that turns the element, and the function that ends the turn once all inside it is
// drawn; null for an element that does not turn.
export function startTurn(figure, element, style) {
  const matrix = turnMatrixOf(style);
  if (!matrix) return null;
  const [originX, originY] = style.transformOrigin.split(' ').map(parseFloat);
  const inlineTransforms = [element.style.transform, element.style.rotate, element.style.scale];
  figure.turnedOutlines.push(figure.boxOf(element));
  const firstBox = figure.boxes.length,
    firstText = figure.texts.length;
  element.style.transform = element.style.rotate = element.style.scale = 'none';
  const unturned = figure.boxOf(element),
    pivotX = unturned.x + originX,
    pivotY = unturned.y + originY;
  return {
    group: openTag('g', { transform: aboutPivot(matrix, pivotX, pivotY) }),
    end: () => {
      [element.style.transform, element.style.rotate, element.style.scale] = inlineTransforms;
      const inside = [...figure.boxes.slice(firstBox), ...figure.texts.slice(firstText)];
      for (const entry of inside) entry.turned = true;
    },
  };
}

// Where the element rests as one matrix: its translate, rotate, scale and transform, in CSS's
// order. Null when nothing moves or turns it, or a 2D matrix cannot hold it.
function restMatrixOf(rest, box) {
  const move = rest.translate !== 'none' && translateInPixels(rest.translate, box).split(' ').slice(0, 2).join(', ');
  const parts = [
    move && `translate(${move})`,
    rest.rotate !== 'none' && `rotate(${rest.rotate})`,
    rest.scale !== 'none' && `scale(${rest.scale.split(' ').join(',')})`,
    rest.transform !== 'none' && rest.transform,
  ].filter(Boolean);
  try {
    const matrix = new DOMMatrix(parts.join(' '));
    return matrix.isIdentity ? null : matrix;
  } catch {
    return null;
  }
}

// A move or turn as CSS can take it: translate's percentages as px of the element's box.
const moveIn = (box) => (property, value) =>
  `${property}: ${property === 'translate' ? translateInPixels(value, box) : value}`;

// An element whose CSS animation moves or turns it (css-animation.js) is read where the layout
// put it, with nothing moving it, and drawn there. Where it rests (its own transform, or the
// last keyframe of an animation that fills forwards) goes on its animation's group: as an
// attribute, which what ignores CSS keeps, and as the properties the animation then changes
// (css.rest), set about the element's own transform-origin. Where the animation starts from
// something else (css.from: the element's own style, under an animation that ends elsewhere),
// that holds while the figure moves. Moved from where it was read, the element is left out of
// the checks, as a turned one is.
export function startMotion(figure, element, style, css) {
  const rest = Object.fromEntries(MOVES.map((property) => [property, plainMove(style[property])]));
  const [originX, originY] = style.transformOrigin.split(' ').map(parseFloat);
  const outline = figure.boxOf(element),
    firstBox = figure.boxes.length,
    firstText = figure.texts.length;
  const hold = element.animate(
    { transform: 'none', translate: 'none', rotate: 'none', scale: 'none' },
    { fill: 'forwards' },
  );
  const box = figure.boxOf(element),
    pivotX = box.x + originX,
    pivotY = box.y + originY;
  const matrix = restMatrixOf(rest, box),
    declare = moveIn(box);
  if (matrix) figure.turnedOutlines.push(outline);
  const resting = MOVES.filter((property) => rest[property] !== 'none' || (matrix && property === 'transform'));
  css.box = box;
  css.rest = [
    'transform-box: view-box',
    `transform-origin: ${roundTo(pivotX, 2)}px ${roundTo(pivotY, 2)}px`,
    ...resting.map((property) => declare(property, rest[property])),
  ].join('; ');
  css.from = MOVES.filter((property) => css.base[property] !== rest[property]).map((property) =>
    declare(property, css.base[property]),
  );
  return {
    group: null,
    rest: matrix ? aboutPivot(matrix, pivotX, pivotY) : null,
    end: () => {
      hold.cancel();
      if (!matrix) return;
      const inside = [...figure.boxes.slice(firstBox), ...figure.texts.slice(firstText)];
      for (const entry of inside) entry.turned = true;
    },
  };
}
