// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What an agent who drew a release pipeline in eleven renders was not told, and the room the
// engine added that nobody wrote: a widened page that did not say which row was too wide, a
// bundle that looped at its trunk with only a crossing count to show for it, a label drawn over
// text in silence, figures lined up on their icons with empty room above every icon, and a drawn
// line()'s arrowhead that SKILL.md did not mention.
import fs from 'node:fs';
import path from 'node:path';
import {
  check,
  checkSucceeded,
  folder,
  pageDiagram,
  readSnapshot,
  render,
  skillDir,
  svgOf,
  tail,
  write,
} from './helpers.mjs';

const lines = (list) => `<script type="application/json">${JSON.stringify(list)}</script>`;

// A widened page names its widest row and the width of each column and gap in it, so the author
// sees what to narrow; a widened column gap says what its row now takes, part by part.
async function checkWidthNotes(dir, out) {
  const row =
    '<div class="grid grid-cols-[300px_200px_300px] gap-x-10 px-2">' +
    ['a', 'b', 'c'].map((id) => `<div id=${id} class="rounded border border-line px-3 py-2">${id}</div>`).join('') +
    '</div>';
  const wide = await render(write(dir, pageDiagram(row, '', 'width=700')), out);
  check(
    wide.code === 0 &&
      /note: page widened to \d+px \(the content is wider than width=700\): the widest row, div\.grid, takes 896px of the 652px it has \(a 300 \+ b 200 \+ c 300, 2 gaps of 40, padding 16\)/.test(
        wide.text,
      ),
    `the page note does not name the widest row and its widths: ${tail(wide.text)}`,
  );
  const labelled =
    '<div class="flex gap-x-4"><div id=p class=node>Producer</div><div id=q class=node>Consumer</div></div>' +
    lines([['p', 'q', 'publishes every order event']]);
  const gap = await render(write(dir, pageDiagram(labelled, '', 'width=900')), out);
  check(
    gap.code === 0 &&
      /note: column gap of div\.flex widened from 16px to (\d+)px, for the label "publishes every order event"; it now takes \d+px \(p \d+ \+ q \d+, 1 gap of \1\)/.test(
        gap.text,
      ),
    `the gap note does not say what its row now takes: ${tail(gap.text)}`,
  );
}

// Three rows of checks whose bundle joins at a figure 29px away: the trunk turns among the rows and
// the lines loop back to it. The render names the bundle, the gap and the gap it needs, and every
// crossing it counts is named; 36px apart, the bundle merges.
const checksRow = (gap, label = '') =>
  [
    '<div class="flex items-center">',
    '  <div id=build class=figure><icon name="ph:package"></icon>Build</div>',
    '  <div class="ml-7 flex flex-col gap-3">',
    '    <p>in parallel, all must pass</p>',
    ...[
      ['unit', 'Unit tests', '~4 min'],
      ['integ', 'Integration tests', '~12 min'],
      ['sec', 'Security scan', '~6 min'],
    ].map(
      ([id, name, time]) =>
        `    <div id=${id} class="grid grid-cols-[116px_56px] items-end gap-x-2 pl-2"><span>${name}</span>` +
        `<span class="col-[1] mt-1 h-2.5 rounded-full bg-woad"></span><span class="col-[2] row-[2] text-right leading-none">${time}</span></div>`,
    ),
    '  </div>',
    `  <div id=staging class=figure style="margin-left: ${gap}px"><icon name="ph:cloud-arrow-up"></icon>Deploy to staging</div>`,
    '</div>',
    lines([
      { from: 'build', to: ['unit', 'integ', 'sec'] },
      { from: ['unit', 'integ', 'sec'], to: 'staging', ...(label ? { label } : {}) },
    ]),
  ].join('\n');

// The crossings a render counts in its summary, and those its problems name.
function crossingsOf(text) {
  const counted = Number(/(\d+) crossings/.exec(text)?.[1]);
  const pairs = [...text.matchAll(/lines-cross: [^\n]*?(?:times=(\d+))?  \(/g)].reduce(
    (sum, match) => sum + Number(match[1] || 1),
    0,
  );
  const bundles = [...text.matchAll(/bundle-unmerged: [^\n]*?cross (\d+) time/g)].reduce(
    (sum, match) => sum + Number(match[1]),
    0,
  );
  return { counted, named: pairs + bundles };
}

async function checkBundleGap(dir, out) {
  const looped = await render(write(dir, pageDiagram(checksRow(29), '', 'width=700')), out);
  check(
    looped.code === 1 &&
      /bundle-unmerged: bundle=unit, integ, sec -> staging gap=29px needs=36px .*move them 7px further apart/.test(
        looped.text,
      ),
    `the looped bundle is not named with the gap it needs: ${tail(looped.text)}`,
  );
  const { counted, named } = crossingsOf(looped.text);
  check(counted > 0 && named === counted, `${counted} crossings counted, ${named} named: ${tail(looped.text)}`);
  const merged = await render(write(dir, pageDiagram(checksRow(36), '', 'width=700')), out);
  check(
    merged.code === 0 && /0 crossings  ok/.test(merged.text),
    `36px apart, the bundle does not merge: ${tail(merged.text)}`,
  );
}

// The bundle's label "all pass" has no room on a trunk 22px long and lands on "~12 min": the render
// names the line, what the label covers, and the run it needs; given that run, it sits on its line.
async function checkLabelRoom(dir, out) {
  const crowded = await render(write(dir, pageDiagram(checksRow(36, 'all pass'), '', 'width=700')), out);
  const reported =
    /label-crowded: edge=unit, integ, sec -> staging label=all pass room=(\d+)px needs=(\d+)px .*drawn over text "~12 min".*make that run (\d+)px longer/.exec(
      crowded.text,
    );
  check(crowded.code === 1 && reported, `the label drawn over text is not reported: ${tail(crowded.text)}`);
  const [, room, needs, lacks] = reported.map(Number);
  check(needs - room === lacks, `the run it lacks (${lacks}px) is not what it needs less what it has`);
  const roomy = await render(write(dir, pageDiagram(checksRow(36 + lacks, 'all pass'), '', 'width=700')), out);
  check(
    roomy.code === 0 && !/label-/.test(roomy.text),
    `given the run it asked for, the label still has no room: ${tail(roomy.text)}`,
  );
}

// Figures in a row line up on their icons as words on a baseline: one with a long caption adds
// height below the icon line, not above it, and a box in the row centres on that line. The row is
// as tall as its items reach, no taller; a figure with self-center is centred whole.
async function checkIconBaseline(dir, out) {
  const figure = (id, name, small, classes = '') =>
    `<div id=${id} class="figure ${classes}"><icon name="ph:package"></icon>${name}<small>${small}</small></div>`;
  const body =
    '<div id=row class="flex items-center gap-x-16">' +
    figure('a', 'Build', 'image') +
    figure('b', 'Manual approval', 'by the release manager, who signs off each release by hand') +
    '<div id=k class="flex flex-col gap-2"><div id=k1 class=node>Unit tests</div><div id=k2 class=node>Lint</div></div>' +
    figure('c', 'Canary', 'centred whole', 'self-center') +
    '</div>' +
    lines([
      ['a', 'b'],
      ['b', 'k2'],
    ]);
  checkSucceeded(await render(write(dir, pageDiagram(body, '', 'width=900')), out));
  const { nodes } = readSnapshot(path.join(out, 'diagram.svg'));
  const icons = [
    ...svgOf(out).matchAll(/<use href="#pg-ph-[^"]+" x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/g),
  ].map(([, y, h]) => Number(y) + Number(h) / 2);
  const [a, b] = icons,
    [, ky, , kh] = nodes.k,
    [, ry, , rh] = nodes.row,
    [, cy, , ch] = nodes.c;
  check(Math.abs(a - b) < 0.5, `the icons of the row do not line up: ${a}, ${b}`);
  check(
    Math.abs(ky + kh / 2 - a) < 0.5,
    `the box is not centred on the icon line (${a}): its middle at ${ky + kh / 2}`,
  );
  const lined = ['a', 'b', 'k'].map((id) => nodes[id]),
    top = Math.min(...lined.map(([, y]) => y)),
    bottom = Math.max(...lined.map(([, y, , h]) => y + h));
  check(
    Math.abs(ry - top) < 1 && Math.abs(ry + rh - bottom) < 1,
    `the row adds room nobody wrote: it spans ${ry} to ${ry + rh}, its items ${top} to ${bottom}`,
  );
  check(Math.abs(cy + ch / 2 - (ry + rh / 2)) < 1, `self-center does not centre the figure whole in the row`);
}

// SKILL.md says, at line(), that it draws an arrowhead unless told not to, with the option.
function checkLineArrowDocs() {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  check(
    /declare function line\([^\n]*arrowhead[^\n]*head: 'none'/.test(skill),
    "SKILL.md does not say at line() that it ends in an arrowhead unless head: 'none'",
  );
}

// Each check in a folder of its own: one test per change, each failing on the engine before it.
const inFolder = (each) => async () => {
  const dir = folder(`friction-reports-${each.name}`);
  await each(dir, path.join(dir, 'out'));
};
export const frictionWidthNotes = inFolder(checkWidthNotes);
export const frictionBundleGap = inFolder(checkBundleGap);
export const frictionLabelRoom = inFolder(checkLabelRoom);
export const frictionIconBaseline = inFolder(checkIconBaseline);
export const frictionLineArrowDocs = checkLineArrowDocs;
