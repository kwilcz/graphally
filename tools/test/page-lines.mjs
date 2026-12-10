// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Lines on a page: how far a drawing reaches, script errors, routing and bundled lines.
import fs from 'node:fs';
import path from 'node:path';
import { readLayout } from '../../skills/graphally/scripts/lib/snapshot.mjs';
import {
  CARD_A,
  check,
  checkReported,
  checkSucceeded,
  root,
  countOf,
  edgePath,
  folder,
  nodeRect,
  pageDiagram,
  pointsOf,
  render,
  renderedSvg,
  svgOf,
  twoGroups,
  write,
} from './helpers.mjs';

// The figure's width and height, from its viewBox.
function figureSize(out) {
  return svgOf(out)
    .match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
    .slice(1)
    .map(Number);
}

// The figure grows to hold what the script draws below the page. Returns the box drawn from.
async function checkDrawingBelow(dir, out) {
  const script = "draw.moveTo(el('a').bottom).lineTo(el('a').bottom.down(300)).style({ width: 2 })";
  checkSucceeded(await render(write(dir, pageDiagram(CARD_A, script)), out));
  const box = nodeRect(path.join(out, 'diagram.svg'), 'a');
  check(
    figureSize(out)[1] >= box[1] + box[3] + 300,
    `the figure (${figureSize(out).join('x')}) cuts off the drawing below`,
  );
  return box;
}

// Beside the page too, and a drawing wider than the page is reported like wide content.
async function checkDrawingBeside(dir, out, box) {
  const wide = await render(write(dir, pageDiagram(CARD_A, "arrow(el('a').right, el('a').right.right(900))")), out);
  checkReported(wide, /page-overflow/, 'page-overflow');
  check(
    figureSize(out)[0] >= box[0] + box[2] + 900,
    `the figure (${figureSize(out).join('x')}) cuts off the drawing beside it`,
  );
}

// Underline and line-through are drawn, from the text's element or one around it.
async function checkTextDecoration(dir, out) {
  const body = '<p class="line-through" id=a>gone <b>too</b></p><p class=underline>kept</p>';
  const svg = await renderedSvg(dir, out, pageDiagram(body));
  check(
    countOf(svg, /text-decoration: line-through/g) === 2 && /text-decoration: underline/.test(svg),
    'text decoration is not drawn',
  );
}

export async function pageDrawingReach() {
  const dir = folder('page-drawing-reach');
  const out = path.join(dir, 'out');
  const box = await checkDrawingBelow(dir, out);
  await checkDrawingBeside(dir, out, box);
  await checkTextDecoration(dir, out);
}

export async function pageScriptErrors() {
  const dir = folder('page-script');
  const out = path.join(dir, 'out');
  const body = '<div class=card id=a>A</div><div class=card id=b>B</div>';
  const missing = await render(write(dir, pageDiagram(body, "arrow('a', 'b')\narrow('nope', 'b')")), out);
  checkReported(missing, /script-error: message=no element "nope" line=3/, 'a script error for "nope" on line 3');
  const notPoint = await render(write(dir, pageDiagram(body, "arrow({ x: 3 }, 'b')")), out);
  checkReported(notPoint, /is not an element or a point line=2/, 'a script error for a non-point on line 2');
}

// How many bends a routed line makes: each is drawn as a Q curve.
function corners(pathData) {
  return countOf(pathData, /Q/g);
}

const LANE_BACKGROUND = [
  '<style>.l { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0 60px } ' +
    '.bg { grid-column: 1 / -1; grid-row: 1; background: var(--wash) } .t { grid-row: 1; margin: 30px 0 }</style>',
  '<div class=l><div class=bg></div><div class="card t" id=a style="grid-column: 1">A</div>' +
    '<div class="card t" id=b style="grid-column: 3">B</div></div>',
].join('\n');
const POOL = [
  '<style>.pool { display: grid; grid-template-columns: 90px 1fr 1fr; border: 1px solid var(--line) } ' +
    '.lane { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; ' +
    'padding: 36px 0; border-bottom: 1px solid var(--line) } .lane > h4 { grid-column: 1 } ' +
    '.t { margin-right: 16px }</style>',
  '<div class=pool><div class=lane><h4>One</h4><div class="card t" id=a style="grid-column: 3">A</div></div>' +
    '<div class=lane><h4>Two</h4><div class="card t" id=m style="grid-column: 2">M</div></div>' +
    '<div class=lane><h4>Three</h4><div class="card t" id=b style="grid-column: 3">B</div></div></div>',
].join('\n');
// The pool's lanes in a wrapper that draws nothing (a subgrid of the board's columns), its frame
// a backdrop in the same cells, and an outside party's bar above it.
const WRAPPED_POOL = [
  '<style>.board { display: grid; grid-template-columns: 90px 1fr 1fr; grid-template-rows: auto 60px auto } ' +
    '.bar { grid-row: 1; grid-column: 1 / -1; height: 40px; border: 1px solid var(--line) } ' +
    '.frame { grid-column: 1 / -1; grid-row: 3; border: 1px solid var(--line) } ' +
    '.lanes { grid-column: 1 / -1; grid-row: 3; display: grid; grid-template-columns: subgrid } ' +
    '.lane { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; ' +
    'padding: 36px 0; border-bottom: 1px solid var(--line) } .lane > h4 { grid-column: 1 } .t { margin-right: 16px }</style>',
  '<div class=board><div class=bar id=c>Customer</div><div class=frame></div><div class=lanes>' +
    '<div class=lane><h4>One</h4><div class="card t" id=a style="grid-column: 2">A</div></div>' +
    '<div class=lane><h4>Two</h4><div class="card t" id=b style="grid-column: 3">B</div></div>' +
    '<div class=lane><h4>Three</h4><div class="card t" id=m style="grid-column: 2">M</div></div></div></div>',
].join('\n');
// A task over a wider bar (an outside party), a request and its reply between them.
const REQUEST_REPLY = [
  '<style>.g { display: grid; grid-template-columns: 1fr 1fr 1fr; row-gap: 90px; justify-items: center } ' +
    '.bar { grid-column: 1 / 3; justify-self: stretch; height: 40px; border: 1px solid var(--line) }</style>',
  '<div class=g><div class=card id=a style="grid-column: 1">Credit</div>' +
    '<div class=card id=x style="grid-column: 3">Other</div><div class=bar id=bur>Bureau</div></div>',
].join('\n');
// Three boxes in a column on the left, and a tall one on the right beside all three.
const THREE_AND_TALL = [
  '<style>.g { display: grid; grid-template-columns: 160px 1fr 160px; gap: 30px 120px } ' +
    '.tall { grid-column: 3; grid-row: 1 / span 3 }</style>',
  '<div class=g><div class=card id=a style="grid-row: 1">A</div><div class=card id=b style="grid-row: 2">B</div>' +
    '<div class=card id=c style="grid-row: 3">C</div><div class="card tall" id=t>T</div></div>',
].join('\n');
const APART =
  '<style>.r { display: flex; gap: 200px; padding-bottom: 120px }</style>' +
  '<div class=r><div class=card id=a>A</div><div class=card id=b>B</div></div>';

// A lane's background, laid in the same grid cells, does not wall in the tasks on it.
async function checkLaneBackground(dir, out) {
  const svg = await renderedSvg(dir, out, pageDiagram(LANE_BACKGROUND, "connect('a', 'b')"));
  check(corners(edgePath(svg, 'a->b')) === 0, 'the line from a to b bends round the lane background');
}

// A line between two lanes runs straight over the lane between them, not round the pool.
async function checkAcrossLanes() {
  const lanes = folder('page-lanes');
  const svg = await renderedSvg(lanes, path.join(lanes, 'out'), pageDiagram(POOL, "connect('a', 'b')"));
  check(corners(edgePath(svg, 'a->b')) === 0, 'the line from lane One to lane Three goes round lane Two');
}

// A message flow from an outside party's bar to a task in the second lane runs straight over the
// first lane, though the lanes sit in a wrapper that draws nothing, not round the pool.
async function checkAcrossWrappedLanes(dir, out) {
  const svg = await renderedSvg(dir, out, pageDiagram(WRAPPED_POOL, "connect('c', 'b', { dashed: true })"), [
    '--recompute',
  ]);
  check(corners(edgePath(svg, 'c->b')) === 0, `the message flow goes round the pool: ${edgePath(svg, 'c->b')}`);
}

// A request and its reply between a task and a wider bar run straight, side by side, though each
// side would spread them along its own length.
async function checkRequestReply(dir, out) {
  const script =
    "connect('a', 'bur', { label: 'request', dashed: true }); connect('bur', 'a', { label: 'report', dashed: true })";
  const svg = await renderedSvg(dir, out, pageDiagram(REQUEST_REPLY, script), ['--recompute']);
  for (const key of ['a->bur', 'bur->a'])
    check(corners(edgePath(svg, key)) === 0, `the line ${key} steps: ${edgePath(svg, key)}`);
}

// A section's name over a rule across the page: the line between the items above and below
// crosses the rule straight; only the name's words block it.
async function checkSectionRule(dir, out) {
  const page =
    '<style>.s { display: grid; justify-items: center; row-gap: 40px; width: 600px } ' +
    '.zone { justify-self: stretch; border-bottom: 1px solid var(--rule); padding-bottom: 6px }</style>' +
    '<div class=s><div class=card id=a>A</div><div class=zone>Section</div><div class=card id=b>B</div></div>';
  const svg = await renderedSvg(dir, out, pageDiagram(page, "connect('a', 'b')"), ['--recompute']);
  check(
    corners(edgePath(svg, 'a->b')) === 0,
    `the line from a to b goes round the section rule: ${edgePath(svg, 'a->b')}`,
  );
}

// A waypoint in line with the stops before and after it is a corner: the line turns on it,
// rather than stepping beside it. A script's line icon takes the theme's ink.
async function checkCornerVia(dir, out) {
  const page =
    '<style>.g { display: grid; grid-template-columns: 160px 160px; gap: 90px 120px }</style>' +
    '<div class=g><div class=card id=a>A</div><div></div><div></div><div class=card id=b>B</div></div>';
  const script =
    "const p = pt(el('a').center.x, el('b').center.y); connect('a', 'b', { via: [p] }); icon(el('a').right.right(40), 'lock')";
  const svg = await renderedSvg(dir, out, pageDiagram(page, script), ['--recompute']);
  const inLine = (p, q, r) =>
    (Math.abs(p.x - q.x) < 0.5 && Math.abs(q.x - r.x) < 0.5) ||
    (Math.abs(p.y - q.y) < 0.5 && Math.abs(q.y - r.y) < 0.5);
  const all = pointsOf(edgePath(svg, 'a->b')),
    file = path.join(out, 'diagram.svg');
  const points = all.filter((point, k) => k === 0 || k === all.length - 1 || !inLine(all[k - 1], point, all[k + 1]));
  const a = nodeRect(file, 'a'),
    b = nodeRect(file, 'b'),
    x = a[0] + a[2] / 2,
    y = b[1] + b[3] / 2;
  check(
    points.length === 3 && Math.abs(points[1].x - x) <= 1 && Math.abs(points[1].y - y) <= 1,
    `the line turns at ${JSON.stringify(points[1])}, not on the waypoint (${x}, ${y}): ${JSON.stringify(points)}`,
  );
  check(/href="#pg-g-lock"[^>]*style="color: var\(--ink\)"/.test(svg), 'the script icon is not in the theme ink');
}

// Of two lines on one side, the one whose other end lies straight across meets it there, even
// though the other cannot run straight: it turns beside it instead of both stepping.
async function checkPinnedStraight(dir, out) {
  const page =
    '<style>.g { display: grid; grid-template-columns: 160px 160px; gap: 40px 120px; align-items: center } .s { height: 120px }</style>' +
    '<div class=g><div></div><div class=card id=up>Up</div><div class="card s" id=s>S</div><div class=card id=across>Across</div></div>';
  const script = "connect('s', 'up', { out: 'right' }); connect('s', 'across')";
  const svg = await renderedSvg(dir, out, pageDiagram(page, script), ['--recompute']);
  check(corners(edgePath(svg, 's->across')) === 0, `the line from s to across steps: ${edgePath(svg, 's->across')}`);
}

// An item that no line, no line to a group holding it, no badge and no drawn arrow reaches is
// reported; one inside a group a line reaches, and one a badge names, are not.
async function checkLoneItem(dir, out) {
  const page =
    '<style>.g { display: grid; grid-template-columns: repeat(3, 160px); gap: 60px }</style><div class=g>' +
    '<div class=figure id=a><icon name=kv></icon><span class=badges><span class=badge><icon name=sql></icon></span></span>A</div>' +
    '<div class=figure id=b><icon name=kv></icon>B</div><div class=figure id=c><icon name=kv></icon>C</div>' +
    '<div class=group id=box><h4>Box</h4><div class=figure id=inside><icon name=aks></icon>Inside</div></div>' +
    '<div class=figure id=used><icon name=sql></icon>Used</div><div class=figure id=alone><icon name=redis></icon>Alone</div></div>';
  const result = await render(
    write(dir, pageDiagram(page, "connect('a', 'b'); connect('b', 'c'); connect('c', 'box')")),
    out,
  );
  checkSucceeded(result);
  check(/item-alone: item=alone/.test(result.text), `no item-alone for the lone item: ${result.text.slice(-400)}`);
  check(!/item=(inside|used|a|b|c)\b/.test(result.text), `item-alone for a reached item: ${result.text.slice(-400)}`);
}

// Lines that share a side and face their other ends across it meet it straight across from
// them: three lines into t's left side, each at its box's middle, with no bend.
async function checkSharedSide(dir, out) {
  const script = "connect('a', 't'); connect('b', 't'); connect('c', 't')";
  const svg = await renderedSvg(dir, out, pageDiagram(THREE_AND_TALL, script));
  const file = path.join(out, 'diagram.svg');
  const ends = ['a', 'b', 'c'].map((from) => pointsOf(edgePath(svg, `${from}->t`)).at(-1).y);
  const want = ['a', 'b', 'c'].map((from) => {
    const box = nodeRect(file, from);
    return box[1] + box[3] / 2;
  });
  const bent = ['a', 'b', 'c'].filter((from) => corners(edgePath(svg, `${from}->t`)) > 0);
  check(
    ends.every((y, i) => Math.abs(y - want[i]) < 1.5) && !bent.length,
    `lines into t at ` + `${ends.map(Math.round)}, not straight across from a, b and c (${want.map(Math.round)})`,
  );
}

// Lines whose other ends do not lie across from the side split it evenly: two lines from
// boxes below t into its left side at a third and two thirds of its height, in order.
async function checkSpreadSide(dir, out) {
  const page =
    '<style>.g { display: grid; grid-template-columns: 160px 160px 160px; gap: 80px 60px } ' +
    '.t { grid-column: 3; grid-row: 1; height: 120px }</style><div class=g><div class="card t" id=t>T</div>' +
    '<div class=card id=a style="grid-row: 2; grid-column: 1">A</div>' +
    '<div class=card id=b style="grid-row: 2; grid-column: 2">B</div></div>';
  const script = "connect('a', 't', { in: 'left' }); connect('b', 't', { in: 'left' })";
  const svg = await renderedSvg(dir, out, pageDiagram(page, script));
  const tall = nodeRect(path.join(out, 'diagram.svg'), 't');
  const ends = ['a', 'b'].map((from) => pointsOf(edgePath(svg, `${from}->t`)).at(-1).y).sort((x, y) => x - y);
  const want = [1, 2].map((third) => tall[1] + (tall[3] * third) / 3);
  check(
    ends.every((y, i) => Math.abs(y - want[i]) < 1.5),
    `lines into t at ${ends.map(Math.round)}, ` + `not at a third and two thirds (${want.map(Math.round)})`,
  );
}

// A via line passes through its waypoint, far below the straight path.
async function checkVia(dir, out) {
  const script = "connect('a', 'b', { via: [mid(el('a').bottom, el('b').bottom).down(80)] })";
  const svg = await renderedSvg(dir, out, pageDiagram(APART, script));
  const lowest = Math.max(...pointsOf(edgePath(svg, 'a->b')).map((point) => point.y));
  const box = readLayout(svg).nodes.a;
  check(
    Math.abs(lowest - (box[1] + box[3] + 80)) <= 1.5,
    `the via line's lowest point is ${lowest}, expected ${box[1] + box[3] + 80}`,
  );
}

const CROSSING =
  '<style>.g { display: grid; grid-template-columns: 140px 140px; gap: 26px 110px }</style>' +
  '<div class=g><div class=card id=y style="grid-column: 2; grid-row: 1">Y</div>' +
  '<div class=card id=one style="grid-column: 1; grid-row: 2">One</div>' +
  '<div class=card id=two style="grid-column: 2; grid-row: 2">Two</div>' +
  '<div class=card id=x style="grid-column: 1; grid-row: 3">X</div></div>';

// Two lines that cross: one of them jumps the other, with one arc.
async function checkHop(dir, out) {
  const svg = await renderedSvg(dir, out, pageDiagram(CROSSING, "connect('one', 'two'); connect('x', 'y')"));
  const arcs = ['one->two', 'x->y'].map((key) => (edgePath(svg, key).match(/ A/g) || []).length);
  check(arcs[0] + arcs[1] === 1, `expected one hop at the crossing, got ${arcs.join(' and ')}`);
}

const TALL_GAP =
  '<style>.c { display: grid; justify-items: start; row-gap: 420px } .c .card { width: 320px }</style>' +
  '<div class=c><div class=card id=a>A</div><div class=card id=b>B</div></div>';

// The y of the line label whose text is given.
const labelY = (svg, text) =>
  Number(svg.match(new RegExp(`<text[^>]*class="g-edge"[^>]*y="([\\d.]+)"[^>]*>${text}<`))[1]);

// A label near one end of a long line sits by that end, not at the line's middle; a bad end is reported.
async function checkLabelNear(dir, out) {
  const svg = await renderedSvg(
    dir,
    out,
    pageDiagram(
      TALL_GAP,
      "connect('a', 'b', { label: 'by the end', near: 'to' }); connect('a', 'b', { label: 'by the start', near: 'from' })",
    ),
  );
  const file = path.join(out, 'diagram.svg'),
    top = nodeRect(file, 'a'),
    bottom = nodeRect(file, 'b');
  const [start, end] = [labelY(svg, 'by the start'), labelY(svg, 'by the end')];
  check(
    start < top[1] + top[3] + 60 && end > bottom[1] - 60,
    `labels near their ends at y=${start} and y=${end}, between ${top[1] + top[3]} and ${bottom[1]}`,
  );
  const bad = await render(write(dir, pageDiagram(TALL_GAP, "connect('a', 'b', { label: 'x', near: 'middle' })")), out);
  checkReported(bad, /bad-option: option=near value=middle/, 'bad-option for near');
}

const ROW =
  '<style>.r { display: flex; justify-content: space-between; align-items: center }</style>' +
  '<div class=r><div class=card id=a>A</div><div class=card id=b>B</div></div>';

// A waypoint near one end (a crossing marked on a boundary): the label goes on the long leg,
// clear of the mark drawn at the waypoint.
async function checkViaLabel(dir, out) {
  const svg = await renderedSvg(
    dir,
    out,
    pageDiagram(
      ROW,
      "const door = el('b').left.left(40); " +
        "connect('a', 'b', { via: [door], label: 'crossing' }); shape('circle', door, { size: 12 })",
    ),
  );
  const door = nodeRect(path.join(out, 'diagram.svg'), 'b')[0] - 40;
  const x = Number(svg.match(/<text[^>]*class="g-edge"[^>]*x="([\d.]+)"[^>]*>crossing</)[1]);
  check(x < door - 50, `the label starts at x=${x}, by the mark at x=${door}`);
}

const FRAMED =
  '<style>.r { display: flex; gap: 70px; align-items: center }</style>' +
  '<div class=r><div class="group vnet" id=net><h4>vnet</h4><div class=figure id=pe><icon name="private endpoint"></icon>Endpoint</div></div>' +
  '<div class=figure id=db><icon name=sql></icon>Database</div></div>';

// A waypoint on a group's border, closer to the line's start than its first run: the line passes
// straight through it, with no loop back.
async function checkViaThrough(dir, out) {
  const svg = await renderedSvg(
    dir,
    out,
    pageDiagram(FRAMED, "connect('pe', 'db', { via: [pt(el('net').right.x, el('pe').center.y)] })"),
    ['--recompute'],
  );
  const points = pointsOf(edgePath(svg, 'pe->db'));
  check(points.length === 2, `the line through the waypoint has ${points.length} points: ${JSON.stringify(points)}`);
}

const ZONE =
  '<style>.z { display: grid; grid-template-columns: 1fr 1fr; row-gap: 40px; width: 600px }</style>' +
  '<div class=z><div class="group vnet col-span-2 grid grid-cols-2 pb-[24px]" id=net><h4 class=col-span-full>vnet</h4>' +
  '<div class="figure justify-self-center" id=gw><icon name="app gateway"></icon>Gateway</div>' +
  '<div class="figure justify-self-center" id=api><icon name=aks></icon>API</div></div>' +
  '<div class="figure justify-self-center" id=db><icon name=sql></icon>Database</div></div>';

// A mark on a waypoint on a group's border: the line crosses the border square on, straight
// through the whole mark, rather than turning under it, so it does not look broken.
async function checkThroughMark(dir, out) {
  const script =
    "const p = pt(el('db').center.x, el('net').bottom.y); connect('api', 'db', { via: [p] }); " +
    "shape('circle', p, { size: 28, fill: 'var(--bg)' })";
  const svg = await renderedSvg(dir, out, pageDiagram(ZONE, script, 'width=700'), ['--recompute']);
  const points = pointsOf(edgePath(svg, 'api->db')),
    file = path.join(out, 'diagram.svg');
  const db = nodeRect(file, 'db'),
    x = db[0] + db[2] / 2,
    net = nodeRect(file, 'net'),
    y = net[1] + net[3];
  const under = points.filter((point) => Math.abs(point.x - x) > 0.5 && Math.abs(point.y - y) < 15);
  check(!under.length, `the line turns under the mark: ${JSON.stringify(points)}`);
  // ...and turns close beside it, not an end length out, where it would take its label's room.
  const turn = points.filter((point) => Math.abs(point.x - x) < 0.5 && point.y < y).map((point) => point.y);
  check(
    turn.length && y - Math.min(...turn) <= 26,
    `the line turns ${y - Math.min(...turn)}px above the border: ${JSON.stringify(points)}`,
  );
}

// A network a fresh agent drew (tools/test/fixtures/crossing.html): a private endpoint marked on
// the spoke's edge, the line to it labelled. The line turns close beside the mark, not an end
// length out, where it took its label's room and pushed the label onto a name; and what still
// reads wrong in it is reported.
async function checkMarkedCrossing(dir, out) {
  const source = fs.readFileSync(path.join(root, 'tools/test/fixtures/crossing.html'), 'utf8');
  const result = await render(write(dir, source), out, ['--recompute']);
  check(!/label-crowded/.test(result.text), `the marked crossing crowds a label: ${result.text.slice(-400)}`);
  // The same figure's flaw a reader sees, reported: a private endpoint's mark that leaves the
  // arrowhead into Azure SQL a few pixels of line.
  check(
    /mark-near-end: line=aks->sql end=head/.test(result.text),
    `no mark-near-end for aks->sql: ${result.text.slice(-400)}`,
  );
  // "product data" and "publishes" each have a spot nearer their own line than the next one,
  // and take it: no label reads as another line's.
  check(!/label-ambiguous/.test(result.text), `a label reads as another line's: ${result.text.slice(-400)}`);
}

// Three lines between the same two boxes leave the middle one's label no spot that is its own
// line's alone: it is reported.
async function checkLabelBetweenLines(dir, out) {
  const row =
    '<style>.r { display: flex; gap: 160px; align-items: center }</style>' +
    '<div class=r><div class=card id=a>A</div><div class=card id=b>B</div></div>';
  const script = "for (const label of ['reads', 'writes', 'audits']) connect('a', 'b', { label })";
  const result = await render(write(dir, pageDiagram(row, script)), out, ['--recompute']);
  checkReported(result, /label-ambiguous: label=writes line=a->b#2 near=a->b/, 'label-ambiguous');
}

export async function pageRouting() {
  const dir = folder('page-routing');
  const out = path.join(dir, 'out');
  await checkLaneBackground(dir, out);
  await checkAcrossLanes();
  await checkAcrossWrappedLanes(dir, out);
  await checkRequestReply(dir, out);
  await checkSharedSide(dir, out);
  await checkSpreadSide(dir, out);
  await checkSectionRule(dir, out);
  await checkCornerVia(dir, out);
  await checkPinnedStraight(dir, out);
  await checkLoneItem(dir, out);
  await checkLabelNear(dir, out);
  await checkVia(dir, out);
  await checkViaLabel(dir, out);
  await checkViaThrough(dir, out);
  await checkThroughMark(dir, out);
  await checkMarkedCrossing(dir, out);
  await checkLabelBetweenLines(dir, out);
  await checkHop(dir, out);
}

// The lines given end on one shared stretch, at least 30 px long, under one "copy" label: at one
// point, each arriving the same way, so the shortest last segment is the stretch they share.
function checkMerged(svg, keys) {
  const lasts = keys.map((key) => pointsOf(edgePath(svg, key)).slice(-2));
  const described = lasts.map((pair) => pair.map((point) => `${point.x},${point.y}`).join(' '));
  const ends = new Set(lasts.map(([, end]) => `${end.x},${end.y}`));
  const ways = new Set(lasts.map(([start, end]) => `${Math.sign(end.x - start.x)},${Math.sign(end.y - start.y)}`));
  check(ends.size === 1 && ways.size === 1, `the lines end apart: ${described.join(' | ')}`);
  const shared = Math.min(...lasts.map(([start, end]) => Math.hypot(end.x - start.x, end.y - start.y)));
  check(shared >= 30, `the shared end is ${shared} px long`);
  const pieces = svg.split('>copy</text>').length;
  check(pieces === 2, `${pieces - 1} copy labels`);
}

// Lines into one box with the same label merge into one trunk, written in one statement or
// not, and end on one long straight stretch with one label; unlabelled ones stay apart.
export async function bundles() {
  const dataDir = folder('bundles-data');
  const source = twoGroups({ line: '["a1", "b1", "copy"], ["a2", "b1", "copy"]' });
  checkMerged(await renderedSvg(dataDir, path.join(dataDir, 'out'), source, ['--recompute']), ['a1->b1', 'a2->b1']);
  const pageDir = folder('bundles-page');
  const script = "for (const k of ['a', 'b', 'c']) connect(k, 't', { label: 'copy' })";
  const svg = await renderedSvg(pageDir, path.join(pageDir, 'out'), pageDiagram(THREE_AND_TALL, script));
  checkMerged(svg, ['a->t', 'b->t', 'c->t']);
}
