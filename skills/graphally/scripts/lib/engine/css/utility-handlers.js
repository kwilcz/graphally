// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What each utility class means: a pattern for its name and the handler that writes its CSS.
// A handler returns declarations, { nested, css } for a rule on the element's children
// (space-x-4, divide-y), or null when the value means nothing.
//
// Classes that work together on one element do so through custom properties, as in Tailwind:
// a ring and a shadow share box-shadow (--tw-ring-shadow, --tw-shadow), a border's style
// reaches every side's width (--tw-border-style), a gradient's stops reach its direction.
// utilities.js keeps these from being inherited.
import {
  ALIGN,
  SELF,
  PLACE_CONTENT,
  TEXT,
  WEIGHT,
  FAMILY,
  LEADING,
  TRACKING,
  RADIUS,
  CORNERS,
  BORDER_SIDE,
  SIZE,
  WIDTH,
  BOX,
  SPACE,
  SHADOW,
  DIRECTION,
  ORIGIN,
  AUTO_TRACK,
  lookup,
} from './utility-tables.js';
import {
  isArbitrary,
  isMeasure,
  arbitrary,
  unbracket,
  lengthOf,
  numberOf,
  splitModifier,
  colorOf,
  negated,
} from './utility-values.js';
import { textSize } from '../style.js';

const OFFSET = /^(top|right|bottom|left|start|end|inset)/;
const LINE_STYLE = 'solid|dashed|dotted|double|none|hidden';
// The children a rule between them applies to: all but the last.
const BETWEEN = '>:not(:last-child)';

// Spacing: p-4, mx-auto, gap-x-2, -mt-2, top-1/2. Only margins and offsets may be negative,
// be auto or take a fraction; an offset may be full.
function spacing([, name, value], negative) {
  const placed = name[0] === 'm' || OFFSET.test(name);
  if (negative && !placed) return null;
  const keyword = placed && value === 'auto' ? 'auto' : OFFSET.test(name) && value === 'full' ? '100%' : null;
  const length = keyword ?? lengthOf(value, { fraction: OFFSET.test(name) });
  if (length == null) return null;
  return SPACE[name].map((property) => `${property}:${negative ? negated(length) : length}`).join(';');
}

// space-x-4: a margin after each child but the last; -space-x-2 lets them overlap.
function spaceBetween([, axis, value], negative) {
  const length = lengthOf(value, { fraction: false }),
    side = axis === 'x' ? 'right' : 'bottom';
  return length == null ? null : { nested: BETWEEN, css: `margin-${side}:${negative ? negated(length) : length}` };
}

// w-40, h-full, max-w-md, size-6, basis-1/2. The named widths (xs … 7xl) are for widths.
function boxSize([, name, value]) {
  const named = value === 'none' && !name.startsWith('max') ? undefined : lookup(SIZE, value);
  const length = named ?? (/w$|basis/.test(name) ? lookup(WIDTH, value) : null) ?? lengthOf(value);
  if (length == null) return null;
  return name === 'size' ? `width:${length};height:${length}` : `${BOX[name]}:${length}`;
}

// flex-2, grow-2, shrink-[3], flex-[1_1_200px].
function flexShare([, name, value]) {
  const share = numberOf(value);
  return share == null ? null : `${name === 'flex' ? 'flex' : `flex-${name}`}:${share}`;
}

function justify([, rest]) {
  if (lookup(ALIGN, rest)) return `justify-content:${ALIGN[rest]}`;
  const [, which, value] = /^(items|self)-(.+)$/.exec(rest) || [];
  return which && lookup(SELF, value) ? `justify-${which}:${SELF[value]}` : null;
}

// align-items and align-self take the ALIGN values but those that distribute space.
const alignsItem = (value) => lookup(ALIGN, value) && !/between|around|evenly|normal/.test(value);
const alignItems = ([, value]) => (alignsItem(value) ? `align-items:${ALIGN[value]}` : null);
const alignSelf = ([, value]) =>
  value === 'auto' ? 'align-self:auto' : alignsItem(value) ? `align-self:${ALIGN[value]}` : null;
const alignContent = ([, value]) => (lookup(ALIGN, value) ? `align-content:${ALIGN[value]}` : null);

function place([, which, value]) {
  const placed = which === 'content' ? lookup(PLACE_CONTENT, value) : lookup(SELF, value);
  return placed ? `place-${which}:${placed}` : null;
}

// grid-cols-3, grid-rows-none, grid-cols-[130px_1fr].
function gridTemplate([, axis, value]) {
  const property = `grid-template-${axis === 'cols' ? 'columns' : 'rows'}`;
  if (/^\d+$/.test(value)) return `${property}:repeat(${value}, minmax(0, 1fr))`;
  if (value === 'none') return `${property}:none`;
  return isArbitrary(value) ? `${property}:${unbracket(value)}` : null;
}

// col-span-2, row-start-1, col-end-[3].
function gridLine([, axis, kind, value]) {
  const property = `grid-${axis === 'col' ? 'column' : 'row'}`;
  const line = isArbitrary(value) ? unbracket(value) : /^-?\d+$/.test(value) || value === 'auto' ? value : null;
  if (line == null) return null;
  return kind === 'span' ? `${property}:span ${line} / span ${line}` : `${property}-${kind}:${line}`;
}

const gridPlacement = ([, axis, value]) => `grid-${axis === 'col' ? 'column' : 'row'}:${arbitrary(value)}`;

// auto-cols-fr, auto-rows-min, auto-rows-[60px].
function autoTrack([, axis, value]) {
  const track = lookup(AUTO_TRACK, value) ?? (isArbitrary(value) ? unbracket(value) : null);
  return track ? `grid-auto-${axis === 'cols' ? 'columns' : 'rows'}:${track}` : null;
}

function orderOrZ([, name, value], negative) {
  const number = value.replace(/^\[|\]$/g, '');
  return `${name === 'z' ? 'z-index' : 'order'}:${negative ? negated(number) : number}`;
}

// opacity-50, opacity-[0.35].
function opacity([, value]) {
  if (isArbitrary(value)) return `opacity:${unbracket(value)}`;
  return /^\d+(\.\d+)?$/.test(value) && Number(value) <= 100 ? `opacity:${Number(value) / 100}` : null;
}

// aspect-[4/3], and aspect-4/3 as Tailwind 4 writes it.
const aspect = ([, value]) =>
  isArbitrary(value) ? `aspect-ratio:${unbracket(value)}` : /^\d+\/\d+$/.test(value) ? `aspect-ratio:${value}` : null;

// animate-spin, -ping, -pulse and -bounce as in Tailwind 3.4, each with its keyframes (which a
// rule of the author's own of the same name replaces, as in Tailwind); animate-none; and
// animate-[wiggle_1s_ease-in-out_infinite] for keyframes of the author's own.
const ANIMATIONS = {
  spin: ['spin 1s linear infinite', '@keyframes spin { to { transform: rotate(360deg) } }'],
  ping: [
    'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite',
    '@keyframes ping { 75%, 100% { transform: scale(2); opacity: 0 } }',
  ],
  pulse: ['pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite', '@keyframes pulse { 50% { opacity: .5 } }'],
  bounce: [
    'bounce 1s infinite',
    '@keyframes bounce { 0%, 100% { transform: translateY(-25%); animation-timing-function: cubic-bezier(0.8, 0, 1, 1) } ' +
      '50% { transform: none; animation-timing-function: cubic-bezier(0, 0, 0.2, 1) } }',
  ],
};
function animate([, value]) {
  if (value === 'none') return 'animation:none';
  if (isArbitrary(value)) return `animation:${unbracket(value)}`;
  const known = lookup(ANIMATIONS, value);
  return known ? { css: `animation:${known[0]}`, keyframes: known[1] } : null;
}

// A line height: a name (tight), a step of the spacing scale (6 is 24px) or an arbitrary value.
const lineHeightOf = (value) => lookup(LEADING, value) ?? lengthOf(value, { fraction: false });

// A size of the text scale in px, scaled by --text-size as the theme's own text is.
const scaled = (value) => (/^[\d.]+px$/.test(value) ? textSize(parseFloat(value)) : value);

// text-lg (a size and its line height), text-sm/6 (with a line height of its own), text-[15px],
// text-muted and text-slate-700/80 (a colour). The named sizes follow --text-size.
function text([, value]) {
  const [name, modifier] = splitModifier(value),
    size = lookup(TEXT, name),
    leading = modifier === undefined ? size && scaled(size[1]) : lineHeightOf(modifier);
  if (size && leading) return `font-size:${scaled(size[0])};line-height:${leading}`;
  if (isMeasure(value)) return `font-size:${unbracket(value)}`;
  const color = colorOf(value);
  return color ? `color:${color}` : null;
}

// font-semibold, font-[650], font-mono, font-[Georgia].
function font([, value]) {
  if (lookup(WEIGHT, value)) return `font-weight:${WEIGHT[value]}`;
  if (lookup(FAMILY, value)) return `font-family:${FAMILY[value]}`;
  if (!isArbitrary(value)) return null;
  return /^\[\d+\]$/.test(value) ? `font-weight:${unbracket(value)}` : `font-family:${unbracket(value)}`;
}

const leading = ([, value]) => {
  const height = lineHeightOf(value);
  return height ? `line-height:${height}` : null;
};
const tracking = ([, value]) => {
  const spacing = lookup(TRACKING, value) ?? (isArbitrary(value) ? unbracket(value) : null);
  return spacing ? `letter-spacing:${spacing}` : null;
};

// rounded, rounded-lg, rounded-t-xl, rounded-[10px].
function rounded([, corner, size]) {
  const radius = lookup(RADIUS, size ?? '') ?? (size && isArbitrary(size) ? unbracket(size) : null);
  if (radius == null) return null;
  const corners = lookup(CORNERS, corner);
  return corners ? corners.map((each) => `border-${each}-radius:${radius}`).join(';') : `border-radius:${radius}`;
}

// A width as a number of pixels (2) or an arbitrary length ([1.5px]); 1px for a bare class.
const strokeOf = (value) =>
  value === undefined ? '1px' : /^\d+(\.\d+)?$/.test(value) ? `${value}px` : isMeasure(value) ? unbracket(value) : null;

// border, border-2, border-t-[3px] (a width, solid unless border-dashed says otherwise);
// border-woad, border-slate-200, border-t-blue-500/50 (a colour).
function border([, sideKey, value]) {
  const side = lookup(BORDER_SIDE, sideKey),
    prefix = side ? `border-${side}` : 'border',
    width = strokeOf(value);
  if (width) return `${prefix}-width:${width};${prefix}-style:var(--tw-border-style, solid)`;
  const color = colorOf(value);
  return color ? `${prefix}-color:${color}` : null;
}

// border-dashed: the style of the element's borders, of whichever class their width comes.
const borderStyle = ([, style]) => `--tw-border-style:${style};border-style:${style}`;

// divide-y, divide-x-2: a line between the children; divide-dashed and divide-slate-200 style it.
function divide([, value]) {
  const [, axis, size] = /^([xy])(?:-(.+))?$/.exec(value) || [],
    side = axis === 'x' ? 'right' : 'bottom',
    width = axis && strokeOf(size);
  if (width)
    return { nested: BETWEEN, css: `border-${side}-width:${width};border-${side}-style:var(--tw-border-style, solid)` };
  if (new RegExp(`^(${LINE_STYLE})$`).test(value)) return { nested: BETWEEN, css: borderStyle([, value]) };
  const color = colorOf(value);
  return color ? { nested: BETWEEN, css: `border-color:${color}` } : null;
}

// A ring and a shadow are both box-shadows: each class sets its part, and all write the list.
const BOX_SHADOW =
  'box-shadow:var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow, 0 0 #0000)';

// ring-2, ring-inset, ring-blue-500/30, ring-offset-2, ring-offset-white. A bare ring is 1px, in
// the text's colour; the room ring-offset leaves is white unless ring-offset-* names a colour.
function ring([, value]) {
  if (value === 'inset') return '--tw-ring-inset:inset';
  const [, offset] = /^offset-(.+)$/.exec(value ?? '') || [];
  if (offset !== undefined) {
    const width = strokeOf(offset);
    if (!width) return colorOf(offset) ? `--tw-ring-offset-color:${colorOf(offset)}` : null;
    const fill = `var(--tw-ring-offset-color, ${colorOf('white')})`;
    return `--tw-ring-offset-width:${width};--tw-ring-offset-shadow:var(--tw-ring-inset,) 0 0 0 ${width} ${fill}`;
  }
  const width = strokeOf(value);
  if (!width) return colorOf(value) ? `--tw-ring-color:${colorOf(value)}` : null;
  const reach = `calc(${width} + var(--tw-ring-offset-width, 0px))`;
  return `--tw-ring-shadow:var(--tw-ring-inset,) 0 0 0 ${reach} var(--tw-ring-color, currentColor);${BOX_SHADOW}`;
}

// shadow, shadow-lg, shadow-none, shadow-[0_1px_2px_#0002], shadow-blue-500/50 (the colour).
function shadow([, value]) {
  if (value === 'none') return `--tw-shadow:0 0 #0000;${BOX_SHADOW}`;
  const layers = lookup(SHADOW, value ?? 'sm');
  if (layers) {
    const list = layers.map(([shape, alpha]) => `${shape} var(--tw-shadow-color, rgb(0 0 0 / ${alpha}))`);
    return `--tw-shadow:${list.join(', ')};${BOX_SHADOW}`;
  }
  if (isArbitrary(value) && /\d(px|rem|em)?[_ ]/.test(value)) return `--tw-shadow:${unbracket(value)};${BOX_SHADOW}`;
  return colorOf(value) ? `--tw-shadow-color:${colorOf(value)}` : null;
}

// outline, outline-2, outline-dashed, outline-none, outline-offset-2, outline-blue-500. A colour
// alone draws the outline too, 1px wide.
function outline([, value], negative) {
  const style = 'outline-style:var(--tw-outline-style, solid)';
  const [, offset] = /^offset-(.+)$/.exec(value ?? '') || [];
  if (offset !== undefined) {
    const width = strokeOf(offset);
    return width ? `outline-offset:${negative ? negated(width) : width}` : null;
  }
  if (negative) return null;
  if (new RegExp(`^(${LINE_STYLE})$`).test(value)) {
    const line = value === 'hidden' ? 'none' : value;
    return `--tw-outline-style:${line};outline-style:${line}`;
  }
  const width = strokeOf(value);
  if (width) return `--tw-outline-width:${width};${style};outline-width:${width}`;
  const color = colorOf(value);
  return color ? `outline-color:${color};${style};outline-width:var(--tw-outline-width, 1px)` : null;
}

// decoration-2, decoration-wavy, decoration-blue-500; underline-offset-4.
function decoration([, value]) {
  if (/^(solid|double|dotted|dashed|wavy)$/.test(value)) return `text-decoration-style:${value}`;
  if (/^(auto|from-font)$/.test(value)) return `text-decoration-thickness:${value}`;
  const width = strokeOf(value);
  if (width) return `text-decoration-thickness:${width}`;
  const color = colorOf(value);
  return color ? `text-decoration-color:${color}` : null;
}
const underlineOffset = ([, value], negative) => {
  const offset = value === 'auto' ? 'auto' : strokeOf(value);
  return offset ? `text-underline-offset:${negative ? negated(offset) : offset}` : null;
};

// A gradient: bg-gradient-to-r (Tailwind 4: bg-linear-to-r, bg-linear-45) runs through the
// stops that from-, via- and to- set, each a colour (from-blue-500) or a place (from-10%). Each
// colour class writes the whole list of stops, the same list, so any of them makes the gradient
// and none depends on the others' order; a direction with no stop draws nothing.
const STOPS =
  '--tw-gradient-stops:var(--tw-gradient-from, transparent) var(--tw-gradient-from-position,), ' +
  'var(--tw-gradient-via-stop,) var(--tw-gradient-to, transparent) var(--tw-gradient-to-position,)';
function gradient([, value]) {
  const [, corner] = /^to-(.+)$/.exec(value) || [];
  const along = corner
    ? lookup(DIRECTION, corner) && `to ${DIRECTION[corner]}`
    : /^\d+$/.test(value)
      ? `${value}deg`
      : isArbitrary(value)
        ? unbracket(value)
        : null;
  return along ? `background-image:linear-gradient(${along}, var(--tw-gradient-stops))` : null;
}
function gradientStop([, stop, value]) {
  const place = /^\d+(\.\d+)?%$/.test(value) ? value : isMeasure(value) ? unbracket(value) : null;
  if (place) return `--tw-gradient-${stop}-position:${place}`;
  const color = colorOf(value);
  if (!color) return null;
  const own =
    stop === 'via'
      ? `--tw-gradient-via-stop:${color} var(--tw-gradient-via-position,),`
      : `--tw-gradient-${stop}:${color}`;
  return `${own};${STOPS}`;
}

// bg-wash, bg-blue-500/20, bg-[#eef] (a colour); bg-[url(…)] and bg-[linear-gradient(…)] (an image).
function background([, value]) {
  if (/^\[(url\(|image:|[a-z-]*gradient\()/.test(value)) return `background-image:${unbracket(value)}`;
  const color = colorOf(value);
  return color ? `background-color:${color}` : null;
}

// fill-blue-500, stroke-current (a colour); stroke-2 (a width).
function fillOrStroke([, property, value]) {
  const width = property === 'stroke' && numberOf(value);
  if (width) return `stroke-width:${width}`;
  const color = colorOf(value);
  return color ? `${property}:${color}` : null;
}

// rotate-45, -rotate-3, rotate-[30deg].
function rotate([, value], negative) {
  const angle = /^\d+(\.\d+)?$/.test(value) ? `${value}deg` : isArbitrary(value) ? unbracket(value) : null;
  return angle ? `rotate:${negative ? negated(angle) : angle}` : null;
}

// scale-110, scale-x-50, -scale-x-100 (a mirror image).
function scale([, axis, value], negative) {
  const share = /^\d+(\.\d+)?$/.test(value) ? `${value}%` : isArbitrary(value) ? unbracket(value) : null;
  if (!share) return null;
  const amount = negative ? negated(share) : share;
  const set = (axis ? [axis] : ['x', 'y']).map((each) => `--tw-scale-${each}:${amount}`).join(';');
  return `${set};scale:var(--tw-scale-x, 1) var(--tw-scale-y, 1)`;
}

// translate-x-4, -translate-y-1/2, translate-x-full, translate-x-[10px].
function translate([, axis, value], negative) {
  const length = value === 'full' ? '100%' : lengthOf(value);
  if (length == null) return null;
  const amount = negative ? negated(length) : length;
  const set = (axis ? [axis] : ['x', 'y']).map((each) => `--tw-translate-${each}:${amount}`).join(';');
  return `${set};translate:var(--tw-translate-x, 0) var(--tw-translate-y, 0)`;
}

function skew([, axis, value], negative) {
  const angle = /^\d+(\.\d+)?$/.test(value) ? `${value}deg` : isArbitrary(value) ? unbracket(value) : null;
  if (!angle) return null;
  const turn = `skew${axis.toUpperCase()}(${negative ? negated(angle) : angle})`;
  return `--tw-skew-${axis}:${turn};transform:var(--tw-skew-x,) var(--tw-skew-y,)`;
}

const origin = ([, value]) => {
  const point = lookup(ORIGIN, value) ?? (isArbitrary(value) ? unbracket(value) : null);
  return point ? `transform-origin:${point}` : null;
};

const overflow = ([, axis, value]) => `overflow${axis ? `-${axis}` : ''}:${value}`;
const lineClamp = ([, lines]) =>
  `overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines}`;
const indent = ([, value], negative) => {
  const length = lengthOf(value, { fraction: false });
  return length == null ? null : `text-indent:${negative ? negated(length) : length}`;
};
// content-['→']: the text of a before: or after: element.
const content = ([, value]) => `--tw-content:${unbracket(value)};content:var(--tw-content)`;

// The utilities that may be negative (-mt-2), each a pattern and its handler. The first pattern a
// class matches decides what it means.
export const SIGNED = [
  [/^(p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|top|right|bottom|left|start|end|inset(?:-[xy])?)-(.+)$/, spacing],
  [/^space-([xy])-(.+)$/, spaceBetween],
  [/^(order|z)-(\d+|\[.+\])$/, orderOrZ],
  [/^rotate-(.+)$/, rotate],
  [/^scale(?:-([xy]))?-(.+)$/, scale],
  [/^translate(?:-([xy]))?-(.+)$/, translate],
  [/^skew-([xy])-(.+)$/, skew],
  [/^outline-(offset-.+)$/, outline],
  [/^underline-offset-(.+)$/, underlineOffset],
  [/^indent-(.+)$/, indent],
];
// The rest, which have no negative.
export const UNSIGNED = [
  [/^(w|h|min-w|max-w|min-h|max-h|size|basis)-(.+)$/, boxSize],
  [/^(flex|grow|shrink)-(\d+|\[.+\])$/, flexShare],
  [/^justify-(.+)$/, justify],
  [/^items-(.+)$/, alignItems],
  [/^self-(.+)$/, alignSelf],
  [/^content-(\[.+\])$/, content],
  [/^content-(.+)$/, alignContent],
  [/^place-(content|items|self)-(.+)$/, place],
  [/^grid-(cols|rows)-(.+)$/, gridTemplate],
  [/^(col|row)-(span|start|end)-(.+)$/, gridLine],
  [/^(col|row)-\[(.+)\]$/, gridPlacement],
  [/^auto-(cols|rows)-(.+)$/, autoTrack],
  [/^opacity-(.+)$/, opacity],
  [/^aspect-(.+)$/, aspect],
  [/^text-(.+)$/, text],
  [/^font-(.+)$/, font],
  [/^leading-(.+)$/, leading],
  [/^tracking-(.+)$/, tracking],
  [/^rounded(?:-([trbl]|tl|tr|bl|br))?(?:-(.+))?$/, rounded],
  [new RegExp(`^border-(${LINE_STYLE})$`), borderStyle],
  [/^border(?:-([xytrblse]))?(?:-(.+))?$/, border],
  [/^divide-(.+)$/, divide],
  [/^ring(?:-(.+))?$/, ring],
  [/^shadow(?:-(.+))?$/, shadow],
  [/^outline(?:-(.+))?$/, outline],
  [/^decoration-(.+)$/, decoration],
  [/^bg-(?:gradient|linear)-(.+)$/, gradient],
  [/^(from|via|to)-(.+)$/, gradientStop],
  [/^bg-(.+)$/, background],
  [/^(fill|stroke)-(.+)$/, fillOrStroke],
  [/^origin-(.+)$/, origin],
  [/^overflow(?:-([xy]))?-(auto|hidden|clip|visible|scroll)$/, overflow],
  [/^whitespace-(normal|nowrap|pre|pre-line|pre-wrap|break-spaces)$/, ([, value]) => `white-space:${value}`],
  [/^align-(baseline|top|middle|bottom|text-top|text-bottom|sub|super)$/, ([, value]) => `vertical-align:${value}`],
  [/^object-(contain|cover|fill|none|scale-down)$/, ([, value]) => `object-fit:${value}`],
  [/^object-(center|top|right|bottom|left)$/, ([, value]) => `object-position:${value}`],
  [/^line-clamp-(\d+)$/, lineClamp],
  [/^animate-(.+)$/, animate],
];

// What starts a utility: a class that starts like one and matches no pattern is a problem. Names
// an author is likely to use for a class of their own (scale-set, origin-server, object-store,
// to-do) are left out, or asked to go on like a colour or a number.
export const UTILITY_NAMES = [
  'p[xytrblse]?',
  'm[xytrblse]?',
  'gap',
  'w',
  'h',
  'min-[wh]',
  'max-[wh]',
  'size',
  'basis',
  'flex',
  'grow',
  'shrink',
  'grid',
  'col',
  'row',
  'auto-(cols|rows)',
  'justify',
  'items',
  'self',
  'content',
  'place',
  'text',
  'font',
  'leading',
  'tracking',
  'rounded',
  'border',
  'divide',
  'ring',
  'shadow',
  'outline',
  'decoration',
  'underline-offset',
  'bg',
  '(from|via|to)(?=-(\\[|\\d|[a-z]+-\\d))',
  'top',
  'right',
  'bottom',
  'left',
  'inset',
  'z',
  'order',
  'opacity',
  'space',
  'aspect',
  'rotate',
  'translate',
  'skew',
  'overflow',
  'whitespace',
  'line-clamp',
  'animate',
];
