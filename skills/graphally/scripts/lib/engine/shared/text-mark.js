// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Where a script's text() stands, as SVG's <text> stands: its baseline on the point and its words
// starting there, unless anchor ('middle', 'end') and baseline ('middle': centred on the point
// across its height) say otherwise. The checks, the page's size and the drawing read it alike.

export const anchorOf = (options = {}) => options.anchor || 'start';

// The y of the text's middle across its height: on the point for baseline 'middle', else 0.35 of
// the size above its baseline.
export const middleOf = (at, options = {}) =>
  options.baseline === 'middle' ? at.y : at.y - 0.35 * (options.size || 12);

// The y its baseline is drawn at.
export const baselineOf = (at, options = {}) =>
  options.baseline === 'middle' ? at.y + 0.35 * (options.size || 12) : at.y;
