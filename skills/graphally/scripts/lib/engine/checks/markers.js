// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A throwing event's marker must have a dark fill (BPMN 2.0.2, 7.5): an end event's envelope, or
// an intermediate event marked throw. Filled against a catching event's hollow marker, it is how a
// reader tells sending from receiving, so the fill must stand out from the event's own: a contrast
// of at least 4.5:1, the ratio WCAG 2.1 asks of small text (1.4.3), which a marker this size is
// read like.

import { GLYPH } from '../shapes/glyphs.js';

const MINIMUM = 4.5;

// A computed colour as [red, green, blue, alpha], 0-255 and 0-1; null for one it cannot read.
function channels(color) {
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)$/.exec(color || '');
  if (rgb) {
    const alpha = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : +rgb[4];
    return [+rgb[1], +rgb[2], +rgb[3], alpha];
  }
  const srgb = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)$/.exec(color || '');
  if (srgb) return [+srgb[1] * 255, +srgb[2] * 255, +srgb[3] * 255, srgb[4] === undefined ? 1 : +srgb[4]];
  return null;
}

// Relative luminance (WCAG 2.1).
function luminance([red, green, blue]) {
  const linear = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// The colour behind an element: its own background, else the nearest ancestor's, else white.
function backgroundOf(element) {
  for (let node = element; node instanceof Element; node = node.parentElement) {
    const color = channels(getComputedStyle(node).backgroundColor);
    if (color && color[3] > 0.5) return color;
  }
  return [255, 255, 255, 1];
}

// Whether the shape is an event whose marker is drawn filled: it throws, and has a marker at all.
function throwsMarker(shape) {
  const event = shape.base === 'end' || (shape.base === 'event' && shape.marks.includes('throw'));
  return event && shape.marks.some((mark) => GLYPH[mark]);
}

// markerColor: the computed colour the marker is painted in (--marker, else the border's).
export function checkThrowMarker(figure, element, shape, markerColor) {
  if (!throwsMarker(shape)) return;
  const marker = channels(markerColor);
  if (!marker) return;
  const ratio = contrast(marker, backgroundOf(element));
  if (ratio >= MINIMUM) return;
  const name = element.id || element.textContent.trim().slice(0, 40) || shape.base;
  figure.problems.push({
    rule: 'marker-light',
    warn: true,
    item: name,
    contrast: `${ratio.toFixed(1)}:1`,
    hint:
      "a throwing event's marker needs a dark fill (BPMN 2.0.2, 7.5), at least 4.5:1 against the " +
      "event's fill: set --marker on the event (var(--ink), or a darker shade of its colour)",
  });
}
