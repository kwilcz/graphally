// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Colours as the figure writes them: the theme's tokens by name, everything else in a form every
// SVG reader knows.
import { TOKENS } from '../shared/tokens.js';

// The colours of the theme tokens, so a box painted var(--wash) stays var(--wash) in the SVG
// (and follows the dark theme).
export function tokenColors(root) {
  const probe = document.createElement('div');
  root.appendChild(probe);
  const colors = new Map();
  for (const token of TOKENS) {
    probe.style.color = `var(--${token})`;
    const color = getComputedStyle(probe).color;
    if (!colors.has(color)) colors.set(color, `var(--${token})`);
  }
  probe.remove();
  return colors;
}

const TRANSPARENT = /rgba\(.*,\s*0\)$/;

// A colour as written in the drawing script or a connection (a theme token, any CSS colour, or a
// custom property of the diagram: var(--brand)), as the figure paints it: read in the diagram, so
// the SVG holds the colour and not a property it does not define.
const propertiesIn = (value) => [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]);
// A value that names a custom property of the author's own; the theme's tokens stay as written,
// so the dark theme follows them.
const THEME = new Set(TOKENS.map((token) => `--${token}`));
const namesOwn = (value) => propertiesIn(value).some((name) => !THEME.has(name));

// Where a value is read: inside the first element that has the custom properties it names (an
// author sets --brand on :root, the slide or a section), else the page.
function holderOf(root, value) {
  const names = propertiesIn(value);
  const has = (element) => names.every((name) => getComputedStyle(element).getPropertyValue(name).trim());
  if (!names.length || has(root)) return root;
  return [...root.querySelectorAll('*')].find((element) => element instanceof HTMLElement && has(element)) || root;
}

export function writtenColors(root, paintOf) {
  const known = new Map();
  const read = (value) => {
    if (!namesOwn(value)) return paintOf(value);
    const probe = document.createElement('div');
    probe.style.cssText = 'display: none';
    probe.style.color = value;
    if (!probe.style.color) return paintOf(value);
    holderOf(root, value).appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return paintOf(color);
  };
  return (value) => {
    if (!value) return null;
    if (!known.has(value)) known.set(value, read(value));
    return known.get(value);
  };
}

// Colours the page works out from the theme's tokens (a color-mix() of them, a relative colour)
// change with the theme, but their computed light value is no token, so the SVG would hold them
// at their light colour. The page is read once in each theme: each colour that comes out
// differently in the dark one is paired with its dark value. A light colour that two elements
// turn into different dark ones is left unpaired, as before.
const COLOR_IN = /(?:rgba?|color|oklab|oklch|lab|lch|hsla?|hwb)\((?:[^()]|\([^()]*\))*\)|#[0-9a-f]{3,8}\b/gi;
const PAINTED = [
  'color',
  'backgroundColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'outlineColor',
  'textDecorationColor',
  'fill',
  'stroke',
  'stopColor',
  'floodColor',
  'boxShadow',
  'backgroundImage',
];
const colorsIn = (value) => (value && value !== 'none' ? value.match(COLOR_IN) || [] : []);

// The theme's tokens a page redefines (:root { --ink: #000 }) belong to the light copy; the dark
// copy keeps the theme's own (own-tokens.js). While the dark colours are read, the page takes the
// theme's dark values, so a colour mixed from a redefined token gets its dark value too.
function setOwnTokensAside(root, host) {
  const theme = getComputedStyle(host),
    page = getComputedStyle(root),
    saved = [];
  for (const token of TOKENS) {
    const name = `--${token}`,
      dark = theme.getPropertyValue(name).trim();
    if (!dark || page.getPropertyValue(name).trim() === dark) continue;
    saved.push([name, root.style.getPropertyValue(name), root.style.getPropertyPriority(name)]);
    root.style.setProperty(name, dark, 'important');
  }
  return () =>
    saved.forEach(([name, value, priority]) =>
      value ? root.style.setProperty(name, value, priority) : root.style.removeProperty(name),
    );
}

export function themePairs(root) {
  const host = root.getRootNode()?.host,
    pairs = new Map();
  if (!host || host.getAttribute('data-theme') === 'dark') return pairs;
  const elements = [root, ...root.querySelectorAll('*')];
  const read = () =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return PAINTED.map((name) => colorsIn(style[name]));
    });
  const before = host.getAttribute('data-theme'),
    light = read();
  host.setAttribute('data-theme', 'dark');
  const restore = setOwnTokensAside(root, host);
  const dark = read();
  restore();
  if (before === null) host.removeAttribute('data-theme');
  else host.setAttribute('data-theme', before);
  light.forEach((properties, i) =>
    properties.forEach((colors, j) => {
      const others = dark[i][j];
      if (others.length !== colors.length) return;
      colors.forEach((color, k) => {
        if (!pairs.has(color)) pairs.set(color, others[k]);
        else if (pairs.get(color) !== others[k]) pairs.set(color, null);
      });
    }),
  );
  return pairs;
}

// A short name for a pair of colours: the same pair gets the same property in every figure.
const nameOf = (text) => {
  let hash = 5381;
  for (const char of text) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return `--gt-${hash.toString(36)}`;
};

// A computed colour as the figure paints it: its token, a property with a value per theme (kept
// in themed, for the stylesheet), a portable colour, or null for none.
export const painter =
  (tokens, pairs = new Map(), themed = new Map()) =>
  (color) => {
    if (!color || TRANSPARENT.test(color) || color === 'transparent') return null;
    const token = tokens.get(color);
    if (token) return token;
    const dark = pairs.get(color);
    if (dark) {
      const light = portable(color),
        night = tokens.get(dark) || portable(dark);
      if (light !== night) {
        const name = nameOf(`${light}|${night}`);
        themed.set(name, [light, night]);
        return `var(${name})`;
      }
    }
    return portable(color);
  };

// The stylesheet for the paired colours: the light value on the figure, the dark one in the dark
// theme.
export function themedCss(themed) {
  if (!themed.size) return '';
  const block = (index) => [...themed].map(([name, values]) => `${name}: ${values[index]};`).join(' ');
  return `<style>svg.graphally { ${block(0)} } svg.graphally[data-theme="dark"] { ${block(1)} }</style>\n`;
}

const SRGB = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)$/;
const rgb = (red, green, blue, alpha) =>
  alpha >= 1 ? `rgb(${red}, ${green}, ${blue})` : `rgba(${red}, ${green}, ${blue}, ${+alpha.toFixed(3)})`;

function srgbColor(match) {
  const channel = (value) => Math.round(Math.min(1, Math.max(0, +value)) * 255);
  const [red, green, blue] = match.slice(1, 4).map(channel);
  return rgb(red, green, blue, match[4] === undefined ? 1 : +match[4]);
}

// A colour painted on a pixel and read back; as given when the canvas does not know it.
let pixel;
function paintedColor(color) {
  pixel ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  pixel.fillStyle = '#010203';
  pixel.fillStyle = color;
  if (pixel.fillStyle === '#010203') return color;
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = pixel.getImageData(0, 0, 1, 1).data;
  return rgb(red, green, blue, alpha / 255);
}

// A colour every SVG reader knows. The browser computes color-mix() to color(srgb …) and the
// newer spaces to oklab(), lab() or color(display-p3 …), which Office, Inkscape and most
// converters do not read: those become rgb(). srgb is read exactly; any other space is
// painted on a pixel and read back. A colour made of the theme's tokens (var(--woad), or a
// color-mix() of them, as a drawing script may give) stays as written, so it follows the dark
// theme like every other token; so does anything the pixel cannot read.
const portableColors = new Map();
export function portable(color) {
  if (/^(rgba?\(|#)/.test(color) || color.includes('var(')) return color;
  if (!portableColors.has(color)) {
    const srgb = SRGB.exec(color);
    portableColors.set(color, srgb ? srgbColor(srgb) : paintedColor(color));
  }
  return portableColors.get(color);
}

const holds = (box, x, y) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;

// The colour of the innermost painted box under a point.
export function colorUnder(boxes, x, y) {
  let innermost = null;
  for (const entry of boxes) {
    if (!entry.background || !holds(entry.box, x, y)) continue;
    if (!innermost || entry.box.w * entry.box.h < innermost.box.w * innermost.box.h) innermost = entry;
  }
  return innermost?.background;
}

// A halo: a rim of the colour under a text, so a line through it does not cross the words.
export const haloAt = (boxes, x, y) => {
  const rim = colorUnder(boxes, x, y) || 'var(--bg)';
  return `paint-order: stroke; stroke: ${rim}; stroke-width: 4px; stroke-linejoin: round`;
};
