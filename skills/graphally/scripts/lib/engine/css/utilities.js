// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Utility classes with Tailwind's names and values: class="flex justify-center gap-6 bg-blue-50"
// instead of a rule in a <style>. The page asks for a class, this file writes its CSS; only
// the classes a diagram uses are written, in Tailwind's order (utility-order.js). An author who
// knows Tailwind writes these from memory: the spacing scale (1 = 4px), the default palette
// (bg-blue-500, text-slate-700/80), borders, rings, shadows, gradients, transforms, arbitrary
// values (w-[130px], grid-cols-[130px_1fr]) and any property ([grid-template-areas:'a_b'], an
// underscore is a space). Three things are graphally's own:
//
// - The theme's tokens are colours too (bg-wash, text-muted, border-woad/30), and follow the
//   dark theme. A palette colour follows it by mirroring its shade (blue-50 is blue-950 there),
//   white and black become the theme's surface and ink; under dark: a colour is as written.
// - Text sizes follow the diagram's scale (text-base is 13px, the size of a label), not a web
//   page's, and font-sans is the theme's family.
// - A figure is a picture of a fixed width: first:, last:, odd:, even: and dark: work, a
//   breakpoint (md:) is settled against the diagram's width, a state (hover:, focus:) and what
//   only answers a pointer (transition, cursor-pointer) are taken and do nothing. Tailwind's
//   animations (animate-spin, -ping, -pulse, -bounce) play, as CSS animations do.
//
// A class that starts like a utility but means nothing is reported, so a typo does not pass in
// silence.
import { STATIC, lookup } from './utility-tables.js';
import { arbitrary, themed, lightOnly, hasThemes } from './utility-values.js';
import { SIGNED, UNSIGNED, UTILITY_NAMES } from './utility-handlers.js';
import { splitVariants, readVariants } from './utility-variants.js';
import { rankOf } from './utility-order.js';

const ARBITRARY_PROPERTY = '^\\[[\\w-]+:'; // [grid-area:a]
const VARIANT = '^[a-z0-9*-]+:!?-?[a-z\\[]'; // hover:bg-wash, md:flex
const PREFIX = new RegExp(`^!?-?(${UTILITY_NAMES.join('|')})-|${ARBITRARY_PROPERTY}|${VARIANT}`);

// Classes that mean nothing in a still picture of a fixed size: what moves, what answers a
// pointer, how a screen smooths its type, a size taken from the window. Taken, and no CSS.
const STILL =
  /^(pointer-events-(none|auto)|select-(none|text|all|auto)|cursor-[a-z-]+|transition(-[a-z]+)?|(duration|delay)-(\d+|\[.+\])|ease-[a-z-]+|will-change-[a-z-]+|(subpixel-)?antialiased|transform(-gpu|-cpu)?|scroll-(smooth|auto)|appearance-none|(w|h|min-w|min-h|max-w|max-h|size)-(screen|[sdl]v[wh]))$/;
// What the figure cannot draw: a blur, a blend, a filter. Reported, so it is not missed.
const UNDRAWN =
  /^(blur(-(none|xs|sm|md|lg|\dxl|\[.+\]))?|backdrop-[a-z]+(-.+)?|drop-shadow(-.+)?|mix-blend-.+|bg-blend-.+|bg-clip-text)$/;

// The meaning of the first pattern a name matches; undefined when it matches none.
function firstMeaning(handlers, name, negative) {
  const entry = handlers.find(([pattern]) => pattern.test(name));
  return entry ? entry[1](entry[0].exec(name), negative) : undefined;
}

// What a class without variants means: declarations, { nested, css } for a rule on the
// element's children, '' for a class that does nothing in a picture, null for no utility.
function meaningOf(name) {
  const fixed = lookup(STATIC, name);
  if (fixed) return fixed;
  if (STILL.test(name)) return '';
  // [property:value]: any CSS property.
  const property = /^\[([a-z-]+):(.+)\]$/.exec(name);
  if (property) return `${property[1]}:${arbitrary(property[2])}`;
  const negative = name.startsWith('-'),
    positive = negative ? name.slice(1) : name;
  const signed = firstMeaning(SIGNED, positive, negative);
  if (signed !== undefined) return signed;
  return negative ? null : (firstMeaning(UNSIGNED, positive, false) ?? null);
}

// The declarations for one class without variants, in both themes, or null when it is not a
// utility.
export function utility(cls) {
  const meaning = meaningOf(cls);
  return typeof meaning === 'string' ? themed(meaning) : meaning && { ...meaning, css: themed(meaning.css) };
}

const important = (css) =>
  css
    .split(';')
    .map((declaration) => `${declaration} !important`)
    .join(';');

// The rules a class stands for at the diagram's width: none for one that never applies (hover:,
// a breakpoint the diagram is narrower than), undefined for a class that is no utility.
function rulesOf(cls, width) {
  const { variants, name } = splitVariants(cls),
    read = readVariants(variants, width),
    forced = /^!|!$/.test(name),
    meaning = read && meaningOf(name.replace(/^!|!$/g, ''));
  if (meaning == null) return undefined;
  const declarations = typeof meaning === 'string' ? meaning : meaning.css;
  if (!read.applies || !declarations) return [];
  const own = read.selectorOf(`.graphally-page .${CSS.escape(cls)}`),
    // A before: or after: element exists once it has content, as in Tailwind.
    pseudo = /::(before|after)$/.test(own) ? `content:var(--tw-content, '');` : '',
    // Under dark: a colour is the one written; elsewhere it has a value for each theme.
    colored = read.dark ? lightOnly(declarations) : themed(declarations),
    css = forced ? important(pseudo + colored) : pseudo + colored,
    // A rule between children has no specificity, so a child's own class wins, as in Tailwind.
    selector = meaning.nested ? `:where(${own} ${meaning.nested})` : own;
  return [
    {
      selector: read.dark ? `:host([data-theme="dark"]) ${selector}` : selector,
      css,
      keyframes: meaning.keyframes,
      rank: rankOf(declarations),
      size: declarations.split(';').length,
      tier: read.dark ? 2 : variants.length ? 1 : 0,
    },
  ];
}

// Tailwind's order: plain classes, then those under a variant, then dark:; within each, by
// property, the rule with more declarations first (size-4 before h-8), then as first written.
const inOrder = (rules) =>
  rules
    .map((rule, index) => ({ ...rule, index }))
    .sort((a, b) => a.tier - b.tier || a.rank - b.rank || b.size - a.size || a.index - b.index);

// What the rules lean on. The properties classes share on one element (--tw-ring-shadow,
// --tw-border-style) must not reach the element's children, and a border's style alone draws
// no border (CSS would give it the medium width): both are reset in a layer, which any rule
// outside it overrides, a building block's included. --tw-light and --tw-dark switch a colour
// that has a value for each theme: the one for the page's theme is invalid, so its fallback is
// taken, and the other is empty.
function baseCss(rules) {
  const css = rules.map((rule) => rule.css).join(';'),
    shared = [...new Set(css.match(/--tw-[a-z-]+(?=:)/g) || [])],
    styled = rules.filter((rule) => /--tw-border-style:/.test(rule.css)).map((rule) => rule.selector),
    resets = [
      shared.length ? `.graphally-page * { ${shared.map((name) => `${name}:initial`).join(';')} }` : '',
      styled.length ? `${styled.join(', ')} { border-width:0 }` : '',
    ].filter(Boolean);
  return [
    resets.length ? `@layer tw-base { ${resets.join(' ')} }` : '',
    hasThemes(css) || /--tw-(light|dark)/.test(css)
      ? '.graphally-page { --tw-light:initial; --tw-dark: ; } ' +
        ':host([data-theme="dark"]) .graphally-page { --tw-light: ; --tw-dark:initial; }'
      : '',
  ].filter(Boolean);
}

// Every class the page uses, each once, in the order it first appears.
const classesOf = (root) => {
  const elements = [root, ...root.querySelectorAll('[class]')];
  return [...new Set(elements.flatMap((element) => [...element.classList]))];
};

const COLOR_NAMES =
  'bg|text|border(-[xytrblse])?|ring(-offset)?|outline|divide|decoration|fill|stroke|shadow|from|via|to';
const COLOR_CLASS = new RegExp(`^(${COLOR_NAMES})-[a-z]+(-[a-z0-9]+)*(/.+)?$`);

function hintFor(cls) {
  const { variants, name } = splitVariants(cls);
  if (variants.length && !readVariants(variants, 0)) {
    return (
      'variants: first: last: odd: even: dark:, and a breakpoint (md:) by the width of the diagram; ' +
      'hover: and other states are taken and never apply'
    );
  }
  if (UNDRAWN.test(name)) return 'a figure has no blur, blend or filter: use shadow-*, opacity-* or a colour';
  if (/^animate-/.test(name)) {
    return (
      "Tailwind's animate-spin, animate-ping, animate-pulse, animate-bounce or animate-none; for keyframes of " +
      'your own, @keyframes in the <style> and animate-[name_1s_ease-in-out_infinite]'
    );
  }
  if (COLOR_CLASS.test(name.replace(/^[!-]+/, ''))) {
    return (
      "colours: Tailwind's palette (bg-blue-500, text-slate-700/80), white, black, transparent, current, " +
      "the theme's tokens (bg-wash, text-muted, border-woad/30) or a value in brackets: bg-[#eef]"
    );
  }
  return "Tailwind's names and values, a spacing step of 4px (gap-6 is 24px); any value in brackets: w-[130px]";
}

// A class that starts like a utility but is none.
const unknownUtility = (cls) => ({ rule: 'unknown-utility', class: cls, hint: hintFor(cls) });
const looksLikeUtility = (cls) => PREFIX.test(cls) || UNDRAWN.test(cls);

// A plain word the author's own <style> has a rule for (.ring, .table, .shadow) is their class.
const isOwnWord = (own, cls) => /^[a-z]+$/.test(cls) && new RegExp(`\\.${cls}(?![\\w-])`).test(own);

// CSS for every utility class in root. A utility beats a building block (.node, .group, which
// have no specificity) and an author's single-class rule, as the class on the element is the
// more specific wish. A class the author styles in a <style> of their own is theirs: a plain
// word is left to them, and no class of theirs is reported, whatever it looks like.
export function utilitiesFor(root, problems) {
  const own = [...root.querySelectorAll('style')].map((style) => style.textContent).join('\n'),
    width = parseFloat(root.style.width) || 1200,
    rules = [];
  for (const cls of classesOf(root)) {
    const found = isOwnWord(own, cls) ? [] : rulesOf(cls, width);
    if (found) rules.push(...found);
    else if (looksLikeUtility(cls) && !own.includes(`.${cls}`)) problems.push(unknownUtility(cls));
  }
  const written = inOrder(rules).map((rule) => `${rule.selector} { ${rule.css} }`),
    keyframes = [...new Set(rules.map((rule) => rule.keyframes).filter(Boolean))];
  return [...baseCss(rules), ...written, ...keyframes].join('\n');
}
