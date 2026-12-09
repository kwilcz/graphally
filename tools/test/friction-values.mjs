// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What surprised agents who drew a halving range and a release pipeline: bars and a marker line
// through every row (plain Tailwind widths; a today line in a timeline that a plain script lays
// out), a trunk to be painted and cut to its branches by hand, a bar that vanished in a stadium,
// line labels under the 13px floor or crowding their box, a painted box of no size unreported,
// geometry read from the SVG, a script error that did not say where timeline() runs, and two lines
// into one figure that no longer ran level.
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
  svgOf,
  tail,
  write,
} from './helpers.mjs';

const lines = (list) => `<script type="application/json">${JSON.stringify(list)}</script>`;

// Lengths by value are plain Tailwind: a bar w-[25%] in its track, one that starts partway
// ml-[12.5%] w-[12.5%], one too small to see min-w-[3px], and a line through every row an absolute
// <i> in the one relative column that holds all the tracks. It renders with nothing reported.
export async function checkTailwindScale(dir, out) {
  const row = (id, bar) =>
    `<div class="h-4 rounded bg-wash" id=t${id}><div id=b${id} class="h-full rounded bg-woad ${bar}"></div></div>`;
  const body = `<div class="flex gap-3 text-base">
  <div class="flex flex-col gap-2 [&>*]:h-6"><span>Check 1</span><span>Check 3</span><span>Check 4</span><span>Check 20</span></div>
  <div class="relative flex flex-1 flex-col justify-around gap-2" id=tracks>
    ${row(1, 'w-full')}
    ${row(3, 'w-[25%]')}
    ${row(4, 'ml-[12.5%] w-[12.5%]')}
    ${row(20, 'w-[0.0001%] min-w-[3px]')}
    <i id=ana class="absolute inset-y-0 left-[19.7%] border-l-2 border-dotted border-rust"></i>
  </div>
  <div class="flex flex-col gap-2 [&>*]:h-6"><span>1,000,000 rows</span><span>250,000 rows</span><span>125,000 rows</span><span>1 row</span></div>
</div>`;
  const result = await render(write(dir, `<diagram width=640>\n${body}\n</diagram>\n`), out);
  checkSucceeded(result);
  check(
    / ok$/.test(result.text.trim().split('\n')[0]) && !/warning:|note:/.test(result.text),
    `the Tailwind bar chart was reported: ${tail(result.text)}`,
  );
  const box = (id) => nodeRect(`${out}/diagram.svg`, id);
  const [tx, , tw] = box('t4'),
    [bx, , bw] = box('b4');
  check(
    Math.abs(bx - (tx + 0.125 * tw)) < 1 && Math.abs(bw - 0.125 * tw) < 1,
    `ml-[12.5%] w-[12.5%] does not run from 1/8 to 1/4 of its track (${tx}+${tw}): x ${bx}, w ${bw}`,
  );
  check(Math.abs(box('b3')[2] - 0.25 * tw) < 1, `w-[25%] is ${box('b3')[2]} of ${tw}`);
  check(box('b20')[2] === 3, `min-w-[3px] did not keep a tiny bar visible: ${box('b20')[2]}`);
  const [ax, ay, , ah] = box('ana'),
    [, y1] = box('t1'),
    [, y20, , h20] = box('t20');
  check(Math.abs(ax - (tx + 0.197 * tw)) < 1.5, `the line is not at 19.7% of the tracks: x ${ax} (${tx}+${tw})`);
  check(ay <= y1 && ay + ah >= y20 + h20, `the line does not cross every track: ${ay} to ${ay + ah}`);
}

// timeline() works out the dates that follow from others (data-after, data-duration, data-at) by
// itself, without schedule(), from a plain script or an older file's before-script. A today line is
// an absolute <i> with data-at, its border the line, down the whole relative timeline at its date.
export async function checkTodayLine(dir, out) {
  for (const script of [
    "<script>timeline('#plan');</script>",
    '<script type="graphally" before>timeline(\'#plan\')</script>',
  ]) {
    await checkTodayLineWith(dir, out, script);
  }
}

async function checkTodayLineWith(dir, out, script) {
  const body = `<div id=plan class="relative mt-4 gap-y-2">
  <div class="h-5 bg-woad" id=task style="grid-row: 1" data-start=2027-03-01 data-duration=4w></div>
  <div class="h-5 bg-woad" id=next style="grid-row: 2" data-after=task data-duration=4w></div>
  <i id=today class="absolute inset-y-0 left-0 border-l-2 border-dashed border-rust" data-at=2027-03-15></i>
</div>
${script}`;
  const result = await render(write(dir, `<diagram width=800>\n${body}\n</diagram>\n`), out);
  checkSucceeded(result);
  const box = (id) => nodeRect(`${out}/diagram.svg`, id);
  const [todayX, todayY, , todayH] = box('today'),
    [, planY, , planH] = box('plan'),
    [taskX, , taskW] = box('task'),
    [nextX, , nextW] = box('next');
  check(
    nextW > 0 && Math.abs(nextX - (taskX + taskW)) < 1.5,
    `next does not start where task ends: ${nextX} vs ${taskX}+${taskW}`,
  );
  check(Math.abs(nextW - taskW) < 1.5, `next's four weeks are ${nextW}px, task's ${taskW}px`);
  // From 1 March to 15 March is half of the task's four weeks.
  check(
    Math.abs(todayX - (taskX + taskW / 2)) < 1.5,
    `the today line is not at 15 March: x ${todayX}, task ${taskX}+${taskW}`,
  );
  check(
    todayY <= planY + 0.5 && todayY + todayH >= planY + planH - 0.5,
    `the today line does not run down the timeline: ${todayY} to ${todayY + todayH}`,
  );
  check(
    /stroke: var\(--rust\)[^>]*stroke-dasharray|stroke-dasharray[^>]*stroke: var\(--rust\)/.test(svgOf(out)),
    'the today line is not drawn as its dashed rust border',
  );
  check(
    !/no-start|bad-attribute|bad-option|script-error/.test(result.text),
    `the timeline was reported: ${tail(result.text)}`,
  );
}

// A trunk placed by the author and left unpainted takes its lines' colour and runs from its first
// branch to where it leaves for its box, with no stub; one with its own paint and length keeps them.
export async function checkTrunk(dir, out) {
  const body = (trunk) => `<div class="flex items-stretch gap-x-16">
  <div class="flex flex-col gap-6"><div class=node id=a>A</div><div class=node id=b>B</div><div class=node id=c>C</div></div>
  ${trunk}
  <div class="flex flex-col justify-end"><div class=node id=t>Target</div></div>
</div>
${lines([
  { from: 'a', to: 'trunk', color: 'rust' },
  { from: 'b', to: 'trunk', color: 'rust' },
  { from: 'trunk', to: 't', color: 'rust' },
])}`;
  const drawn = async (trunk) => {
    const result = await render(write(dir, pageDiagram(body(trunk))), out);
    checkSucceeded(result);
    check(
      !/line-widths/.test(result.text),
      `a trunk's onward line is drawn wider than its branches: ${tail(result.text)}`,
    );
    const svg = svgOf(out);
    const rect = svg.match(
      /<g data-id="trunk"[^>]*>\s*<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*style="fill: ([^;"]+)/,
    );
    check(rect, `the trunk is not drawn: ${svg.match(/<g data-id="trunk"[^>]*>[^]{0,120}/)?.[0]}`);
    return { svg, y: Number(rect[2]), h: Number(rect[4]), fill: rect[5] };
  };
  const plain = await drawn('<div id=trunk class="w-0.5 self-stretch"></div>');
  const a = pointsOf(edgePath(plain.svg, 'a->trunk')),
    t = pointsOf(edgePath(plain.svg, 'trunk->t'));
  check(plain.fill === 'var(--rust)', `an unpainted trunk is not drawn in its lines' colour: ${plain.fill}`);
  check(Math.abs(plain.y - a[0].y) < 1.5, `the trunk does not start at its first branch (${a[0].y}): ${plain.y}`);
  check(
    Math.abs(plain.y + plain.h - t[0].y) < 1.5,
    `the trunk does not end where it leaves for its box (${t[0].y}): ${plain.y + plain.h}`,
  );
  const own = await drawn('<div id=trunk class="w-0.5 h-48 bg-ink"></div>');
  check(
    own.fill === 'var(--ink)' && own.h === 192,
    `a trunk with its own paint and height lost them: ${own.fill}, ${own.h}`,
  );
}

// A block child with no width fills a shape's content width, as in a plain box; centring stays.
export async function checkShapeChild(dir, out) {
  const body = `<div shape=stadium id=s class="w-64 p-4 border-2 border-woad">
  <div class="text-center" id=name>Production</div><div id=bar class="mt-2 h-2 bg-woad"></div><span id=word>live</span></div>`;
  const result = await render(write(dir, pageDiagram(body)), out);
  checkSucceeded(result);
  const svgFile = `${out}/diagram.svg`,
    [sx, , sw] = nodeRect(svgFile, 's'),
    [bx, , bw] = nodeRect(svgFile, 'bar'),
    [wx, , ww] = nodeRect(svgFile, 'word');
  check(
    Math.abs(bw - (sw - 36)) < 1 && Math.abs(bx - (sx + 18)) < 1,
    `a bar with no width in a stadium is ${bw}px wide at ${bx}, not its content width`,
  );
  check(
    Math.abs(wx + ww / 2 - (sx + sw / 2)) < 1,
    `a shape no longer centres a short child: ${wx}+${ww} in ${sx}+${sw}`,
  );
}

// A line label's size as drawn: its own font-size, else the theme's line label in the SVG's CSS.
function labelSize(svg, words) {
  const text = svg.match(new RegExp(`<text class="g-edge"[^>]*style="([^"]*)"[^>]*>${words}<`));
  check(text, `no label ${words}`);
  const own = text[1].match(/font(?:-size)?: (?:\d+ )?([\d.]+)px/);
  if (own) return Number(own[1]);
  const rule = svg.match(/\.g-edge[^{]*\{ font: \d+ ([\d.]+)px/);
  check(rule, 'no font for line labels in the SVG');
  return Number(rule[1]);
}

// Line labels keep the 13px floor, and a label at a box's end keeps 6px clear of it.
export async function checkLabels(dir, out) {
  const body = (root) => `<style>:root { --text-size: ${root} }</style>
<div class="flex items-start gap-x-40"><div class=node id=a>A</div><div class=node id=b>B</div></div>
<div class="mt-12 flex gap-x-40"><div class=node id=c>C</div><div class=node id=d>D</div></div>
${lines([
  { from: 'a', to: 'b', label: 'near', near: 'from' },
  { from: 'c', to: 'd', label: 'far' },
])}`;
  for (const root of ['13px', '14px']) {
    const result = await render(write(dir, pageDiagram(body(root))), out);
    checkSucceeded(result);
    const svg = svgOf(out);
    check(labelSize(svg, 'near') >= 13, `a line label at --text-size ${root} is ${labelSize(svg, 'near')}px, under 13`);
    const [ax, , aw] = nodeRect(`${out}/diagram.svg`, 'a');
    const x = Number(svg.match(/<text class="g-edge" x="([\d.]+)"[^>]*>near</)[1]);
    check(x - (ax + aw) >= 5.5, `a label near its box starts ${x - (ax + aw)}px from it`);
  }
}

// A box painted but laid out with no width (a bar in a flex column of no width) is reported.
export async function checkZeroSize(dir, out) {
  const body =
    '<div class="flex items-start gap-4"><div class=node id=a>A</div><div class="h-3 bg-woad" id=empty></div></div>';
  const result = await render(write(dir, pageDiagram(body)), out);
  check(/zero-size[^\n]*empty/.test(result.text), `a painted box of no width was not reported: ${tail(result.text)}`);
}

// --boxes prints each element with an id and each line's two ends.
export async function checkBoxes(dir, out) {
  const body = `<div class="flex gap-x-24"><div class=node id=a>A</div><div class=node id=b>B</div></div>${lines([['a', 'b']])}`;
  const result = await render(write(dir, pageDiagram(body)), out, ['--boxes']);
  checkSucceeded(result);
  const [x, y, w, h] = nodeRect(`${out}/diagram.svg`, 'a');
  check(
    result.text.includes(`box: a  x=${x} y=${y} w=${w} h=${h}`),
    `--boxes does not print a's box: ${tail(result.text)}`,
  );
  check(
    /line: a->b {2}from [\d.]+,[\d.]+ \(right\) {2}to [\d.]+,[\d.]+ \(left\)/.test(result.text),
    `--boxes does not print the line's ends`,
  );
}

// schedule and timeline in a drawing script: the error says they run in a plain <script>. make in
// a plain script: the error names the DOM's own call.
export async function checkBeforeHint(dir, out) {
  for (const call of ['schedule()', "timeline('#x')"]) {
    const result = await render(write(dir, pageDiagram('<div class=node id=a>A</div>', call)), out);
    check(
      /script-error[^\n]*call them in a plain <script>/.test(result.text),
      `${call} after layout is not explained: ${tail(result.text)}`,
    );
  }
  const plain = `<div class=node id=a>A</div><script>document.querySelector('#a').append(make('b'))</script>`;
  const made = await render(write(dir, pageDiagram(plain)), out);
  check(
    /script-error[^\n]*document\.createElement/.test(made.text),
    `make() in a plain script is not explained: ${tail(made.text)}`,
  );
}

// Two lines into a figure, one straight from a figure beside it, one into its other side through a
// waypoint taken from the figure's centre, both meet it on its icon's line, level.
export async function checkLevelLines(dir, out) {
  const figure = (id, icon, small) =>
    `<div class=figure id=${id}><icon name="ph:${icon}"></icon>${id}<small>${small}</small></div>`;
  const body = `<div class="grid grid-cols-[auto_auto_auto] gap-x-24 gap-y-16 items-start justify-start">
  ${figure('app', 'cube', 'one line')}
  ${figure('fw', 'shield', 'the only way out, in two lines of text')}
  <div></div><div></div><div></div>
  <div class=node id=dbw>Databricks</div>
</div>${lines([{ from: 'app', to: 'fw' }])}`;
  // As in the network sample: one line into the firewall's left side, one into its right through
  // a waypoint level with the figure's centre.
  const script =
    "const y = el('fw').center.y; connect('dbw', 'fw', { via: [pt(mid(el('fw').right, el('dbw').left).x, y)] });";
  const result = await render(write(dir, pageDiagram(body, script)), out);
  checkSucceeded(result);
  const svg = svgOf(out),
    icon = svg.match(/<use href="#pg-ph-shield" x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/);
  check(icon, 'no firewall icon');
  const iconY = Number(icon[1]) + Number(icon[2]) / 2;
  const ends = ['app->fw', 'dbw->fw'].map((key) => pointsOf(edgePath(svg, key)).at(-1).y);
  check(
    ends.every((y) => Math.abs(y - iconY) < 1),
    `the lines into the firewall do not meet its icon's line (${iconY}): ${ends.join(', ')}`,
  );
}

// Room the engine makes for a line: a uniform gap says what it adds in all, and one that would
// push the figure wider is left as written and reported, with what it would cost.
export async function checkGapRoom(dir, out) {
  const row = (n) =>
    `<div class="grid grid-cols-[repeat(${n},110px)] gap-x-2">${Array.from({ length: n }, (_, i) => `<div class="node min-w-0" id=n${i + 1}>N${i + 1}</div>`).join('')}</div>${lines([['n1', 'n2']])}`;
  const fits = await render(write(dir, pageDiagram(row(5), '', 'width=1000')), out);
  check(
    /note: column gap of div\.grid widened from 8px to 28px \(4 gaps, 80px in all\), for a straight line n1->n2/.test(
      fits.text,
    ),
    `the note does not say what the gaps add: ${tail(fits.text)}`,
  );
  const wide = await render(write(dir, pageDiagram(row(8), '', 'width=1000')), out);
  check(
    !/note:/.test(wide.text) &&
      /warning: gap-kept: gap=column gap of div\.grid .*each of its 7 gaps by 20px \(140px in all\) and push the figure \d+px wider/.test(
        wide.text,
      ),
    `a gap that pushes the page out was widened, or not reported: ${tail(wide.text)}`,
  );
  check(/warning: line-cramped: line=n1->n2/.test(wide.text), `the cramped line is not reported: ${tail(wide.text)}`);
}

// The messages name the plain fix: what hangs past the page and by how much, whitespace-nowrap for
// text that wrapped out of a fixed height, min-w-[3px] for a bar too small to see.
export async function checkPlainFixes(dir, out) {
  const page = `<div class="grid grid-cols-2 gap-x-6"><div class=node>A</div><div class="-mr-4 h-10 rounded border border-woad bg-lane-a" id=field></div></div>`;
  const over = await render(write(dir, pageDiagram(page, '', 'width=600')), out);
  check(
    /page-overflow: width=600 content=\d+ box=field by=16px .*field hangs 16px past the page's right edge, by its margin of -16px/.test(
      over.text,
    ),
    `page-overflow does not name what hangs out: ${tail(over.text)}`,
  );
  const wrapped = `<div class="relative h-[18px] w-40 bg-wash"><div class="w-[28%] px-1.5 leading-[18px] bg-woad/30">4 min</div></div>`;
  const wrap = await render(write(dir, pageDiagram(wrapped)), out);
  check(
    /content-overflow: .*wrapped onto another line.*whitespace-nowrap/.test(wrap.text),
    `content-overflow does not name whitespace-nowrap: ${tail(wrap.text)}`,
  );
  const tiny = `<div class="h-4 w-60 bg-wash"><div id=bar class="h-full w-[0.0001%] bg-woad"></div></div>`;
  const small = await render(write(dir, pageDiagram(tiny)), out);
  check(
    /zero-size: box=bar .*min-w-\[3px\]/.test(small.text),
    `zero-size does not name min-w-[3px]: ${tail(small.text)}`,
  );
}

const CHECKS = [
  checkTailwindScale,
  checkTodayLine,
  checkTrunk,
  checkShapeChild,
  checkLabels,
  checkZeroSize,
  checkBoxes,
  checkBeforeHint,
  checkLevelLines,
  checkGapRoom,
  checkPlainFixes,
];

export async function frictionValues() {
  for (const each of CHECKS) {
    const dir = folder(`friction-values-${each.name}`);
    await each(dir, path.join(dir, 'out'));
  }
}
