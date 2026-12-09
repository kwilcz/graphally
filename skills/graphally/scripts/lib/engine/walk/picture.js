// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Pictures: icons, images and inline SVG, drawn in the element's content box.
import { svgElement, attributesOf, boxAttributes, escapeXml } from '../svg.js';
import { contentBoxOf } from '../css/box.js';
import { MOVES, animatedOf, animates, animationOf, cssName, paintIn, plainMove } from '../page/css-animation.js';

const IMAGE_ASPECT = { contain: 'xMidYMid meet', 'scale-down': 'xMidYMid meet', cover: 'xMidYMid slice' };
const PICTURE_TAGS = new Set(['ICON', 'IMG', 'svg']);

export const isPicture = (element) => PICTURE_TAGS.has(element.tagName);
const inkOf = (figure, style) => figure.paintOf(style.color) || 'var(--ink)';

// Paint and type the diagram's stylesheet gives an inline SVG's marks (`.lane path { stroke: … }`)
// do not travel with the copy, so they go onto the marks as attributes: each value that differs
// from what the mark would inherit, colours as tokens where they are one. A mark's own attribute
// stays.
const INITIAL = {
  fill: 'rgb(0, 0, 0)',
  stroke: 'none',
  'stroke-width': '1px',
  'stroke-dasharray': 'none',
  'stroke-dashoffset': '0px',
  'stroke-linecap': 'butt',
  'stroke-linejoin': 'miter',
  'fill-opacity': '1',
  'stroke-opacity': '1',
  opacity: '1',
};
const PAINT = Object.keys(INITIAL);
const TYPE = ['font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor'];
const written = (figure, name, value) =>
  name === 'fill' || name === 'stroke' ? figure.paintOf(value) || 'none' : value.replace(/px\b/g, '');

function paintMark(figure, mark, markCopy, parent) {
  const own = getComputedStyle(mark);
  for (const name of parent ? [...PAINT, ...TYPE] : PAINT) {
    const value = own.getPropertyValue(name);
    const inherited = name === 'opacity' || !parent ? INITIAL[name] : parent.getPropertyValue(name);
    if (value !== inherited && !markCopy.hasAttribute(name)) markCopy.setAttribute(name, written(figure, name, value));
  }
}

// An inline SVG's text is set in the type of the page around it, as in a page.
const typeOf = (element, style) =>
  element.querySelector('text')
    ? TYPE.slice(0, 4)
        .map((name) => `; ${name}: ${style.getPropertyValue(name)}`)
        .join('')
    : '';

// A mark the diagram's CSS animates (css-animation.js) plays in the figure as in the page: the
// copy is named for its animation, and takes by CSS what the stylesheet gave the mark and does
// not travel as paint: where each animated property rests (still), what it starts from where an
// animation that ends leaves it elsewhere (from), and what a transform turns about.
function carryAnimation(figure, mark, markCopy) {
  const animation = animationOf(figure, mark);
  if (!animation?.css) return;
  const { css } = animation,
    style = getComputedStyle(mark);
  const still = animates(animation, MOVES)
    ? [`transform-box: ${style.transformBox}`, `transform-origin: ${style.transformOrigin}`]
    : [];
  css.from = [];
  for (const property of animatedOf(css.tracks)) {
    const name = cssName(property),
      rest = plainMove(style.getPropertyValue(name)),
      base = css.base[property];
    if (/[<&]/.test(rest + base)) continue;
    if (rest !== base) css.from.push(`${name}: ${paintIn(figure, name, base)}`);
    else if (PAINT.includes(name) || rest === 'none') continue;
    still.push(`${name}: ${paintIn(figure, name, rest)}`);
  }
  css.rest = still.join('; ');
  markCopy.setAttribute('data-anim', animation.index);
}

function carryPaint(figure, original, copy) {
  const marks = [original, ...original.querySelectorAll('*')],
    copies = [copy, ...copy.querySelectorAll('*')];
  marks.forEach((mark, index) => {
    paintMark(figure, mark, copies[index], mark === original ? null : getComputedStyle(mark.parentElement));
    if (mark !== original) carryAnimation(figure, mark, copies[index]);
  });
}

// An inline <svg>, copied into the figure at its content box and coloured by its CSS colour.
// Without a viewBox, the drawing keeps the size its own width and height gave it.
function inlineSvgOf(figure, element, style, placement) {
  const copy = element.cloneNode(true);
  carryPaint(figure, element, copy);
  for (const attribute of ['x', 'y', 'width', 'height', 'style', 'class', 'id']) {
    copy.removeAttribute(attribute);
  }
  const width = element.getAttribute('width'),
    height = element.getAttribute('height');
  if (!copy.hasAttribute('viewBox') && Number(width) > 0 && Number(height) > 0) {
    copy.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }
  copy.setAttribute('style', `color: ${inkOf(figure, style)}${typeOf(element, style)}`);
  // An inline SVG clips to its box unless its CSS says overflow: visible, as in a page.
  if (style.overflow === 'visible') copy.setAttribute('overflow', 'visible');
  return new XMLSerializer().serializeToString(copy).replace(/^<svg /, `<svg${attributesOf(placement)} `);
}

// An <img>, embedded as a data: URL by the CLI (run.js) so the SVG keeps it wherever it is
// opened. An image that did not load, or could not be embedded, is reported.
function imageOf(figure, element, style, placement) {
  const source = element.currentSrc || element.src;
  const written = element.dataset.src || element.getAttribute('src') || '';
  if (!element.complete || !element.naturalWidth) {
    figure.problems.push({
      rule: 'image-missing',
      src: written,
      hint: 'the image did not load: check the path, relative to the diagram file',
    });
    return null;
  }
  if (!source.startsWith('data:')) {
    figure.problems.push({
      rule: 'image-link',
      warn: true,
      src: written,
      hint: 'the SVG links the image instead of holding it: use a file next to the diagram',
    });
  }
  const aspect = IMAGE_ASPECT[style.objectFit] || 'none';
  return svgElement('image', { href: escapeXml(source), ...placement, preserveAspectRatio: aspect });
}

export function drawPicture(figure, element, style, box) {
  if (element.tagName === 'ICON') {
    if (!element.dataset.symbol) return;
    const symbol = { href: `#${element.dataset.symbol}`, ...boxAttributes(box) };
    figure.out.push(svgElement('use', { ...symbol, style: `color: ${inkOf(figure, style)}` }));
    return;
  }
  const placement = boxAttributes(contentBoxOf(style, box));
  const drawn = element.tagName === 'svg' ? inlineSvgOf : imageOf;
  const picture = drawn(figure, element, style, placement);
  if (picture) figure.out.push(picture);
}
