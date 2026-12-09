// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The lines printed for each diagram: its size and stats, what the author asked for that it no
// longer has, the icons drawn without a pack, and one line per problem.
import path from 'node:path';
import { readLayout } from '../snapshot.mjs';
import { SKILL_ROOT } from '../skill-root.mjs';

const has = (object, key) => Object.hasOwn(object || {}, key);

// An override of the previous render that the next no longer has, on a box or a connection that
// is still there: its attribute was removed ("attribute removed"). One whose box or connection
// is gone was removed with it, by the author: nothing to say.
function droppedNudges(previous, next) {
  return Object.keys(previous.overrides?.nodes || {})
    .filter((id) => !has(next.overrides?.nodes, id) && has(next.nodes, id))
    .map((id) => `  note: override dropped: nudge on ${id} (attribute removed)`);
}

function droppedSides(previous, next) {
  return Object.entries(previous.overrides?.edges || {}).flatMap(([key, was]) => {
    if (!has(next.edges, key)) return [];
    const now = next.overrides?.edges?.[key];
    if (!now) return [`  note: override dropped: sides of ${key} (attribute removed)`];
    return ['out', 'in']
      .filter((end) => was[end] && !now[end])
      .map((end) => `  note: override dropped: ${end} side of ${key} (attribute removed)`);
  });
}

const droppedOverrides = (previous, next) => [...droppedNudges(previous, next), ...droppedSides(previous, next)];

const counted = (count) => `${count} warning${count > 1 ? 's' : ''}`;

function verdictOf(problems, warnings) {
  if (problems.length) return `${problems.length} problem(s):`;
  return warnings.length ? `ok, ${counted(warnings.length)}:` : 'ok';
}

function summaryLine(result, svg, problems, warnings) {
  const { nodes, edges, crossings } = result.stats;
  const verdict = verdictOf(problems, warnings);
  return `${svg}  ${result.width}×${result.height}  ${nodes} nodes, ${edges} edges, ${crossings} crossings  ${verdict}`;
}

function offlineNote(offline) {
  const icons = [...new Set(offline.map((problem) => problem.icon))].slice(0, 6).join(', ');
  return (
    `  note: drawn without ${offline.length} icon(s) (${icons}): the icon packs are not downloaded; ` +
    `run node ${path.join(SKILL_ROOT, 'scripts/fetch-icons.mjs')} when online`
  );
}

const fieldText = (value) => (Array.isArray(value) ? value.join('|') : value);

function problemLine({ rule, hint, warn, ...fields }) {
  const values = Object.entries(fields)
    .map(([key, value]) => `${key}=${fieldText(value)}`)
    .join(' ');
  return `  ${warn ? 'warning: ' : ''}${rule}: ${values}${hint ? `  (${hint})` : ''}`;
}

// Icons from a pack that is not downloaded are one note, not a problem to fix. A warning (warn:
// true) is printed but passes: what it finds may be meant. A note (a warning with a note: the
// room the engine gave by itself, a page or a gap widened) says what was done; nothing is asked.
function sortProblems(all) {
  const offline = all.filter((problem) => problem.rule === 'unknown-icon' && /not downloaded/.test(problem.hint || ''));
  const rest = all.filter((problem) => !offline.includes(problem));
  return {
    offline,
    notes: rest.filter((problem) => problem.note),
    problems: rest.filter((problem) => !problem.warn && !problem.note),
    warnings: rest.filter((problem) => problem.warn && !problem.note),
  };
}

// --boxes: every element with an id, as x, y, width and height, and each line's two ends, as the
// SVG draws them, so that geometry is read here rather than searched for in the SVG.
const pairsOf = (d) => [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((match) => `${match[1]},${match[2]}`);
function boxLines(svg) {
  const layout = readLayout(svg),
    lines = [];
  for (const [id, [x, y, w, h]] of Object.entries(layout?.nodes || {}))
    lines.push(`  box: ${id}  x=${x} y=${y} w=${w} h=${h}`);
  for (const [, tag, d] of svg.matchAll(/<g (data-edge="[^"]*"[^>]*)><path d="([^"]+)"/g)) {
    const key = /data-edge="([^"]*)"/.exec(tag)[1].replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
    const [out, inn] = (/data-sides="([^"]*)"/.exec(tag)?.[1] || ',').split(','),
      points = pairsOf(d);
    if (!points.length) continue;
    const side = (name) => (name ? ` (${name})` : '');
    lines.push(`  line: ${key}  from ${points[0]}${side(out)}  to ${points.at(-1)}${side(inn)}`);
  }
  return lines;
}

// With --json, the diagram's result as one line, whatever its problems.
export function reportDiagram(job, result, svg, previous, options) {
  if (options.json) {
    job.out.push(JSON.stringify({ ...result, svg }));
    return;
  }
  const { offline, notes, problems, warnings } = sortProblems(result.problems);
  job.out.push(summaryLine(result, svg, problems, warnings));
  const now = result.snapshot || readLayout(result.svg);
  if (previous && now) job.out.push(...droppedOverrides(previous, now));
  if (offline.length) job.out.push(offlineNote(offline));
  job.out.push(...notes.map((problem) => `  note: ${problem.note}`));
  job.out.push(...[...problems, ...warnings].map(problemLine));
  if (options.boxes) job.out.push(...boxLines(result.svg));
  if (problems.length) job.exit = 1;
}
