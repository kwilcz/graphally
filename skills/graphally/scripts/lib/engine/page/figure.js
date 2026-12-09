// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The figure as it is built: the laid-out page, and what each stage adds to it. The stages
// (build-figure.js) take it in turn; each reads what the ones before it left.
import { tokenColors, painter, writtenColors, themePairs } from './colors.js';
import { T, TEXT_SIZE } from '../style.js';

export function createFigure({ root, diagram, options, measurer, problems }) {
  const figure = {
    root,
    diagram,
    options,
    measurer,
    problems,
    id: diagram.id || 'pg',
    // The icons' symbols for the defs, by id.
    symbols: new Map(),
    // What the script adds: connections, drawn marks and animations (an element's by the element,
    // a mark's on the mark), and the upright runs of its dependency lines.
    edges: [],
    drawings: [],
    animations: [],
    animationOf: new Map(),
    dependRuns: [],
    // What the walk adds: the markup, the boxes and lines of text the router and the checks see,
    // the paints for the defs, the outlines of turned elements, the steps, and whether anything
    // is drawn grey.
    out: [],
    boxes: [],
    texts: [],
    paints: [],
    turnedOutlines: [],
    steps: new Set(),
    greyed: false,
    // How many elements around the one being drawn an animation shows from hidden.
    showing: 0,
    // Set when the page is measured.
    pageRect: null,
    paintOf: null,
    colorOf: null,
    lineLabel: { font: '', color: null },
    // Colours worked out from the tokens, with a value per theme: property name -> [light, dark].
    themed: new Map(),
    // An element's box on the page.
    boxOf: (element) => {
      const rect = element.getBoundingClientRect(),
        page = figure.pageRect;
      return { x: rect.left - page.left, y: rect.top - page.top, w: rect.width, h: rect.height };
    },
  };
  return figure;
}

// Reads where the laid-out page is, and the colours of the theme's tokens.
export function measurePage(figure) {
  figure.pageRect = figure.root.getBoundingClientRect();
  figure.paintOf = painter(tokenColors(figure.root), themePairs(figure.root), figure.themed);
  figure.colorOf = writtenColors(figure.root, figure.paintOf, figure.themed, figure.problems);
  readLineLabel(figure);
}

// A custom property as the author wrote it in the diagram's style. Its computed value has its
// var()s replaced, which would fix a theme token (var(--ink)) at its light colour.
function writtenProperty(root, name) {
  const pattern = new RegExp(`${name}\\s*:\\s*([^;}]+)`);
  for (const style of root.querySelectorAll('style')) {
    const match = style.textContent.match(pattern);
    if (match) return match[1].trim();
  }
  return '';
}

// The lines' labels in a style of the author's own, set on :root: --line-label-font (a CSS font,
// 600 14px 'IBM Plex Sans') and --line-label-color. Measured in it, so the router leaves them room.
// The theme's line label is 13px, the least a label is read at; it grows with --text-size as
// the theme's small text does (11.5 of 13), once that is larger.
const LABEL_FAMILY = "Inter, 'Segoe UI', system-ui, -apple-system, Helvetica, Arial, sans-serif";
export const LABEL_FLOOR = 13;
function scaledLabelFont(textSizeValue) {
  const size = /^[\d.]+px$/.test(textSizeValue) ? parseFloat(textSizeValue) : TEXT_SIZE;
  const scaled = (11.5 * size) / TEXT_SIZE;
  return scaled <= LABEL_FLOOR ? '' : `400 ${scaled}px ${LABEL_FAMILY}`;
}

function readLineLabel(figure) {
  const style = getComputedStyle(figure.root),
    own = (name) => style.getPropertyValue(name).trim();
  // The font goes into a double-quoted style attribute: its family names take single quotes.
  const font = (own('--line-label-font') || scaledLabelFont(own('--text-size'))).replace(/"/g, "'");
  const color = writtenProperty(figure.root, '--line-label-color') || own('--line-label-color');
  figure.lineLabel = { font: font ? `font: ${font}; ` : '', color: color ? figure.colorOf(color) : null };
  if (font) figure.measurer.restyle(T.edge, `font: ${font}`);
}
