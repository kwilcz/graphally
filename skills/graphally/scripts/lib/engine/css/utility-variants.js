// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Variants: what stands before a utility's name and says when it applies (first:mt-0,
// dark:bg-slate-800, md:grid-cols-3). A figure is a still picture of a fixed width, so a
// variant either selects among elements, names the dark theme, or is settled as the figure is
// compiled: a breakpoint against the diagram's width, a state (hover:, focus:) as never.
import { arbitrary } from './utility-values.js';
import { lookup } from './utility-tables.js';

// The variants that select: each is what it adds to the class's selector.
const SELECTS = {
  first: ':first-child',
  last: ':last-child',
  only: ':only-child',
  odd: ':nth-child(odd)',
  even: ':nth-child(even)',
  'first-of-type': ':first-of-type',
  'last-of-type': ':last-of-type',
  empty: ':empty',
  'not-first': ':not(:first-child)',
  'not-last': ':not(:last-child)',
  before: '::before',
  after: '::after',
  '*': ' > *',
};
// Tailwind's breakpoints, in pixels of the diagram's width.
const SCREENS = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };
// What a still picture is never in: a pointer over it, a focus, a form's state, a printer.
const NEVER =
  /^(hover|focus|focus-within|focus-visible|active|visited|target|disabled|enabled|checked|indeterminate|required|invalid|valid|placeholder-shown|placeholder|read-only|open|selection|file|backdrop|print|motion-safe|motion-reduce|(group|peer)-.+)$/;

// "dark:first:bg-wash" as its variants and the utility's name. A colon in brackets belongs to a
// value: [grid-area:a] has no variant.
export function splitVariants(cls) {
  const parts = [];
  let depth = 0,
    current = '';
  for (const character of cls) {
    depth += character === '[' ? 1 : character === ']' ? -1 : 0;
    if (character === ':' && depth === 0) {
      parts.push(current);
      current = '';
    } else current += character;
  }
  return { variants: parts, name: current };
}

// Whether a breakpoint holds at the diagram's width: md and min-[900px] from that width up,
// max-md and max-[900px] below it. Undefined for a variant that is no breakpoint.
function holdsAt(variant, width) {
  const [, bound, screen, own] = /^(?:(min|max)-)?(?:([a-z0-9]+)|\[(\d+(?:\.\d+)?)px\])$/.exec(variant) || [];
  const at = own ? Number(own) : lookup(SCREENS, screen ?? '');
  if (at == null || (own && !bound)) return undefined;
  return bound === 'max' ? width < at : width >= at;
}

// What a class's variants make of it at the diagram's width: whether it applies at all, whether
// in the dark theme only, and its selector, given the class's own. Null for a variant that is
// not known.
export function readVariants(variants, width) {
  const read = { applies: true, dark: false, selectorOf: (selector) => selector };
  for (const variant of variants) {
    const inner = read.selectorOf,
      holds = holdsAt(variant, width);
    if (variant === 'dark') read.dark = true;
    else if (lookup(SELECTS, variant)) read.selectorOf = (selector) => `${inner(selector)}${SELECTS[variant]}`;
    else if (holds !== undefined) read.applies &&= holds;
    else if (NEVER.test(variant)) read.applies = false;
    else if (/^\[.*&.*\]$/.test(variant)) {
      read.selectorOf = (selector) => arbitrary(variant.slice(1, -1)).replace(/&/g, inner(selector));
    } else return null;
  }
  return read;
}
