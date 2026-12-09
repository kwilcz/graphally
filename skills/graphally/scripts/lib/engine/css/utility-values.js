// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The values a utility class names: lengths on the spacing scale, arbitrary values, colours.
import { TOKENS } from '../shared/tokens.js';
import { paletteColor } from './palette.js';

// calc(100%-2rem): the spaces a calc() needs around its operators, as Tailwind adds them. What
// is inside a var() is a name and stays as written.
const MATH = /var\([^()]*\)|([\d%)a-z])([+\-*/])(?=[\d.(]|var\()/g;
const spacedMath = (text) =>
  /\b(calc|min|max|clamp)\(/.test(text)
    ? text.replace(MATH, (match, before, operator) => (before ? `${before} ${operator} ` : match))
    : text;

// An arbitrary value: [130px], with an underscore for a space, as in Tailwind.
export const isArbitrary = (value) => /^\[.+\]$/.test(value);
export const arbitrary = (text) =>
  spacedMath(
    text
      .replace(/\\_/g, '\u0000')
      .replace(/_/g, ' ')
      .replace(/\u0000/g, '_'),
  );
// [length:var(--w)], [color:var(--brand)]: the hint that says what a value is, taken off.
const HINT = /^(color|length|number|percentage|size|position|image|url|angle|family-name):/;
export const unbracket = (value) => arbitrary(value.slice(1, -1)).replace(HINT, '');
// An arbitrary value that reads as a length or a number: [3px], [.5em], [calc(…)], [length:…].
export const isMeasure = (value) => /^\[(-?\.?\d|calc\(|clamp\(|min\(|max\(|length:|number:|percentage:)/.test(value);

// "6" is 24px, "1.5" 6px, "px" 1px, "1/2" 50% (where fractions are allowed), "[130px]" 130px.
export function lengthOf(value, { fraction = true } = {}) {
  if (value === undefined) return null;
  if (isArbitrary(value)) return unbracket(value);
  if (value === 'px') return '1px';
  if (/^\d+(\.(25|5|75))?$/.test(value)) return value === '0' ? '0' : `${Number(value) * 4}px`;
  if (!fraction || !/^\d+\/\d+$/.test(value)) return null;
  const [numerator, denominator] = value.split('/').map(Number);
  return denominator ? `${+((numerator / denominator) * 100).toFixed(4)}%` : null;
}

// A number as written (stroke-2, opacity-50), or the arbitrary value: [1.5].
export const numberOf = (value) =>
  /^\d+(\.\d+)?$/.test(value ?? '') ? value : isArbitrary(value ?? '') ? unbracket(value) : null;

// "blue-500/20" is a value and its modifier; a slash inside brackets belongs to the value.
export function splitModifier(value) {
  const at = value.startsWith('[') ? value.indexOf(']/') + 1 : value.indexOf('/');
  return at > 0 ? [value.slice(0, at), value.slice(at + 1)] : [value, undefined];
}

// The opacity a modifier gives: /20 is 0.2, /[0.35] and /[35%] are 0.35; none is null, and
// false is a modifier that is no opacity.
function alphaOf(modifier) {
  if (modifier === undefined) return null;
  const text = isArbitrary(modifier) ? modifier.slice(1, -1) : modifier;
  if (!/^\d*\.?\d+%?$/.test(text)) return false;
  const number = parseFloat(text),
    share = isArbitrary(modifier) && !text.endsWith('%') ? number : number / 100;
  return share <= 1 ? share : false;
}

// A colour at an opacity: a hex colour as rgb() with an alpha, any other (a token's variable,
// currentColor) mixed with transparent.
function faded(color, alpha) {
  if (alpha == null || color === 'transparent' || color === 'inherit') return color;
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color);
  if (hex)
    return `rgb(${hex
      .slice(1)
      .map((pair) => parseInt(pair, 16))
      .join(' ')} / ${alpha})`;
  return `color-mix(in srgb, ${color} ${+(alpha * 100).toFixed(2)}%, transparent)`;
}

// A colour with a value for each theme is written between marks, and the rule's writer turns
// the marks into what its theme needs (themed, lightOnly): the class does not know which
// variant it stands under.
const MARKED = /\u0001([^\u0002]*)\u0002([^\u0003]*)\u0003/g;
const perTheme = (light, dark) => (light === dark ? light : `\u0001${light}\u0002${dark}\u0003`);
// Both values, switched by the page's theme: one of --tw-light and --tw-dark is empty and the
// other invalid, so exactly one fallback is taken (utilities.js sets them).
export const themed = (css) => css.replace(MARKED, 'var(--tw-light, $1) var(--tw-dark, $2)');
// The light value alone: under dark:, the author has chosen the dark colour.
export const lightOnly = (css) => css.replace(MARKED, '$1');
export const hasThemes = (css) => css.includes('\u0001');

const THEME_COLORS = new Set(TOKENS);
const KEYWORDS = { transparent: 'transparent', current: 'currentColor', inherit: 'inherit' };

// A colour name as its light value and, where the dark theme has another, its dark one: a
// theme token is its variable, which the theme switches; a palette colour mirrors its shade;
// white and black are the theme's surface and ink.
function namedColor(name) {
  if (THEME_COLORS.has(name)) return [`var(--${name})`];
  if (name === 'white') return ['#ffffff', 'var(--card)'];
  if (name === 'black') return ['#000000', 'var(--ink)'];
  const shade = paletteColor(name);
  if (shade) return [shade, paletteColor(name, true)];
  if (isArbitrary(name)) return [unbracket(name)];
  return Object.hasOwn(KEYWORDS, name) ? [KEYWORDS[name]] : null;
}

// A colour class's value: a theme token (wash), a palette colour (blue-500), white, black,
// transparent, current, inherit or an arbitrary colour ([#eef]), each with an opacity if it
// has one (blue-500/20, woad/10). Null for anything else.
export function colorOf(value) {
  const [name, modifier] = splitModifier(value ?? ''),
    alpha = alphaOf(modifier),
    colors = namedColor(name);
  if (!colors || alpha === false) return null;
  const [light, dark = light] = colors.map((color) => faded(color, alpha));
  return perTheme(light, dark);
}

// A negative value: -4px, or calc(-1 * …) for a calc() or a variable; 0 and auto stay as they are.
export function negated(value) {
  if (!value || value === '0' || value === 'auto') return value;
  return /^calc|^var/.test(value) ? `calc(-1 * ${value})` : `-${value}`;
}
