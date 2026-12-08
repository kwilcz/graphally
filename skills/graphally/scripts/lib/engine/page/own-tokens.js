// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The theme's tokens a figure redefines on its page (:root { --woad: #0b5fff; --bg: #fff }). The
// SVG paints with the tokens and carries the theme's values, so without these the figure would
// lose its own palette; they follow the theme's light block, and the dark theme keeps its own.
import { TOKENS } from '../shared/tokens.js';

const LIGHT_BLOCK = /:root,\s*svg\.graphally\s*\{([^}]*)\}/;
// A value that could close the stylesheet or open a rule is left out.
const SAFE = /^[^<>{};]+$/;

// The theme's light values, read from the stylesheet the SVG embeds.
function lightDefaults(css) {
  const block = (css.match(LIGHT_BLOCK) || [])[1] || '';
  return new Map([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
}

export function ownTokensCss(figure) {
  const { options, root } = figure;
  if (options.theme === 'dark' || !options.css) return '';
  const defaults = lightDefaults(options.css),
    style = getComputedStyle(root);
  const own = TOKENS.map((token) => [token, style.getPropertyValue(`--${token}`).trim()]).filter(
    ([token, value]) =>
      value && SAFE.test(value) && defaults.has(token) && value.toLowerCase() !== defaults.get(token).toLowerCase(),
  );
  if (!own.length) return '';
  return `<style>svg.graphally { ${own.map(([token, value]) => `--${token}: ${value};`).join(' ')} }</style>\n`;
}
