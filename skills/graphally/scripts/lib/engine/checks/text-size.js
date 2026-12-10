// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Labels too small where the figure is read. A page (a README, a wiki, a report) shows a figure
// at most about 880px wide and scales a wider one down, its labels with it; under about 9px they
// stop being read (format.md, --text-size).
const SHOWN = 880;
const LEAST = 9;
const THEME_SIZE = 13;

// The size most of the figure's characters are set in: its labels, not a big number or a note.
function labelSize(texts) {
  const characters = new Map();
  for (const { size, text } of texts) characters.set(size, (characters.get(size) || 0) + text.length);
  return [...characters].sort((a, b) => b[1] - a[1])[0]?.[0];
}

// The --text-size that brings the labels to LEAST when shown: theme text grows with it.
function neededTextSize(figure, label, width) {
  const now = parseFloat(getComputedStyle(figure.root).getPropertyValue('--text-size')) || THEME_SIZE;
  return Math.ceil((now * LEAST * width) / (SHOWN * label));
}

// A warning, not a problem: a slide or a printed page is shown at its full size.
export function checkTextSize(figure, size) {
  const texts = figure.texts.filter((text) => !text.owner?.closest?.('.key'));
  const label = size.width > SHOWN && labelSize(texts);
  const shown = label && Math.round((label * SHOWN * 10) / size.width) / 10;
  if (!label || shown >= LEAST) return;
  const needed = neededTextSize(figure, label, size.width),
    fits = Math.floor((SHOWN * label) / LEAST);
  figure.problems.push({
    rule: 'text-small',
    warn: true,
    labels: `${Math.round(label)}px`,
    width: Math.round(size.width),
    shown: `${shown}px`,
    hint:
      `a page shows a figure ${SHOWN}px wide at most, so these labels need it ${fits}px wide at most, ` +
      `and ${widestOf(figure)} makes it ${Math.round(size.width)}px: narrow it (fewer or narrower columns, rows that fit), ` +
      `or set :root { --text-size: ${needed}px } and give the layout room to match; a slide or a print shown at full size can leave it`,
  });
}

// What makes the figure as wide as it is: width (the author's), or what reaches past it, as the
// page-overflow problem names it.
function widestOf(figure) {
  const overflow = figure.problems.find((problem) => problem.rule === 'page-overflow');
  return overflow?.box || `width=${parseFloat(figure.root.style.width)}`;
}
