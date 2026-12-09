// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What surprised an agent who drew a release pipeline with figures in fields: icons that did not
// line up, a line drawn by hand for want of one to connect to, and messages that named a symptom,
// not the cause:
// a line through text that had run out of its box, fields that overlapped unreported, elements
// named by their whole class list.
import fs from 'node:fs';
import path from 'node:path';
import {
  check,
  checkSucceeded,
  edgePath,
  folder,
  nodeRect,
  pageDiagram,
  pointsOf,
  render,
  skillDir,
  svgOf,
  tail,
  write,
} from './helpers.mjs';

const lines = (list) => `<script type="application/json">${JSON.stringify(list)}</script>`;

// The icons drawn, in order: their centres.
const iconCentres = (svg) =>
  [...svg.matchAll(/<use href="#pg-ph-[^"]+" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(
    ([, x, y, w, h]) => ({ x: Number(x) + Number(w) / 2, y: Number(y) + Number(h) / 2 }),
  );

// Whether a line's end is a dot (a junction) or an arrowhead.
function endOf(svg, key) {
  const marker = svg.match(
    new RegExp(`<g data-edge="${key.replace(/>/g, '&gt;')}"[^>]*><path [^>]*marker-end="url\\(#([\\w-]+)\\)"`),
  );
  check(marker, `no end on ${key}`);
  return new RegExp(`<marker id="${marker[1]}"[^>]*>(?:(?!</marker>).)*<circle`, 's').test(svg) ? 'dot' : 'head';
}

// Figures side by side line up on their icons, whatever their captions; the line between two
// runs straight along that line. A big figure that fans out: from its icon by default, from the
// middle of the whole figure with self-center.
async function checkIconLineup(dir, out) {
  const figure = (id, icon, name, small = '', classes = '') =>
    `<div id=${id} class="figure ${classes}"><icon name="ph:${icon}"></icon>${name}${small && `<small>${small}</small>`}</div>`;
  const fan = (hub, centred) =>
    `<div class="mt-10 flex items-center gap-x-24">` +
    figure(hub, 'broadcast', 'Event hub', 'fans out every event to each consumer that subscribes', `w-40 ${centred}`) +
    `<div class="flex flex-col gap-4">${['x', 'y', 'z'].map((n) => `<div id=${hub}-${n} class=node>${n}</div>`).join('')}</div></div>`;
  const body =
    '<div class="flex items-center gap-x-16">' +
    figure('a', 'package', 'Build', 'one line') +
    figure('b', 'flask', 'Staging', 'deploy, then smoke tests run here') +
    figure('c', 'bird', 'Canary') +
    '</div>' +
    fan('hub', '') +
    fan('whole', 'self-center') +
    lines([
      ['a', 'b'],
      ['b', 'c'],
      { from: 'hub', to: ['hub-x', 'hub-y', 'hub-z'] },
      { from: 'whole', to: ['whole-x', 'whole-y', 'whole-z'] },
    ]);
  const result = await render(write(dir, pageDiagram(body, '', 'width=760')), out);
  checkSucceeded(result);
  const svg = svgOf(out),
    [a, b, c, hub, whole] = iconCentres(svg);
  check(
    Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5,
    `the icons of a row do not line up: ${[a, b, c].map((icon) => icon.y).join(', ')}`,
  );
  for (const key of ['a->b', 'b->c']) {
    const points = pointsOf(edgePath(svg, key));
    check(
      points.length === 2 && Math.abs(points[0].y - a.y) < 1,
      `${key} does not run straight along the icons' line (y ${a.y}): ${edgePath(svg, key)}`,
    );
  }
  const start = (key) => pointsOf(edgePath(svg, key))[0].y;
  check(Math.abs(start('hub->hub-y') - hub.y) < 1, `the fan does not leave the hub's icon (y ${hub.y})`);
  const [, y, , h] = nodeRect(path.join(out, 'diagram.svg'), 'whole');
  check(
    Math.abs(start('whole->whole-y') - (y + h / 2)) < 1 && Math.abs(whole.y - (y + h / 2)) > 4,
    `self-center does not fan out from the middle of the whole figure (${y + h / 2}): from ${start('whole->whole-y')}, icon ${whole.y}`,
  );
}

// A thin element (a 2px rule) is a line to connect to: each box meets it straight, with a dot,
// and the line goes on to a box from its end, in its own colour. Upright and level.
async function checkBuses(dir, out) {
  const upright = [
    '<div class="grid grid-cols-[1fr_160px] gap-x-24 gap-y-10 items-center justify-items-center">',
    '  <div id=a class="node col-[1] row-[1]">Build</div>',
    '  <div id=b class="node col-[1] row-[2] w-[220px]">Test</div>',
    '  <div id=c class="node col-[1] row-[3]">Ship</div>',
    '  <div id=fail class="col-[2] row-[1/4] self-stretch w-0.5 bg-rust"></div>',
    '  <div id=stop class="node col-[2] row-[4]">Pipeline stops</div>',
    '</div>',
    lines([
      ['a', 'fail', 'fails'],
      ['b', 'fail', 'fails'],
      ['c', 'fail', 'not shipped'],
      ['fail', 'stop'],
    ]),
  ].join('\n');
  checkSucceeded(await render(write(dir, pageDiagram(upright)), out));
  let svg = svgOf(out);
  const ends = [];
  for (const id of ['a', 'b', 'c']) {
    const points = pointsOf(edgePath(svg, `${id}->fail`));
    check(
      points.length === 2 && Math.abs(points[0].y - points[1].y) < 0.5,
      `${id}->fail does not meet the line straight`,
    );
    check(endOf(svg, `${id}->fail`) === 'dot', `${id}->fail does not end in a dot`);
    ends.push(points[1].x);
  }
  check(Math.max(...ends) - Math.min(...ends) < 0.5, `the branches do not meet one line: ${ends.join(', ')}`);
  const onward = pointsOf(edgePath(svg, 'fail->stop'));
  check(
    onward.length === 2 && Math.abs(onward[0].x - onward[1].x) < 0.5,
    'the line does not go on straight down to stop',
  );
  check(
    /data-edge="fail-&gt;stop"[^>]*><path [^>]*stroke: var\(--rust\)/.test(svg),
    "the onward line is not the line's colour",
  );
  for (const label of ['fails', 'not shipped'])
    check(new RegExp(`>${label}</text>`).test(svg), `the branch label "${label}" is lost`);
  const level = [
    '<div class="grid grid-cols-3 gap-x-10 gap-y-10 justify-items-center">',
    '  <div id=a class="node col-[1] row-[1]">A</div><div id=b class="node col-[2] row-[1]">B</div>',
    '  <div id=c class="node col-[3] row-[1]">C</div>',
    '  <div id=bus class="col-[1/4] row-[2] justify-self-stretch h-0.5 bg-teal"></div>',
    '  <div id=out class="node col-[3] row-[3]">Out</div>',
    '</div>',
    lines([{ from: ['a', 'b', 'c'], to: 'bus' }, ['bus', 'out']]),
  ].join('\n');
  checkSucceeded(await render(write(dir, pageDiagram(level)), out));
  svg = svgOf(out);
  for (const id of ['a', 'b', 'c']) {
    const points = pointsOf(edgePath(svg, `${id}->bus`));
    check(
      points.length === 2 && Math.abs(points[0].x - points[1].x) < 0.5,
      `${id}->bus does not drop straight to the line`,
    );
  }
  check(pointsOf(edgePath(svg, 'bus->out')).length >= 2, 'no line from the bus to out');
}

// A figure given a height too short for its caption: the overflow is reported on it, with the
// height to set; the line that goes round the caption says the caption has run out of it.
async function checkFixedSizeOverflow(dir, out) {
  const body = [
    '<div class="flex flex-col items-center gap-y-6">',
    '  <div id=a class="figure h-[70px] justify-start"><icon name="ph:package"></icon>Build<small>container<br>image</small></div>',
    '  <div id=b class=node>Next</div>',
    '</div>',
    lines([{ from: 'a', to: 'b', out: 'bottom', in: 'top' }]),
  ].join('\n');
  const result = await render(write(dir, pageDiagram(body, '', 'width=400')), out);
  check(
    /warning: content-overflow: box=a .*h-\[70px\].*make it at least \d+px \(h-\[\d+px\]\), or remove the height/.test(
      result.text,
    ),
    `expected content-overflow on a with the height to set: ${tail(result.text)}`,
  );
  check(
    /warning: detour: line=a->b .*run out of a .*make it at least/.test(result.text),
    `the detour round the caption does not name the overflow: ${tail(result.text)}`,
  );
}

// Fields (tinted areas made with negative margins) side by side whose margins take the whole gap.
async function checkFieldOverlap(dir, out) {
  const fields = (gap) =>
    `<div class="grid grid-cols-[auto_auto] items-center justify-start ${gap} px-4 py-10">` +
    ['CI', 'Staging']
      .map(
        (name, index) =>
          `<div class="col-[${index + 1}] row-[1] self-stretch -mx-4 -my-6 rounded-xl border border-woad bg-lane-a"></div>` +
          `<div id=f${index} class="node col-[${index + 1}] row-[1]">${name}</div>`,
      )
      .join('') +
    '</div>';
  const near = await render(write(dir, pageDiagram(fields('gap-x-6'), '', 'width=600')), out);
  check(
    /warning: field-overlap: a=div.+ b=div.+ by=8px .*widen that gap by 12px/.test(near.text),
    `expected field-overlap: ${tail(near.text)}`,
  );
  const apart = await render(write(dir, pageDiagram(fields('gap-x-10'), '', 'width=600')), out);
  check(!/field-overlap/.test(apart.text), `fields apart reported: ${tail(apart.text)}`);
}

// An element without an id is named by a short selector, never by its whole class list.
async function checkShortNames(dir, out) {
  const body =
    '<div class="mt-8 grid grid-cols-[160px_160px] items-center justify-start gap-x-2 pr-4 pt-10">' +
    '<div class=node id=a>A</div><div class=node id=b>B</div></div>' +
    lines([['a', 'b']]);
  const result = await render(write(dir, pageDiagram(body, '', 'width=500')), out);
  check(
    /note: .*gap of div\.grid .*widened/.test(result.text),
    `the note does not name div.grid: ${tail(result.text)}`,
  );
  check(
    !/div\.mt-8|grid-cols-\[|\.items-center/.test(result.text),
    `a whole class list is named: ${tail(result.text)}`,
  );
}

export async function frictionFigures() {
  const dir = folder('friction-figures');
  const out = path.join(dir, 'out');
  await checkIconLineup(dir, out);
  await checkBuses(dir, out);
}

export async function frictionMessages() {
  const dir = folder('friction-messages');
  const out = path.join(dir, 'out');
  await checkFixedSizeOverflow(dir, out);
  await checkFieldOverlap(dir, out);
  await checkShortNames(dir, out);
  // What SKILL.md says it does: icons lining up, lines to a thin element and when an element is
  // one, the dark PNG's ground.
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  for (const [what, pattern] of [
    ['self-center', /self-center/],
    ['a line to connect to', /thin element/i],
    ['when an element is a line', /at most 6px thick and at least 24px long/],
    ['the dark PNG', /diagram-dark\.png[^\n]*transparent/],
  ])
    check(pattern.test(skill), `SKILL.md does not say: ${what}`);
}
