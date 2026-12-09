// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What an agent who drew a release pipeline across tinted fields found only by cropping the PNG:
// a line's label drawn across a field's border, or a pixel from it, with the render saying ok; a
// page that came out a pixel wider than its width with no note, though a wider one got one; and
// what a figure may hold besides its icon, name and <small>.
import fs from 'node:fs';
import path from 'node:path';
import { check, folder, pageDiagram, readSnapshot, render, skillDir, svgOf, tail, write } from './helpers.mjs';

const lines = (list) => `<script type="application/json">${JSON.stringify(list)}</script>`;

// Two boxes in a row, the first on a field whose right edge reaches overhang px into the gap
// between them, and one labelled line from the first to the second.
const fieldRow = (gap, overhang) =>
  [
    `<div class="grid grid-cols-[auto_auto] items-center justify-start gap-x-[${gap}px] px-10 py-10">`,
    `  <div id=ci class="col-[1] row-[1] self-stretch justify-self-stretch -my-6 -ml-6 -mr-[${overhang}px] rounded-xl border border-woad bg-lane-a"></div>`,
    '  <div id=a class="col-[1] row-[1] rounded-lg border border-line bg-card px-4 py-3">Build</div>',
    '  <div id=b class="col-[2] row-[1] rounded-lg border border-line bg-card px-4 py-3">Deploy</div>',
    '</div>',
    lines([['a', 'b', 'all checks pass']]),
  ].join('\n');

// Three checks joined into one trunk to a figure on the next field, the trunk's last run so
// short that "all pass" sits 2px inside the first field's border: no place beside its line is
// clear of the border (nor of its trunk's bend), and the render says how far apart they must be.
const trunkRow = [
  '<div class="grid grid-cols-[auto_auto] items-center justify-start gap-x-7 px-10 py-12">',
  '  <div id=ci class="col-[1] row-[1] self-stretch justify-self-stretch -my-8 -ml-6 -mr-3 rounded-xl border border-woad bg-lane-a"></div>',
  '  <div id=stage class="col-[2] row-[1] self-stretch justify-self-stretch -my-8 -mx-3 rounded-xl border border-green bg-lane-b"></div>',
  '  <div class="col-[1] row-[1] mr-14 flex flex-col gap-3">',
  '    <i id=u class="block h-2.5 w-8 bg-woad"></i><i id=v class="block h-2.5 w-24 bg-woad"></i><i id=w class="block h-2.5 w-12 bg-woad"></i>',
  '  </div>',
  '  <div id=deploy class="figure col-[2] row-[1]"><icon name="ph:flask"></icon>Deploy</div>',
  '</div>',
  lines([{ from: ['u', 'v', 'w'], to: 'deploy', label: 'all pass', out: 'right', in: 'left' }]),
].join('\n');

// The x where a line's label starts in the SVG.
const labelX = (svg, text) => Number(new RegExp(`<text class="g-edge" x="([\\d.]+)"[^>]*>${text}<`).exec(svg)?.[1]);

async function checkLabelEdges(dir, out) {
  // Room on the line beyond the field's edge: the label is placed there, 4px clear of it.
  const roomy = await render(write(dir, pageDiagram(fieldRow(160, 32))), out);
  check(roomy.code === 0 && !/label-/.test(roomy.text), `the label with room is reported: ${tail(roomy.text)}`);
  const [fx, , fw] = readSnapshot(path.join(out, 'diagram.svg')).nodes.ci || [];
  const x = labelX(svgOf(out), 'all checks pass');
  check(
    fw && x >= fx + fw + 4,
    `the label is not placed 4px clear of the field's edge at ${fx + fw}: it starts at ${x}`,
  );
  // The edge in the middle of a gap no wider than the label: drawn across it, and named.
  const across = await render(write(dir, pageDiagram(fieldRow(112, 56))), out);
  const named =
    /warning: label-on-edge: label=all checks pass box=ci side=right gap=-(\d+)px needs=(\d+)px  \(the label's letters run \1px across the right edge of ci, .*move that edge and the line \2px further apart/.exec(
      across.text,
    );
  check(across.code === 0 && named, `the label across the field's edge is not named: ${tail(across.text)}`);
  check(Number(named[2]) === Number(named[1]) + 4, `it needs ${named[2]}px, not its ${named[1]}px across and 4px more`);
  // A pixel or two inside a border, with no clear place beside its line: named with both fields'
  // edges it comes near, and the px it needs.
  const tight = await render(write(dir, pageDiagram(trunkRow)), out);
  check(
    tight.code === 0 &&
      /warning: label-on-edge: label=all pass box=ci side=right gap=([0-3])px needs=([1-4])px  \(the label's letters are \1px from the right edge of ci/.test(
        tight.text,
      ),
    `the label within 4px of the field's border is not reported: ${tail(tight.text)}`,
  );
}

// A row a pixel wider than the page, and a drawn line whose stroke reaches a pixel past it at any
// width: each figure comes out a pixel wider, and a note says so and why.
async function checkPixelNotes(dir, out) {
  const row =
    '<div class="grid grid-cols-[400px_200px] gap-x-[53px]"><div id=a class="h-10 bg-wash"></div><div id=b class="h-10 bg-wash"></div></div>';
  const wide = await render(write(dir, pageDiagram(row)), out);
  check(
    wide.code === 0 &&
      /701×\d+ [^\n]* ok\n  note: page widened to 701px \(the content is wider than width=700\): the widest row, div\.grid, takes 653px of the 652px it has \(a 400 \+ b 200, 1 gap of 53\)/.test(
        wide.text,
      ),
    `a page a pixel wider has no note: ${tail(wide.text)}`,
  );
  const stroke = await render(
    write(
      dir,
      pageDiagram(
        '<div id=band class="h-10 bg-lane-a"></div>',
        "const band = el('band'); draw.moveTo(band.topLeft).lineTo(band.topRight).style({ color: 'woad', width: 1.5 });",
      ),
    ),
    out,
  );
  check(
    stroke.code === 0 &&
      /701×\d+ [^\n]* ok\n  note: figure 701px wide, 1px wider than width=700: a drawing or its stroke reaches past the page's right edge/.test(
        stroke.text,
      ),
    `a stroke a pixel past the page has no note: ${tail(stroke.text)}`,
  );
}

// SKILL.md says what a figure may hold, and it holds: an element between a figure's name and its
// <small> is centred and lines up across the row while the names take as many lines; one after
// the <small> drops with each line the caption wraps to.
async function checkFigureContents(dir, out) {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  check(
    /between the name and the `<small>`[^\n]*lines up across the row[^\n]*after the `<small>` drops with each line the caption wraps to/.test(
      skill,
    ),
    'SKILL.md does not say what a figure may hold between its name and its <small>, and after it',
  );
  const figure = (n, name, small) =>
    `<div id=f${n} class=figure><icon name="ph:package"></icon>${name}<span id=m${n} class="block h-1.5 w-16 bg-purple"></span>` +
    `<small>${small}</small><span id=n${n} class="block h-1.5 w-16 bg-woad"></span></div>`;
  const row = `<div class="flex items-center gap-x-12">${figure(1, 'Canary', '5% of traffic for 30 minutes')}${figure(2, 'Rollout', 'all traffic')}</div>`;
  const result = await render(write(dir, pageDiagram(row)), out);
  check(result.code === 0, `the figures do not render: ${tail(result.text)}`);
  const { nodes } = readSnapshot(path.join(out, 'diagram.svg'));
  const [f1x, , f1w] = nodes.f1,
    [m1x, m1y, m1w] = nodes.m1,
    [, m2y] = nodes.m2,
    [, n1y] = nodes.n1,
    [, n2y] = nodes.n2;
  check(Math.abs(m1x + m1w / 2 - (f1x + f1w / 2)) < 0.5, 'the element between name and <small> is not centred');
  check(Math.abs(m1y - m2y) < 0.5, `the elements between name and <small> do not line up: ${m1y}, ${m2y}`);
  check(n1y - n2y >= 10, `the element after a longer caption does not drop with it: ${n1y}, ${n2y}`);
}

// Each check in a folder of its own.
const inFolder = (each) => async () => {
  const dir = folder(`friction-edges-${each.name}`);
  await each(dir, path.join(dir, 'out'));
};
export const frictionLabelEdges = inFolder(checkLabelEdges);
export const frictionPixelNotes = inFolder(checkPixelNotes);
export const frictionFigureContents = inFolder(checkFigureContents);
