// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// CSS animation written in the diagram's <style>: @keyframes and animation on the page's elements
// and on the marks of an inline SVG. The browser that lays the page out has already worked each
// one out (its keyframes with var() and em resolved, its timing), so the figure takes them from
// it and plays them on what it drew.
//
// The still figure is the page at rest: an animation that ends is shown ended (its last keyframe
// where it fills forwards, the element's own style where it does not), and one that runs for
// ever is shown switched off. So the layout, the checks and a PNG see every element where its own
// CSS puts it; an element that is hidden there (opacity: 0) until its animation shows it stays
// out of the still and out of the checks.
//
// A drawn element is a group of shapes, which can fade, hide, move, turn and grow: opacity,
// visibility, transform, translate, rotate and scale. Other properties (a colour, a width) stay
// as the still has them, and are reported. A mark of an inline SVG is itself in the figure, so
// every property it animates plays.
import { roundTo } from '../svg.js';

export const MOVES = ['transform', 'translate', 'rotate', 'scale'];
const DRAWN = new Set(['opacity', 'visibility', ...MOVES]);
const NOT_A_PROPERTY = new Set(['offset', 'computedOffset', 'easing', 'composite']);
const number = (value) => roundTo(Number(value), 3);

// A computed transform that changes nothing reads as none.
export const plainMove = (value) => (value === 'matrix(1, 0, 0, 1, 0, 0)' ? 'none' : value);

// A property as CSS writes it, from the name a keyframe gives it (strokeDashoffset, cssOffset).
export const cssName = (property) =>
  property === 'cssOffset' || property === 'cssFloat'
    ? property.slice(3).toLowerCase()
    : property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

// The properties an element's animations change, as its keyframes name them.
export const animatedOf = (tracks) => [
  ...new Set(tracks.flatMap((track) => track.keyframes.flatMap(Object.keys)).filter((key) => !NOT_A_PROPERTY.has(key))),
];

// What the element's own CSS gives the properties its animations change, and those a drawn
// element can animate.
function ownStyleOf(element, pseudo, tracks) {
  const style = getComputedStyle(element, pseudo),
    properties = [...new Set([...DRAWN, ...animatedOf(tracks)])];
  return Object.fromEntries(
    properties.map((property) => [property, plainMove(style.getPropertyValue(cssName(property)))]),
  );
}

// The page's animations, by the element each plays on, and the page brought to rest: each
// animation is switched off, the elements' own styles are read (base, what an animation starts
// from), and those that end are then played to their end. One that has ended already (an
// earlier call brought it to rest) is not read again. An animation a layout listener started
// with element.animate() is read as one from the CSS is; its easing is the whole run's. A
// transition under way is no animation of the figure: it is taken to its end.
const isTransition = (animation) => 'transitionProperty' in animation;
export function settleAnimations(root) {
  const all = root.getAnimations({ subtree: true }),
    found = [],
    running = all.filter((each) => !isTransition(each) && each.effect?.target && each.playState !== 'finished');
  for (const transition of all.filter(isTransition)) transition.finish();
  for (const animation of running) {
    const { effect } = animation,
      pseudo = effect.pseudoElement || null,
      name = animation.animationName || animation.id || 'animate';
    let entry = found.find((each) => each.target === effect.target && each.pseudo === pseudo);
    if (!entry) found.push((entry = { target: effect.target, pseudo, tracks: [] }));
    entry.tracks.push({ name, keyframes: effect.getKeyframes(), timing: effect.getTiming() });
    animation.cancel();
  }
  for (const entry of found) entry.base = ownStyleOf(entry.target, entry.pseudo, entry.tracks);
  for (const animation of running.filter((each) => each.effect.getTiming().iterations !== Infinity)) {
    try {
      animation.play();
      animation.finish();
    } catch {
      animation.cancel();
    }
  }
  return found;
}

// A pseudo-element's animation plays on the element that stands in for it (css/pseudo.js).
function standInOf(element, pseudo) {
  const stand = pseudo === '::before' ? element.firstElementChild : element.lastElementChild;
  return stand?.tagName === 'G-PSEUDO' ? stand : null;
}

// Enters the animations in the figure, each under its element, beside those of animate().
export function addCssAnimations(figure, found) {
  for (const { target, pseudo, tracks, base } of found) {
    const element = pseudo ? standInOf(target, pseudo) : target;
    if (!element || figure.animationOf.has(element)) continue;
    const css = { tracks, base, mark: Boolean(element.ownerSVGElement) };
    figure.animationOf.set(element, figure.animations.push({ css }) - 1);
  }
}

// An element's animation, from its CSS or from animate(), or null.
export function animationOf(figure, element) {
  const index = figure.animationOf.get(element);
  return index == null ? null : { index, ...figure.animations[index] };
}

// A colour as the figure writes it: a token where it is one.
export const paintIn = (figure, name, value) =>
  name === 'fill' || name === 'stroke' ? figure.paintOf(value) || 'none' : value;

// Whether an animation changes one of the properties.
export function animates(animation, properties) {
  const frames = animation.css ? animation.css.tracks.flatMap((track) => track.keyframes) : animation.frames;
  return frames.some((frame) => properties.some((property) => property in frame));
}

// A text split where a separator stands outside any brackets.
function splitOutside(text, separator) {
  const parts = [''];
  let depth = 0;
  for (const character of text) {
    if (character === '(') depth++;
    if (character === ')') depth--;
    if (character === separator && depth === 0) parts.push('');
    else parts[parts.length - 1] += character;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

// A length with its percentages as px of the size they are a share of (calc() included).
const inPixels = (length, size) => length.replace(/(-?[\d.]+)%/g, (_, share) => `${number((share * size) / 100)}px`);

// translate: its percentages are shares of the element's own box, which a drawn group has not.
export function translateInPixels(value, box) {
  if (!value.includes('%')) return value;
  return splitOutside(value, ' ')
    .map((part, index) => inPixels(part, index === 0 ? box.w : box.h))
    .join(' ');
}

// The same for the translate functions of a transform.
function transformInPixels(value, box) {
  if (!value.includes('%')) return value;
  return value.replace(/\b(translate(?:X|Y|3d)?)\(((?:[^()]|\([^()]*\))*)\)/g, (_, name, list) => {
    const sizes = name === 'translateY' ? [box.h] : [box.w, box.h];
    const parts = splitOutside(list, ',').map((part, index) => (sizes[index] ? inPixels(part, sizes[index]) : part));
    return `${name}(${parts.join(', ')})`;
  });
}

// The declarations of a keyframe, as the figure can play them.
function declarationsOf(frame, css, { figure, name }) {
  const declarations = [];
  for (const [property, value] of Object.entries(frame)) {
    if (NOT_A_PROPERTY.has(property) || /[<&]/.test(value)) continue;
    if (css.mark) declarations.push(`${cssName(property)}: ${paintIn(figure, cssName(property), value)}`);
    else if (!DRAWN.has(property)) {
      css.left ??= new Set();
      css.left.add(`${name} ${cssName(property)}`);
    } else if (property === 'transform') declarations.push(`transform: ${transformInPixels(value, css.box)}`);
    else if (property === 'translate') declarations.push(`translate: ${translateInPixels(value, css.box)}`);
    else declarations.push(`${property}: ${value}`);
  }
  return declarations;
}

// One @keyframes body. An easing every keyframe shares goes to the animation instead, so
// elements that differ only in it share the keyframes.
function keyframesOf(track, css, context) {
  const easings = new Set(track.keyframes.map((frame) => frame.easing)),
    shared = easings.size === 1 ? track.keyframes[0].easing : null;
  const lines = track.keyframes.map((frame) => {
    const declarations = declarationsOf(frame, css, { ...context, name: track.name });
    if (!shared) declarations.push(`animation-timing-function: ${frame.easing}`);
    return declarations.length ? `  ${number(frame.computedOffset * 100)}% { ${declarations.join('; ')}; }` : null;
  });
  return { body: lines.filter(Boolean).join('\n'), easing: shared || 'linear' };
}

function shorthandOf(name, { duration, delay, iterations, direction, fill }, easing) {
  const count = iterations === Infinity ? 'infinite' : number(iterations);
  return `${name} ${number(duration)}ms ${easing} ${number(delay)}ms ${count} ${direction} ${fill === 'auto' ? 'none' : fill}`;
}

// What stays as the still has it, reported once per animation and property.
function reportLeft(css, problems, reported) {
  for (const left of css.left || []) {
    if (reported.has(left)) continue;
    reported.add(left);
    const [animation, property] = left.split(' ');
    problems.push({
      rule: 'animation-property',
      warn: true,
      animation,
      property,
      hint: 'a drawn element animates opacity, visibility, transform, translate, rotate and scale; this stays as the still has it',
    });
  }
}

// The CSS of one element's animations: what holds always (still: where it rests), and what holds
// where motion is allowed (rule): the styles the animations start from, where those differ from
// where it rests, and the animations. Their @keyframes share a name where their bodies are the
// same. Nothing for an element that was not drawn.
export function cssAnimationOf({ css }, index, context) {
  if (!css.box && !css.mark) return null;
  const { figureId, names, problems, reported } = context,
    played = [];
  for (const track of css.tracks) {
    const { body, easing } = keyframesOf(track, css, context);
    if (!body) continue;
    if (!names.has(body)) names.set(body, `${figureId}-k${names.size}`);
    played.push(shorthandOf(names.get(body), track.timing, easing === 'linear' ? track.timing.easing : easing));
  }
  reportLeft(css, problems, reported);
  if (!played.length) return null;
  const selector = `svg.graphally [data-anim="${index}"]`,
    moving = [...(css.from || []), `animation: ${played.join(', ')}`];
  return {
    still: css.rest ? `${selector} { ${css.rest}; }\n` : '',
    rule: `\n  ${selector} { ${moving.join('; ')}; }`,
  };
}
