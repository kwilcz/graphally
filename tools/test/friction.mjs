// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What surprised agents who built diagrams with graphally, each a render they paid for: the
// page's width, the building blocks' sizes, the drawing script's text, the preview's size; and
// in the lines: labels shared or reported, crossings named, a short straight line between
// close boxes, a blocked side explained, labels on one side of a column, and notes about
// overrides nobody wrote.
import fs from 'node:fs';
import path from 'node:path';
import {
  check,
  checkReported,
  checkSucceeded,
  edgePath,
  folder,
  nodeRect,
  pageDiagram,
  pointsOf,
  render,
  svgOf,
  tail,
  write,
} from './helpers.mjs';

// width is the SVG's width, its 24px margin inside it; a widened page's note quotes the SVG's.
async function checkWidth(dir, out) {
  const plain = await render(write(dir, pageDiagram('<div class=card>A</div>', '', 'width=400')), out);
  checkSucceeded(plain);
  check(/viewBox="0 0 400 /.test(svgOf(out)), `width=400 did not give a 400px SVG: ${tail(plain.text)}`);
  const wide = pageDiagram('<div style="width: 500px" class=card>wide</div>', '', 'width=400');
  const widened = await render(write(dir, wide), out);
  check(
    /note: page widened to 548px/.test(widened.text) && /viewBox="0 0 548 /.test(svgOf(out)),
    `the note does not quote the SVG's width: ${tail(widened.text)}`,
  );
}

// A node in a grid column narrower than its 150px least width reaches into the gap: a warning
// names it and the fix, min-w-0, which fits it to the column.
async function checkNodeInNarrowColumn(dir, out) {
  const row = (fit) =>
    `<div class="grid grid-cols-4 gap-x-6 w-[452px]"><div class="node ${fit}" id=n1>One</div><div class="node ${fit}" id=n2>Two</div>` +
    `<div class="node ${fit}" id=n3>Three</div><div class="node ${fit}" id=n4>Four</div></div>`;
  const spilt = await render(write(dir, pageDiagram(row(''), '', 'width=800')), out);
  check(
    spilt.code === 0 && /warning: column-spill: box=n1 by=\d+px .*add min-w-0/.test(spilt.text),
    `expected column-spill naming min-w-0: ${tail(spilt.text)}`,
  );
  const fitted = await render(write(dir, pageDiagram(row('min-w-0'), '', 'width=800')), out);
  check(fitted.code === 0 && !/column-spill|note:/.test(fitted.text), `min-w-0 does not fit it: ${tail(fitted.text)}`);
  const column = (452 - 3 * 24) / 4;
  const [, , width] = nodeRect(path.join(out, 'diagram.svg'), 'n1');
  check(width <= column + 0.5, `a node with min-w-0 is ${width}px wide in a ${column}px column`);
}

// A figure's name kept on one line runs out of its 104px box: a warning names the fix (w-max).
async function checkFigureOverflow(dir, out) {
  const figure = (classes) =>
    `<div id=f class="figure ${classes}"><icon name="ph:rocket-launch"></icon>Production at one hundred percent</div>`;
  const nowrap = await render(write(dir, pageDiagram(figure('whitespace-nowrap'))), out);
  check(
    nowrap.code === 0 && /warning: figure-overflow: box=f by=\d+px .*w-max/.test(nowrap.text),
    `expected figure-overflow naming w-max: ${tail(nowrap.text)}`,
  );
  const fitted = await render(write(dir, pageDiagram(figure('w-max'))), out);
  check(fitted.code === 0 && !/figure-overflow/.test(fitted.text), `w-max still overflows: ${tail(fitted.text)}`);
}

// text() in a drawing script is SVG's <text>: it starts at x with its baseline at y; anchor and
// baseline: 'middle' centre it.
async function checkTextDefaults(dir, out) {
  const script =
    "text(pt(100, 50), 'plain'); text(pt(100, 90), 'centred', { anchor: 'middle', baseline: 'middle', size: 20 })";
  checkSucceeded(await render(write(dir, pageDiagram('<div class=card>A</div>', script, 'width=400')), out));
  const svg = svgOf(out);
  check(/<text x="100" y="50" text-anchor="start"[^>]*>plain</.test(svg), 'text() is not at its baseline, from x');
  check(/<text x="100" y="97" text-anchor="middle"[^>]*>centred</.test(svg), "baseline: 'middle' does not centre it");
}

// The width of a PNG, from its header.
const pngWidth = (file) => fs.readFileSync(file).readUInt32BE(16);

// --png writes the figure at its size; --png2x at twice it.
async function checkPngSize(dir, out) {
  const file = write(dir, pageDiagram('<div class=card>A</div>', '', 'width=400'));
  checkSucceeded(await render(file, out, ['--png']));
  check(pngWidth(path.join(out, 'diagram.png')) === 400, '--png is not the figure at its size');
  checkSucceeded(await render(file, out, ['--png2x']));
  check(pngWidth(path.join(out, 'diagram.png')) === 800, '--png2x is not twice the size');
}

export async function frictionPage() {
  const dir = folder('friction-page');
  const out = path.join(dir, 'out');
  await checkWidth(dir, out);
  await checkNodeInNarrowColumn(dir, out);
  await checkFigureOverflow(dir, out);
  await checkTextDefaults(dir, out);
  await checkPngSize(dir, out);
}

// Three steps in a column, each of which can fail into one box lower right.
const STEPS = [
  '<div class="grid grid-cols-[1fr_200px] gap-x-24 gap-y-10 items-center justify-items-center">',
  '  <div id=build class="node col-[1] row-[1]">Build</div>',
  '  <div id=test class="node col-[1] row-[2]">Test</div>',
  '  <div id=ship class="node col-[1] row-[3]">Ship</div>',
  '  <div id=stop class="node col-[2] row-[4]">Pipeline stops</div>',
  '</div>',
].join('\n');

// The same three written apart with one label merge into a trunk that shows it once: a warning
// names the placed trunk, and a bundle given a label list is told to write each line apart.
async function checkLabelShared(dir, out) {
  const apart = ['build', 'test', 'ship'].map((id) => `["${id}", "stop", "fails"]`).join(', ');
  const merged = await render(
    write(dir, pageDiagram(`${STEPS}\n<script type="application/json">[${apart}]</script>`)),
    out,
  );
  check(
    /warning: label-shared: line=\S+ label=fails on=\S+ .*a trunk of your own/.test(merged.text) &&
      !/rail/.test(merged.text),
    `expected label-shared naming a placed trunk: ${tail(merged.text)}`,
  );
  const listed = `${STEPS}\n<script type="application/json">[{ "from": ["build", "test", "ship"], "to": "stop", "label": ["a", "b", "c"] }]</script>`;
  const list = await render(write(dir, pageDiagram(listed)), out);
  check(
    list.code === 1 && /bad-option: option=label .*each as a connection of its own/.test(list.text),
    `a label list is not reported: ${tail(list.text)}`,
  );
}

// Two lines forced across each other are named.
async function checkCrossingsNamed(dir, out) {
  const body =
    '<div class="grid grid-cols-3 gap-x-16 gap-y-12 justify-items-center">' +
    '<div class="node col-[2] row-[1]" id=b>B</div><div class="node col-[1] row-[2]" id=a>A</div>' +
    '<div class="node col-[3] row-[2]" id=d>D</div><div class="node col-[2] row-[3]" id=c>C</div></div>' +
    '<script type="application/json">[{ "from": "a", "to": "d", "out": "right", "in": "left" }, ' +
    '{ "from": "b", "to": "c", "out": "bottom", "in": "top" }]</script>';
  const result = await render(write(dir, pageDiagram(body)), out);
  check(
    /warning: lines-cross: a=(a->d b=b->c|b->c b=a->d) /.test(result.text),
    `expected the crossing named: ${tail(result.text)}`,
  );
}

// Two boxes 24px apart in a grid row are joined by a short straight line, not a loop; 8px apart,
// the gap is widened for it, with a note.
async function checkCrampedGap(dir, out) {
  const row = (gap) =>
    `<div class="grid grid-cols-[160px_160px] ${gap}"><div class=node id=a>A</div><div class=node id=b>B</div></div>` +
    '<script type="application/json">[["a", "b"]]</script>';
  const near = await render(write(dir, pageDiagram(row('gap-x-6'), '', 'width=500')), out);
  check(
    near.code === 0 && !/note:/.test(near.text) && pointsOf(edgePath(svgOf(out), 'a->b')).length === 2,
    `the line across a 24px gap is not straight: ${tail(near.text)}`,
  );
  const result = await render(write(dir, pageDiagram(row('gap-x-2'), '', 'width=500')), out);
  check(
    result.code === 0 && /note: .*gap .*from 8px to 28px, for a straight line a->b/.test(result.text),
    `expected the gap widened: ${tail(result.text)}`,
  );
  check(pointsOf(edgePath(svgOf(out), 'a->b')).length === 2, 'the line is not straight');
  // Boxes placed absolutely cannot be moved apart: a warning says how wide the gap must be.
  const placed =
    '<div class=relative style="height: 80px">' +
    '<div class="node absolute" id=a style="left: 0; top: 0; width: 160px">A</div>' +
    '<div class="node absolute" id=b style="left: 170px; top: 0; width: 160px">B</div></div>' +
    '<script type="application/json">[["a", "b"]]</script>';
  const stuck = await render(write(dir, pageDiagram(placed, '', 'width=500')), out);
  check(
    /warning: line-cramped: line=a->b gap=10px .*28px/.test(stuck.text),
    `expected line-cramped: ${tail(stuck.text)}`,
  );
}

// A fixed side that another box stands too close to: the problem names the cause and the fix.
async function checkBlockedSide(dir, out) {
  const body =
    '<div class="flex flex-col gap-16"><div class="flex gap-1"><div class=node id=a>A</div>' +
    '<div class=node id=x>X</div></div><div class=node id=b>B</div></div>' +
    '<script type="application/json">[{ "from": "a", "to": "b", "out": "right" }]</script>';
  const result = await render(write(dir, pageDiagram(body, '', 'width=500')), out);
  checkReported(
    result,
    /override-ignored: id=a->b attr=out why=side blocked by=x gap=4px .*right side has no room for the line: x stands 4px off it.*widen the gap/,
    'the blocked side explained',
  );
}

// A note on an override dropped is for one still in the source's connections: sides written on a
// connection since removed went with it.
async function checkDroppedNotes(dir) {
  const lines = (list) =>
    '<div class="flex gap-24"><div class=node id=a>A</div><div class=node id=b>B</div></div>' +
    `<script type="application/json">[${list}]</script>`;
  checkSucceeded(await render(write(dir, pageDiagram(lines('{ "from": "a", "to": "b", "out": "right" }'))), null));
  const removed = await render(write(dir, pageDiagram(lines(''))), null);
  check(!/override dropped/.test(removed.text), `a note for a removed connection: ${tail(removed.text)}`);
  checkSucceeded(await render(write(dir, pageDiagram(lines('{ "from": "a", "to": "b", "out": "right" }'))), null));
  const unfixed = await render(write(dir, pageDiagram(lines('["a", "b"]'))), null);
  check(
    /note: override dropped: sides of a->b \(attribute removed\)/.test(unfixed.text),
    `no note for the side removed from a connection: ${tail(unfixed.text)}`,
  );
}

// Labels on one upright column of lines sit on one side of it: a line drawn across one label's
// first place sends both to the other side.
async function checkLabelSides(dir, out) {
  const item = (id, icon, name, extra = '') =>
    `<div id=${id} class="figure w-max"><icon name="ph:${icon}"></icon><b>${name}</b>${extra}</div>`;
  const body = [
    '<div class="grid grid-cols-1 gap-y-10 justify-items-center">',
    item('a', 'user-check-duotone', 'Release manager approves', '<small>the one manual step</small>'),
    item(
      'b',
      'bird-duotone',
      'Production canary',
      '<small>5% of traffic</small><div class="mt-1 h-[10px] w-[160px] border"></div>',
    ),
    item('c', 'rocket-launch-duotone', 'Production at 100%', '<small>all traffic</small>'),
    '</div>',
    '<script type="application/json">[{ "from": "a", "to": "b", "label": "approved" }, ' +
      '{ "from": "b", "to": "c", "label": "after 30 min" }]</script>',
  ].join('\n');
  const script = "const m = mid(el('b').bottom, el('c').top); line([m.right(12), m.right(200)], { arrow: false })";
  const result = await render(write(dir, pageDiagram(body, script, 'width=500')), out);
  checkSucceeded(result);
  const svg = svgOf(out);
  const lineX = pointsOf(edgePath(svg, 'a->b'))[0].x;
  const sides = ['approved', 'after 30 min'].map((label) => {
    const match = svg.match(new RegExp(`<text class="g-edge" x="([\\d.]+)"[^>]*>${label}</text>`));
    check(match, `the label "${label}" is not drawn`);
    return Number(match[1]) > lineX ? 'right' : 'left';
  });
  check(sides.join() === 'left,left', `the labels of one column sit ${sides.join(', ')}, not left, left`);
}

export async function frictionLines() {
  const dir = folder('friction-lines');
  const out = path.join(dir, 'out');
  await checkLabelShared(dir, out);
  await checkCrossingsNamed(dir, out);
  await checkCrampedGap(dir, out);
  await checkBlockedSide(dir, out);
  await checkDroppedNotes(folder('friction-notes'));
  await checkLabelSides(dir, out);
}
