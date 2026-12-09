// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The walk: the laid-out page, element by element, becomes the figure's markup, boxes and text.
import { fmt, roundTo, openTag, svgElement, escapeXml } from '../svg.js';
import { drawText } from './text.js';
import { isPicture, drawPicture } from './picture.js';
import { clipsContent, openClip, openPolygonClip, holdsContent, outlineOf } from './paints.js';
import { startTurn, startMotion } from './turn.js';
import { MOVES, animationOf, animates } from '../page/css-animation.js';
import { drawFrame } from './frame.js';

// data-step="n": the element appears in its turn when the figure is shown (see motion.js).
function stepOf(figure, element) {
  const value = element.getAttribute('data-step');
  if (value == null) return 0;
  if (!(Number(value) > 0)) {
    figure.problems.push({
      rule: 'bad-attribute',
      attr: 'data-step',
      value,
      ...(element.id ? { id: element.id } : {}),
      hint: 'a number from 1, the order the element appears in',
    });
    return 0;
  }
  figure.steps.add(Number(value));
  return Number(value);
}

// The groups an element is drawn in, outermost first: its step and animation when the figure is
// shown, its opacity and grey filter (what disabled does), and its turn. What an animation
// changes sits on the animation's own group, as an attribute the animation overrides: the
// element's opacity when it fades, visibility when it shows a hidden element, and the transform
// it rests at when it moves. Returns the function that closes them, innermost first.
function openGroups(figure, element, style, turn, animation) {
  const fades = animation && animates(animation, ['opacity']),
    ownOpacity = parseFloat(style.opacity);
  const opacity = fades ? 1 : ownOpacity,
    grey = /grayscale\((?!0\b|0%)/.test(style.filter);
  if (grey) figure.greyed = true;
  const step = stepOf(figure, element);
  const groups = [
    step && openTag('g', { 'data-step': step }),
    animation &&
      openTag('g', {
        'data-anim': animation.index,
        opacity: fades && ownOpacity < 1 && roundTo(ownOpacity, 3),
        visibility: style.visibility === 'hidden' && 'hidden',
        transform: turn?.rest,
      }),
    (opacity < 1 || grey) &&
      openTag('g', {
        opacity: opacity < 1 && fmt(opacity),
        filter: grey && `url(#${figure.id}-grey)`,
      }),
    turn?.group,
  ].filter(Boolean);
  figure.out.push(...groups);
  if (animation?.css) startsFrom(animation.css, style, fades);
  return () => {
    for (let count = 0; count < groups.length; count++) figure.out.push('</g>');
    turn?.end();
  };
}

// Where an animation that ends leaves the element faded or shown otherwise than its own style
// does, that style holds while the figure moves: the animation starts from it.
function startsFrom(css, style, fades) {
  const own = [
    fades && Number(css.base.opacity) !== Number(style.opacity) && `opacity: ${css.base.opacity}`,
    css.base.visibility !== style.visibility && `visibility: ${css.base.visibility}`,
  ];
  css.from = [...own.filter(Boolean), ...(css.from || [])];
}

// A list item with disc bullets: its bullet, before its first line.
function bulletOf(figure, element, style) {
  if (style.display !== 'list-item' || style.listStyleType !== 'disc' || !element.firstChild) return null;
  const range = document.createRange();
  range.selectNodeContents(element);
  const firstLine = range.getClientRects()[0];
  if (!firstLine) return null;
  const fontSize = parseFloat(style.fontSize);
  return svgElement('circle', {
    cx: fmt(firstLine.left - figure.pageRect.left - fontSize * 0.7),
    cy: fmt(firstLine.top - figure.pageRect.top + firstLine.height * 0.55),
    r: fmt(fontSize * 0.17),
    style: `fill: ${figure.paintOf(style.color) || 'var(--ink)'}`,
  });
}

// The layout the next render reads back (snapshot.mjs): the element's box, and the author's nudge.
function layoutGroup(element, box) {
  const nudge = element.getAttribute('nudge');
  return openTag('g', {
    'data-id': escapeXml(element.id),
    'data-box': [box.x, box.y, box.w, box.h].map((value) => Math.round(value * 2) / 2).join(','),
    'data-nudge': nudge ? escapeXml(nudge) : null,
  });
}

const isDrawnElement = (node) => node.nodeType === 1 && node.tagName !== 'STYLE' && node.tagName !== 'SCRIPT';

// A child's z-index where the browser honours it (a positioned element, or an item of a flex or
// grid container); 0 otherwise.
function zOf(node, laysOut) {
  if (node.nodeType !== 1) return 0;
  const style = getComputedStyle(node),
    z = parseInt(style.zIndex, 10);
  return (style.position !== 'static' || laysOut) && Number.isFinite(z) ? z : 0;
}

// The order children paint in: page order, except that a negative z-index paints behind its
// siblings and a positive one in front of them, as in a browser.
function paintOrder(parent) {
  const laysOut = /flex|grid/.test(getComputedStyle(parent).display);
  return [...parent.childNodes]
    .map((node, index) => ({ node, index, z: zOf(node, laysOut) }))
    .sort((a, b) => a.z - b.z || a.index - b.index)
    .map((entry) => entry.node);
}

// An element's own drawing: its frame and bullet, what is inside it (clipped when it clips) and
// its outline, in a group with its id when it has one.
function drawElement(figure, element, style, box, parentBox) {
  if (element.id) figure.out.push(layoutGroup(element, box));
  const { frame, ownBox } = drawFrame(figure, element, style, box, parentBox);
  const bullet = bulletOf(figure, element, style);
  if (bullet) figure.out.push(bullet);
  const cut = Boolean(frame.polygon) && holdsContent(element);
  if (cut) openPolygonClip(figure, frame.polygon);
  const clipped = clipsContent(element, style);
  if (clipped) openClip(figure, box, frame.border, frame.cornerRadius);
  for (const child of paintOrder(element)) {
    if (child.nodeType === 3) drawText(figure, child, element);
    else if (isDrawnElement(child)) visit(figure, child, ownBox || parentBox);
  }
  if (clipped) figure.out.push('</g>');
  if (cut) figure.out.push('</g>');
  const outline = outlineOf(figure, style, box, frame.cornerRadius);
  if (outline) figure.out.push(outline);
  if (element.id) figure.out.push('</g>');
}

// An inline SVG stretched over what holds it (position: absolute; inset: 0) is a layer of marks on
// top, as a script draws them on the laid-out page: lines pass under it (page-model.js), and it
// adds nothing to the figure's size (page-size.js).
const isLayer = (element, style) =>
  element.tagName === 'svg' &&
  style.position === 'absolute' &&
  ['top', 'right', 'bottom', 'left'].every((side) => style[side] === '0px');

// A picture (an icon, an image, an inline SVG), in a group with its id when it has one, as any
// element is, so the next render reads its box back too.
function drawPictureElement(figure, element, style, box, parentBox) {
  if (element.id) figure.out.push(layoutGroup(element, box));
  drawPicture(figure, element, style, box);
  if (element.id) figure.out.push('</g>');
  figure.boxes.push({
    element,
    box,
    painted: true,
    parent: parentBox,
    ...(isLayer(element, style) ? { layer: true } : {}),
  });
}

// What the checks need to know of all that was drawn since: it is not seen in the still (drawn
// at no opacity, or hidden until an animation shows it), or an animation moves or fades it.
function markSince(figure, firstBox, firstText, flags) {
  if (!flags.hidden && !flags.moving) return;
  for (const entry of [...figure.boxes.slice(firstBox), ...figure.texts.slice(firstText)]) {
    if (flags.hidden) entry.hidden = true;
    if (flags.moving) entry.moving = true;
  }
}

function visit(figure, element, parentBox) {
  const style = getComputedStyle(element),
    animation = animationOf(figure, element);
  // A hidden element is not drawn, unless an animation shows it; all inside it is then drawn too.
  const hidden = style.visibility === 'hidden',
    shown = hidden && animation && animates(animation, ['visibility']);
  if (style.display === 'none' || (hidden && !shown && !figure.showing)) return;
  const moved = animation?.css && animates(animation, MOVES);
  const turn = moved ? startMotion(figure, element, style, animation.css) : startTurn(figure, element, style);
  const box = figure.boxOf(element);
  if (animation?.css) animation.css.box = box;
  const firstBox = figure.boxes.length,
    firstText = figure.texts.length;
  const closeGroups = openGroups(figure, element, style, turn, animation);
  const draw = isPicture(element) ? drawPictureElement : drawElement;
  if (shown) figure.showing++;
  draw(figure, element, style, box, parentBox);
  if (shown) figure.showing--;
  closeGroups();
  markSince(figure, firstBox, firstText, {
    hidden: hidden || parseFloat(style.opacity) === 0,
    moving: animation && animates(animation, ['opacity', 'visibility', ...MOVES]),
  });
}

export function walkPage(figure) {
  for (const child of paintOrder(figure.root)) {
    if (child.nodeType === 3) drawText(figure, child, figure.root);
    else if (child.nodeType === 1 && child.tagName !== 'STYLE') visit(figure, child, null);
  }
}
