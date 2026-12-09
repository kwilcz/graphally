// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What a page reports, and connections as data: problems, nudges and edits.
import fs from 'node:fs';
import path from 'node:path';
import { readLayout } from '../../skills/graphally/scripts/lib/snapshot.mjs';
import { applyEdits, readLines } from '../../skills/graphally/scripts/lib/edits.mjs';
import {
  CARD_A,
  check,
  checkReported,
  checkSucceeded,
  folder,
  nodeRect,
  pageDiagram,
  render,
  svgOf,
  tail,
  write,
} from './helpers.mjs';

const OVERFLOWS =
  '<div class=group style="position: relative; width: 200px"><h4>G</h4>' +
  '<div class=node id=big style="width: 260px">Too wide</div>' +
  '<b id=badge style="position: absolute; top: -8px; left: -8px; width: 16px; height: 16px; ' +
  'background: var(--woad)"></b>' +
  '</div><div style="width: 100px"><div class=card id=free style="width: 160px">Free</div></div>';
const CLOSE =
  '<style>.r { display: flex; gap: 14px }</style>' +
  '<div class=r><div class=card id=a>A</div><div class=card id=b>B</div></div>';
const NARROW_GAP = [
  '<style>.g { display: grid; grid-template-columns: 1fr 1fr; gap: 60px 16px } ' +
    '.top { grid-column: 1 / -1; justify-self: center; width: 160px } .h { height: 60px }</style>',
  '<div class=g><div class="card top" id=a>A</div><div class="card h" id=x>X</div><div class="card h" id=y>Y</div>' +
    '<div class=card id=b>B</div><div class=card id=c>C</div></div>',
].join('\n');
const THROUGH_GAP =
  "const gap = mid(el('x').right, el('y').left); " +
  "connect('a', 'b', { via: [gap] }); connect('a', 'c', { via: [gap] })";
const BPMN_FRAGMENT = [
  '<style>.p { display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: 110px 110px; ' +
    'gap: 0 50px; align-items: center; justify-items: center }</style>',
  '<div class=p><i shape=start id=s style="grid-area: 1 / 1"></i>' +
    '<div shape=task id=t1 style="grid-area: 1 / 2">Submit</div>' +
    '<div shape=task id=t2 style="grid-area: 2 / 2">Validate</div>',
  '<i shape="gateway exclusive" id=g style="grid-area: 2 / 3"></i>' +
    '<div shape="task loop" id=t3 style="grid-area: 1 / 4">Correct</div>' +
    '<i shape=end id=e style="grid-area: 2 / 4"></i></div>',
].join('\n');
const BPMN_FLOWS =
  "connect('s', 't1'); connect('t1', 't2'); connect('t2', 'g'); " +
  "connect('g', 't3', { label: 'invalid' }); connect('g', 'e', { label: 'valid' }); " +
  "connect('t3', 't1', { label: 'resubmit' })";

// A node wider than its group is a warning, and the render passes. A badge placed on the
// group's corner with position: absolute is meant, and so is the overflow of a plain wrapper.
async function checkBoxOverflow(dir, out) {
  const wide = await render(write(dir, pageDiagram(OVERFLOWS)), out);
  const oneWarning =
    /ok, 1 warning:/.test(wide.text) && /warning: box-overflow: box=big in=div\.group by=right \d+px/.test(wide.text);
  check(
    wide.code === 0 && oneWarning && !/badge|free/.test(wide.text),
    `expected one box-overflow warning, for big: ${tail(wide.text)}`,
  );
}

// A label longer than the gap its line runs through: the engine widens the gap of the flex or
// grid container that holds the two boxes, across or down, and on a page too narrow for the
// wider row the page too; a note says what it widened and the render passes. A label with room
// changes nothing. Boxes placed with position: absolute have no gap to widen: the problem stays.
// Two groups side by side with their rows level keep them level: the gap of both widens for a
// label in one. Where the other's rows are spaced by margins, a wider gap in the one would put
// the connected boxes out of line, so the page is left as written and the problem stays.
const LONG_LABEL = "connect('a', 'b', { label: 'a label far too long for this gap' })";
const STACKED = CLOSE.replace('gap: 14px', 'flex-direction: column; align-items: start; gap: 10px');
const FIXED = CLOSE.replace('gap: 14px', 'gap: 14px } .card { flex: none; width: 150px');
const PLACED =
  '<style>.r { position: relative; height: 80px } .card { position: absolute; top: 10px; width: 120px } ' +
  '#b { left: 150px }</style><div class=r><div class=card id=a>A</div><div class=card id=b>B</div></div>';
const TWO_GROUPS =
  '<style>.two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 24px } ' +
  '.b { display: block } .b > .node { margin-top: 18px }</style><div class=two>' +
  '<div class=group><h4>Left</h4><div class=node id=a>Orders</div><div class=node id=c>Billing</div></div>' +
  '<div class="group SPACED"><h4>Right</h4><div class=node id=b>Ledger</div><div class=node id=d>Audit</div></div></div>';
const ACROSS_AND_DOWN =
  "connect('a', 'b'); connect('c', 'd'); connect('a', 'c', { label: 'charges the customer card' })";
async function checkRowsInLine(dir, out) {
  const level = await render(write(dir, pageDiagram(TWO_GROUPS.replace(' SPACED', ''), ACROSS_AND_DOWN)), out);
  const both =
    /note: row gap of div\.group "Left" \(and of 1 in line with it\) widened from 18px to \d+px \(2 gaps, \d+px in all\), for the label/;
  check(
    level.code === 0 && both.test(level.text) && !/warning/.test(level.text),
    `expected both groups' gaps widened, their rows level: ${tail(level.text)}`,
  );
  const spaced = await render(write(dir, pageDiagram(TWO_GROUPS.replace('SPACED', 'b'), ACROSS_AND_DOWN)), out);
  checkReported(spaced, /label-crowded: edge=a -> c/, 'label-crowded');
  check(!/note:|off-centre/.test(spaced.text), `rows put out of line for a label: ${tail(spaced.text)}`);
}

async function checkLabelRoom(dir, out) {
  const file = path.join(out, 'diagram.svg');
  const row = await render(write(dir, pageDiagram(CLOSE, LONG_LABEL)), out);
  const rowNote = /note: column gap of div\.r widened from 14px to \d+px, for the label "a label far too long/;
  check(
    row.code === 0 && rowNote.test(row.text) && !/label-crowded|warning/.test(row.text),
    `expected the row's gap widened for its label: ${tail(row.text)}`,
  );
  const [a, b] = ['a', 'b'].map((id) => nodeRect(file, id));
  check(b[0] - a[0] - a[2] >= 170, `the label got ${b[0] - a[0] - a[2]}px between a and b`);
  const column = await render(write(dir, pageDiagram(STACKED, "connect('a', 'b', { label: 'reads' })")), out);
  check(
    column.code === 0 && /note: row gap of div\.r widened from 10px to \d+px, for the label "reads"/.test(column.text),
    `expected the column's gap widened for its label: ${tail(column.text)}`,
  );
  const narrow = await render(write(dir, pageDiagram(FIXED, LONG_LABEL, 'width=360')), out);
  check(
    narrow.code === 0 &&
      /note: page widened to \d+px/.test(narrow.text) &&
      /note: column gap of div\.r/.test(narrow.text),
    `expected the page widened with the gap: ${tail(narrow.text)}`,
  );
  const roomy = pageDiagram(CLOSE.replace('14px', '90px'), "connect('a', 'b', { label: 'calls' })");
  const fine = await render(write(dir, roomy), out);
  check(fine.code === 0 && !/note:/.test(fine.text), `a label with room gets a note: ${tail(fine.text)}`);
  const placed = await render(write(dir, pageDiagram(PLACED, LONG_LABEL)), out);
  checkReported(placed, /label-crowded: edge=a -> b/, 'label-crowded');
  check(!/note:/.test(placed.text), `placed boxes get a note: ${tail(placed.text)}`);
  await checkRowsInLine(dir, out);
}

// Content wider than the page: the page is laid out again as wide as the content needs, more
// than once for content that moves with the page (a drawing beside a centred box), and a note
// says so. Content that reaches past the page at any width (a negative margin) is reported.
async function checkPageWidth(dir, out) {
  const tooWide = pageDiagram('<div style="width: 900px" class=card>wide</div>', '', 'width=600');
  const wide = await render(write(dir, tooWide), out);
  check(
    wide.code === 0 && /ok\n  note: page widened to 948px \(the content is wider than width=600\)/.test(wide.text),
    `expected the page widened to 948px: ${tail(wide.text)}`,
  );
  check(/viewBox="0 0 948 /.test(svgOf(out)), 'the figure of the widened page is not 948 wide');
  const beside = pageDiagram(
    '<div style="display: flex; justify-content: center"><div class=card id=a style="width: 300px">A</div></div>',
    "text(el('a').right.right(200), 'a note drawn beside the card', { anchor: 'start' })",
    'width=600',
  );
  const moved = await render(write(dir, beside), out);
  check(
    moved.code === 0 && /note: page widened to \d+px/.test(moved.text) && !/page-overflow|text-cut/.test(moved.text),
    `expected the page widened for the drawing: ${tail(moved.text)}`,
  );
  const hung = pageDiagram('<div class=card style="margin-right: -80px">hangs out</div>', '', 'width=600');
  const reported = await render(write(dir, hung), out);
  checkReported(reported, /page-overflow: width=600 content=680/, 'page-overflow');
  check(!/note:/.test(reported.text), `a page that cannot hold its content gets a note: ${tail(reported.text)}`);
}

// A page laid out again, wider, is read afresh: its icons' symbols and an unknown icon, the
// animation of its CSS, and what its plain script added, an icon with a utility class, are all in
// the figure; what the script threw and the class it misspelt are reported, on a page laid out
// once too.
const WIDENED = [
  '<style>@keyframes pulse { from { opacity: 0.4 } to { opacity: 1 } } .beat { animation: pulse 1s infinite }</style>',
  '<div class="flex gap-6" id=row>',
  '<div class="node beat" id=a><icon name="ph:database-duotone" size=32></icon>Database server here</div>',
  '<div class=node id=b><icon name="ph:queue-duotone" size=32></icon>Queue with a long name</div>',
  '<div class=node id=c><icon name="ph:nonexistent-thing" size=32></icon>Worker process box</div>',
  '</div>',
  '<script>',
  "document.querySelector('#row').insertAdjacentHTML('beforeend', '<icon id=late class=\"bg-nonsense-7\" name=\"ph:gear-duotone\"></icon>');",
  "document.querySelector('#nope').textContent = 'x';",
  '</script>',
].join('\n');
async function checkWidenedPage(dir, out) {
  for (const width of [300, 1200]) {
    const result = await render(write(dir, `<diagram width=${width}>\n${WIDENED}\n</diagram>\n`), out);
    const svg = svgOf(out),
      symbols = [...svg.matchAll(/<symbol id="pg-(ph-[\w-]+)"/g)].map((match) => match[1]).sort();
    check(width > 1000 || /note: page widened/.test(result.text), `the page was not widened: ${tail(result.text)}`);
    check(
      symbols.join() === 'ph-database-duotone,ph-gear-duotone,ph-queue-duotone',
      `width=${width}: the figure's symbols are ${symbols.join() || 'none'}`,
    );
    for (const [pattern, what] of [
      [/unknown-icon: icon=ph:nonexistent-thing/, 'the unknown icon'],
      [/unknown-utility: class=bg-nonsense-7/, "the script's unknown class"],
      [/script-error: message=Cannot set properties of null/, "the script's error"],
    ]) {
      checkReported(result, pattern, `width=${width}: ${what}`);
    }
    check(/<g data-anim="0"/.test(svg) && /@keyframes pg-k0/.test(svg), `width=${width}: the animation is gone`);
    check(/<g data-id="late"/.test(svg), `width=${width}: what the script added is not drawn`);
  }
}

// Two lines squeezed through one narrow gap share a stretch.
async function checkSharedGap(dir, out) {
  const result = await render(write(dir, pageDiagram(NARROW_GAP, THROUGH_GAP)), out);
  checkReported(result, /lines-overlap: a=a->b b=a->c/, 'lines-overlap');
}

// An arrowhead on a too-short end is reported; a BPMN fragment routes with full-length ends.
async function checkShortEnds(dir, out) {
  const shortArrow = pageDiagram(CARD_A, "arrow(el('a').bottom.down(20), el('a').bottom.down(28))");
  const short = await render(write(dir, shortArrow), out);
  checkReported(short, /short-end: line=a drawn line end=head/, 'short-end');
  const whole = await render(write(dir, pageDiagram(BPMN_FRAGMENT, BPMN_FLOWS)), out);
  checkSucceeded(whole);
  check(!/flow-missing/.test(whole.text), `a whole process reports a missing flow: ${tail(whole.text)}`);
  // The flow into the end event left out: a warning names it.
  const cut = BPMN_FLOWS.replace("connect('g', 'e', { label: 'valid' }); ", '');
  const open = await render(write(dir, pageDiagram(BPMN_FRAGMENT, cut)), out);
  check(
    open.code === 0 && /warning: flow-missing: step=e gap=no flow reaches it/.test(open.text),
    `expected a flow-missing warning for e: ${tail(open.text)}`,
  );
}

const HEADING_BETWEEN =
  '<style>.r { display: grid; grid-template-columns: 140px 140px; gap: 120px 200px } ' +
  'h3 { grid-column: 1 / -1; justify-self: center; margin: 0 }</style><div class=r>' +
  '<h3 id=note>A heading between the rows</h3><div class=card id=a>A</div><div class=card id=b>B</div></div>';
const THROUGH_HEADING = "connect('a', 'b', { via: [pt(mid(el('a').right, el('b').left).x, el('note').center.y)] })";

// A line forced through a heading, a drawn text past the page's left edge, and a task's label
// under its type's marker (where the author's padding takes the room back) are reported.
async function checkTextHits(dir, out) {
  const through = await render(write(dir, pageDiagram(HEADING_BETWEEN, THROUGH_HEADING)), out);
  checkReported(through, /line-through-text: line=a->b text="A heading between the rows"/, 'line-through-text');
  const cut = pageDiagram(CARD_A, "text(pt(10, 20), 'a label that runs off the left', { anchor: 'end' })");
  checkReported(await render(write(dir, cut), out), /text-cut: text="a label that runs off the left"/, 'text-cut');
  const task = (padding) => `<div shape="task user" id=t style="width: 130px${padding}">Review the claim</div>`;
  checkSucceeded(await render(write(dir, pageDiagram(task(''))), out));
  checkReported(
    await render(write(dir, pageDiagram(task('; padding: 8px 10px'))), out),
    /marker-overlap: box=t text="Review the claim"/,
    'marker-overlap',
  );
}

// Labels a page would shrink below 9px (a 1548-wide figure at the theme's 13px) are a warning that
// names the --text-size to set; at that size, or in a figure a page shows whole, nothing is said.
async function checkSmallText(dir, out) {
  const cards =
    '<div style="display: flex; gap: 40px"><div class=card>Orders API</div>' +
    '<div class=card style="width: 1200px">Customer records and order history</div></div>';
  const small = await render(write(dir, pageDiagram(cards, '', 'width=1548')), out);
  check(
    small.code === 0 && /warning: text-small: labels=13px width=1548 shown=7\.4px .*--text-size: 16px/.test(small.text),
    `expected a text-small warning naming --text-size: 16px: ${tail(small.text)}`,
  );
  const sized = pageDiagram(`<style>:root { --text-size: 16px }</style>${cards}`, '', 'width=1548');
  const narrow = pageDiagram('<div class=card>Orders API</div>');
  for (const fine of [sized, narrow]) {
    const result = await render(write(dir, fine), out);
    check(!/text-small/.test(result.text), `a legible figure reports small text: ${tail(result.text)}`);
  }
}

// A line between two items that nearly share a column meets them off their centres; items
// lined up, a fan of lines from one side of an item, a badge at an icon's corner, and a line
// that leaves a side it shares with another (so off its centre) for an item lined up with its
// own are not.
const COLUMN =
  '<style>.c { display: grid; grid-template-columns: 320px; row-gap: 80px; justify-items: center }' +
  '</style><div class=c><div class=figure id=top><icon name=browser></icon>Customers</div>' +
  '<div class=figure id=low style="SHIFT"><icon name="app gateway"></icon>Gateway</div></div>';
const FAN =
  '<style>.f { display: grid; grid-template-columns: 1fr 1fr; gap: 80px 40px }</style><div class=f>' +
  '<div class=card id=hub style="grid-column: 1 / -1">Hub</div><div class=card id=a>A</div>' +
  '<div class=card id=b>B</div></div>';
const SHARED_SIDE =
  '<style>.s { display: grid; grid-template-columns: 140px 140px; gap: 60px 120px }</style><div class=s>' +
  '<div></div><div class=card id=src>Source</div><div class=card id=a>A</div><div class=card id=b>B</div></div>';
async function checkOffCentre(dir, out) {
  const shifted = pageDiagram(COLUMN.replace('SHIFT', 'margin-left: 40px'), "connect('top', 'low')");
  const result = await render(write(dir, shifted), out);
  check(
    result.code === 0 && /warning: off-centre: line=top->low by=\d+px/.test(result.text),
    `expected an off-centre warning for top->low: ${tail(result.text)}`,
  );
  const aligned = pageDiagram(COLUMN.replace('SHIFT', ''), "connect('top', 'low')");
  const fan = pageDiagram(FAN, "connect('hub', 'a'); connect('hub', 'b')");
  const badged = pageDiagram(
    COLUMN.replace('SHIFT', '').replace(
      '<icon name="app gateway"></icon>',
      '<icon name="app gateway"></icon><span class=badges><span class=badge><icon name=kv></icon></span></span>',
    ),
    "connect('top', 'low')",
  );
  const shared = pageDiagram(SHARED_SIDE, "connect('src', 'a', { in: 'right' }); connect('a', 'b')");
  for (const fine of [aligned, fan, badged, shared]) {
    const lined = await render(write(dir, fine), out);
    check(lined.code === 0 && !/warning/.test(lined.text), `lined-up items report a warning: ${tail(lined.text)}`);
  }
}

const TITLED =
  '<style>.figure { width: 150px; align-self: center }</style>' +
  '<div class="group vnet gap-[40px]"><h4>vnet-hub</h4>' +
  '<div class="group subnet"><h4>AzureFirewallSubnet</h4><div class=figure id=fw><icon name=firewall></icon>Firewall</div></div>' +
  '<div class="group subnet"><h4 TITLE>GatewaySubnet for the hub <small>10.0.0.0/27</small></h4>' +
  '<div class=figure id=gw><icon name="vpn gateway"></icon>Gateway</div></div></div>';

// A title across the straight way between two lined-up items is named; below the items, it is not.
// BPMN styling: a line's label in its colour; a note joined to a flow; markers in --marker's
// colour, thicker in an enlarged gateway, and a throwing marker too light reported; a drawn
// path with nothing after its start reported, not a crash.
const STYLED = [
  '<style>.p { display: grid; grid-template-columns: repeat(4, auto); gap: 50px 70px; align-items: center; ' +
    'justify-items: center } .big { width: 66px; height: 66px } .amber { border-color: var(--amber) } ' +
    '.inked { border-color: var(--rust); --marker: var(--ink) }</style>',
  '<div class=p><div shape=task id=a>Review</div><i shape="gateway exclusive" class=big id=g></i>' +
    '<div shape=task id=b>Pay</div><i shape="end message" class=inked id=e1></i>' +
    '<div shape=annotation id=n style="grid-column: 2 / 4">Exactly £1,000 goes to payment</div>' +
    '<i shape="end message" class=amber id=e2></i></div>',
].join('\n');
const STYLED_LINES =
  "connect('a', 'g'); " +
  "connect('g', 'b', { label: 'up to £1,000', color: 'green', labelColor: true, id: 'cheap' }); " +
  "connect('b', 'e1'); connect('n', 'line:cheap', { dotted: true, arrow: false }); " +
  "connect('g', 'e2', { out: 'bottom', label: 'over', labelColor: 'rust' }); " +
  "draw.moveTo(pt(5, 5)).style({ head: 'arrow' })";

async function checkBpmnStyling(dir, out) {
  const result = await render(write(dir, pageDiagram(STYLED, STYLED_LINES, 'width=760')), out);
  check(result.code === 0, `the styled BPMN fragment did not render: ${tail(result.text)}`);
  check(
    /warning: marker-light: item=e2 contrast=3\.\d:1/.test(result.text) && !/marker-light: item=e1/.test(result.text),
    `expected marker-light for e2 only: ${tail(result.text)}`,
  );
  check(/warning: path-empty/.test(result.text), `expected path-empty: ${tail(result.text)}`);
  check(
    !/unknown-line|unroutable|off-centre: line=n/.test(result.text),
    `the note's line to a flow failed: ${tail(result.text)}`,
  );
  const svg = svgOf(out);
  check(/data-edge="n-&gt;line:cheap"/.test(svg), 'no line from the note to the flow');
  check(/style="fill: var\(--green\)[^"]*">up to £1,000</.test(svg), "the label does not take its line's colour");
  check(/style="fill: var\(--rust\)[^"]*">over</.test(svg), 'labelColor rust was not applied');
  // e1's envelope is filled with ink though its ring is rust; e2's takes its amber ring.
  check(
    /d="M2,3\.5 H14[^"]*" transform="[^"]*" style="fill: var\(--ink\); stroke: var\(--ink\)"/.test(svg),
    'the --marker colour did not reach the marker',
  );
  // The enlarged gateway's cross is drawn thicker than the 2.6px of a 44px gateway.
  const cross = /d="M3\.5,3\.5 L12\.5,12\.5[^"]*" transform="matrix\(([\d.]+) [^"]*"[^>]*stroke-width="([\d.]+)"/.exec(
    svg,
  );
  check(
    cross && Number(cross[1]) * Number(cross[2]) > 3,
    `the enlarged gateway's cross is not thicker: ${cross?.[1]} x ${cross?.[2]}`,
  );
}

// line and track: one line through points that turns by itself, with markers and leg labels; drawn
// lines through text and drawn text on text are reported; a turned text is measured turned.
const TRACKED =
  '<style>.m { display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: 90px 90px; ' +
  'justify-items: center; align-items: center } .m i { width: 0; height: 0 }</style>' +
  '<div class=m><i id=a class="row-[2] col-[1]"></i><i id=b class="row-[2] col-[2]"></i>' +
  '<i id=c class="row-[1] col-[3]"></i><i id=d class="row-[1] col-[4]"></i><i id=f class="row-[2] col-[4]"></i>' +
  '<div id=w class="row-[1] col-[1]">Words in the way</div></div>';
const TRACK_LINES =
  "const gate = 'mine'; " +
  "line(['a', { at: 'f', dir: 90 }], { labels: ['down'] }); " +
  "track(['a', 'b', { at: 'c', mark: 'diamond' }, 'd'], { labels: [null, 'climb', null] }); " +
  "track(['c', { at: 'f', icon: 'ph:bell', color: 'rust' }], { color: 'rust', width: 4, turn: 'step', stations: false, labels: ['fail'] }); " +
  "track([el('w').left.left(10), el('w').right.right(10)], { width: 2, stations: false }); " +
  "text(pt(8, 60), 'Turned near the edge', { rotate: -90, anchor: 'middle', baseline: 'middle' }); connect('a', 'd', { radius: 40, out: 'bottom', in: 'bottom' })";

async function checkTracks(dir, out) {
  const result = await render(write(dir, pageDiagram(TRACKED, TRACK_LINES, 'width=700')), out);
  check(result.code === 0, `the track figure did not render: ${tail(result.text)}`);
  check(
    /warning: line-through-text: line=a track text="Words in the way"/.test(result.text),
    `expected a drawn line through text: ${tail(result.text)}`,
  );
  check(!/text-cut/.test(result.text), `a turned text was measured unturned: ${tail(result.text)}`);
  const svg = svgOf(out);
  check(/ C[\d.]+,[\d.]+ [\d.]+,[\d.]+ [\d.]+,[\d.]+/.test(svg), 'the track did not bend between levels');
  check(/>climb</.test(svg) && />fail</.test(svg) && />down</.test(svg), 'the leg labels were not drawn');
  check(!/script-error/.test(result.text), `a script could not reuse a helper's name: ${tail(result.text)}`);
  // line to a point it reaches upright: a rounded corner (a quadratic), then an arrowhead.
  check(
    / Q[\d.]+,[\d.]+ [\d.]+,[\d.]+ L[\d.]+,[\d.]+"[^>]*marker-end/.test(svg),
    'the line did not turn a rounded corner into its arrow',
  );
  check(/stroke-linecap="round"/.test(svg), 'the track has no round caps');
  // The routed line's corners are rounded by its radius (a quadratic over 40px, not 6).
  check(/data-edge="a-&gt;d"/.test(svg), 'the routed line with a radius is missing');
}

// The one drawn line: an area behind the page, a line that swells, connections drawn directly
// through their via points (by script and as data), marked via points on a routed line, arrow and
// curve through via points, and a line through another line's label.
const UNIFIED =
  TRACKED.replace('Words in the way', 'Way') +
  '<script type="application/json">[{ "from": "b", "to": "d", "route": "direct", ' +
  '"via": [{ "at": "c.center", "mark": "diamond" }], "color": "green", "label": "data" }]</script>';
const UNIFIED_LINES =
  "area([pt(0, 0), pt(120, 0), pt(120, 80), pt(0, 80)], { radius: 10, fill: 'note' }); " +
  "line(['a', { at: 'b', width: 16 }, 'f'], { color: 'rust', widths: [2, 16, 4] }); " +
  "connect('a', 'c', { route: 'direct', via: [{ at: mid(el('a'), el('c')), mark: 'dot' }], color: 'teal' }); " +
  "connect('w', 'f', { via: [{ at: el('d').center.down(30), mark: 'ring' }] }); " +
  "arrow('a', 'd', { via: [el('b').center.down(40)], color: 'purple' }); " +
  "curve('c', 'f', { via: [el('d').center.left(30)], color: 'amber', label: 'bent' }); " +
  "track([el('b').center.up(70), el('f').center.up(70)], { width: 3, stations: false, labels: ['far'] }); " +
  "line([el('c').center.up(25), el('c').center.down(25)], { width: 1 }); " +
  "track([el('a').center.down(60), { at: el('f').center.down(60), mark: 'diamond', icon: 'ph:flask' }], " +
  "{ stations: false, labels: [{ text: 'early', along: 0.1 }], flow: true }); " +
  "line([el('a').center.down(30), el('b').center.down(30)], { width: 3, casing: 4, color: 'woad' })";

async function checkUnified(dir, out) {
  const result = await render(write(dir, pageDiagram(UNIFIED, UNIFIED_LINES, 'width=700')), out);
  check(result.code === 0, `the unified line figure did not render: ${tail(result.text)}`);
  const svg = svgOf(out);
  // The area lies behind the page: before the page's first text.
  const area = svg.indexOf('fill: var(--note)'),
    page = svg.indexOf('>Way<');
  check(area > 0 && area < page, 'the area is not behind the page');
  // The swelling line is a filled ribbon ending in an arrow's point.
  check(
    /<path d="M[^"]+ Z" style="fill: var\(--rust\); stroke: none"/.test(svg),
    'the swelling line is not a filled ribbon',
  );
  // Drawn connections are no routed edges; their via marks are drawn.
  check(!/data-edge="a-&gt;c"/.test(svg) && /stroke: var\(--teal\)/.test(svg), 'the direct connection was routed');
  check(/stroke: var\(--green\)/.test(svg) && />data</.test(svg), 'the direct connection given as data is missing');
  check(/data-edge="w-&gt;f"/.test(svg), 'the routed connection with a marked via point is missing');
  check((svg.match(/A[\d.]+,[\d.]+ 0 1 1/g) || []).length >= 4, 'the via points carry no markers');
  check(/stroke: var\(--purple\)/.test(svg) && />bent</.test(svg), 'arrow or curve through via points is missing');
  check(
    /warning: line-through-text: line=a drawn line text="far"/.test(result.text),
    `expected a drawn line through another line's label: ${tail(result.text)}`,
  );
  // A label a tenth of the way along its leg sits near the leg's start, not its middle.
  const early = /<text[^>]* x="([\d.]+)"[^>]*>early</.exec(svg);
  const a =
    /<path d="M([\d.]+),[\d.]+ [^"]* ([\d.]+),[\d.]+" style="fill: none; stroke: var\(--wire\)" stroke-width="6"/.exec(
      svg,
    );
  check(
    early && a && Number(early[1]) < Number(a[1]) + (Number(a[2]) - Number(a[1])) * 0.3,
    'the label is not a tenth of the way along its leg',
  );
  // An icon in a diamond; a drawn line that flows.
  check(/<use href="#[^"]*flask/.test(svg), 'the icon in the diamond is missing');
  check(/class="g-flow"/.test(svg) && /\.g-flow/.test(svg), 'the drawn line does not flow');
  // The casing stops short of the arrowhead: its end is left of the line's.
  const ends = [
    ...svg.matchAll(/<path d="M[\d.]+,([\d.]+) L([\d.]+),\1" style="fill: none; stroke: var\(--(bg|woad)\)"/g),
  ];
  const rim = ends.find((match) => match[3] === 'bg'),
    line = ends.find((match) => match[3] === 'woad' && match[1] === rim?.[1]);
  check(rim && line && Number(rim[2]) < Number(line[2]) - 9, 'the casing runs under the arrowhead');
}

async function checkDetour(dir, out) {
  const blocked = await render(
    write(dir, pageDiagram(TITLED.replace(' TITLE', ''), "connect('gw', 'fw')", 'width=420')),
    out,
  );
  check(
    /warning: detour: line=gw->fw title="GatewaySubnet/.test(blocked.text),
    `expected a detour warning: ${tail(blocked.text)}`,
  );
  const clear = await render(
    write(dir, pageDiagram(TITLED.replace(' TITLE', ' style="order: 9"'), "connect('gw', 'fw')", 'width=420')),
    out,
  );
  check(clear.code === 0 && !/warning/.test(clear.text), `a title below the items still warns: ${tail(clear.text)}`);
}

// A ring drawn as two arcs round a label is tested along its curve, not its chords; a ring
// through the label still warns. A text in place of connect's options is its label.
async function checkArcsAndLabels(dir, out) {
  const ring = (radius) => `const c = el('c').center;
draw.moveTo(pt(c.x + ${radius}, c.y)).arc(c, ${radius}, 0, 180);
draw.moveTo(pt(c.x - ${radius}, c.y)).arc(c, ${radius}, 180, 360);
connect('a', 'b', 'reads');`;
  const body =
    '<div class="flex gap-40 items-center"><div class=card id=a>A</div>' +
    '<div id=c class="w-24 text-center my-16">Shared core</div><div class=card id=b>B</div></div>';
  const clear = await render(write(dir, pageDiagram(body, ring(72), 'width=548')), out);
  check(!/line-through-text/.test(clear.text), `a ring clear of its label warns: ${tail(clear.text)}`);
  check(/>reads</.test(svgOf(out)), 'a text label given in place of the options is missing');
  const through = await render(write(dir, pageDiagram(body, ring(28), 'width=548')), out);
  check(
    /line-through-text: line=a drawn line text="Shared core"/.test(through.text),
    `a ring through its label does not warn: ${tail(through.text)}`,
  );
}

// --frames writes the moving figure at each time asked; a still figure gets a note instead.
async function checkFrames(dir, out) {
  const moving = await render(
    write(dir, pageDiagram(CARD_A, "animate('a', [{ rotate: 0 }, { rotate: 10 }], { duration: 1000 })")),
    out,
    ['--frames', '0,500'],
  );
  check(
    moving.code === 0 && ['0', '500'].every((ms) => fs.existsSync(path.join(out, `diagram-${ms}ms.png`))),
    `--frames wrote no frame of the moving figure: ${tail(moving.text)}`,
  );
  const still = await render(write(dir, pageDiagram(CARD_A)), out, ['--frames', '0']);
  check(
    /note: --frames: diagram has no motion/.test(still.text),
    `a still figure gets no note for --frames: ${tail(still.text)}`,
  );
}

export async function pageProblems() {
  const dir = folder('page-problems');
  const out = path.join(dir, 'out');
  const narrow = await render(write(dir, pageDiagram('<div class=card>A</div>', '', 'width=12px')), out);
  checkReported(narrow, /bad-attribute: attr=width value=12px/, 'bad-attribute for width');
  await checkBoxOverflow(dir, out);
  await checkLabelRoom(dir, out);
  await checkSharedGap(dir, out);
  await checkShortEnds(dir, out);
  await checkTextHits(dir, out);
  await checkSmallText(dir, out);
  await checkOffCentre(dir, out);
  await checkDetour(dir, out);
  await checkBpmnStyling(dir, out);
  await checkTracks(dir, out);
  await checkUnified(dir, out);
  await checkArcsAndLabels(dir, out);
  await checkFrames(dir, out);
  await checkPageWidth(dir, out);
  await checkWidenedPage(dir, out);
}

// Connections as data, nudge, edits, and lines that keep their sides across an edit.
const DATA = `<diagram width=760>
<style>.g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 60px 80px; align-items: center }</style>
<div class=g>
  <div class=card id=web>Web</div><div class=card id=api>API</div><div shape=cylinder id=db>DB</div>
  <div class=card id=queue nudge="0,20">Queue</div><div class=card id=worker>Worker</div>
</div>
<script type="application/json">
[
  { "from": "web", "to": "api", "label": "orders" },
  { "from": "api", "to": "db", "label": "writes" },
  ["api", "queue", "events"],
  ["queue", "worker"],
  { "from": "worker", "to": "db", "label": "updates" }
]
</script>
</diagram>
`;
const WORKER = '<div class=card id=worker>Worker</div>';
const DATA_EDITS = [
  { op: 'connect', from: 'worker', to: 'audit', label: 'records' },
  { op: 'line', key: 'web->api', set: { label: 'orders in' } },
  { op: 'move', id: 'queue', dx: 10, dy: 0 },
];

// Each routed line's sides, by its key.
function sidesOf(svg) {
  const lines = svg.matchAll(/data-edge="([^"]+)" data-sides="([^"]+)"/g);
  return Object.fromEntries([...lines].map((match) => [match[1].replace(/&gt;/g, '>'), match[2]]));
}

// Renders file into out and reads back its layout and each line's sides.
async function routed(file, out) {
  checkSucceeded(await render(file, out));
  const svg = svgOf(out);
  return { snapshot: readLayout(svg), sides: sidesOf(svg) };
}

function checkAsWritten({ snapshot, sides }) {
  check(Object.keys(sides).length === 5, `expected 5 routed connections, got ${Object.keys(sides).join(', ')}`);
  const keys = readLines(DATA)
    .map((line) => line.key)
    .join(' ');
  check(keys === 'web->api api->db api->queue queue->worker worker->db', 'connection keys');
  // nudge: queue sits 20px lower than worker's row would put it
  const { queue, worker } = snapshot.nodes;
  check(Math.abs(queue[1] - worker[1] - 20) <= 1, `queue nudge: ${queue} vs ${worker}`);
}

// edits: a new box and connection, a new label and a move, written into the source.
function editedData() {
  const result = applyEdits(DATA.replace(WORKER, `${WORKER}<div class=card id=audit>Audit</div>`), DATA_EDITS);
  check(!result.errors.length, `edits failed: ${JSON.stringify(result.errors)}`);
  const written =
    /id=queue nudge="10,20"/.test(result.source) &&
    /\{ "from": "worker", "to": "audit", "label": "records" \}/.test(result.source) &&
    /"label": "orders in"/.test(result.source);
  check(written, 'edits not in the source');
  return result.source;
}

// Everything the edits did not touch keeps its place and its sides.
function checkKept(before, after) {
  const moved = Object.keys(before.snapshot.nodes).filter(
    (key) =>
      key !== 'queue' && JSON.stringify(before.snapshot.nodes[key]) !== JSON.stringify(after.snapshot.nodes[key]),
  );
  check(!moved.length, `boxes moved by an unrelated edit: ${moved.join(', ')}`);
  const flipped = Object.keys(before.sides).filter(
    (key) => !key.startsWith('queue') && !key.endsWith('queue') && before.sides[key] !== after.sides[key],
  );
  check(!flipped.length, `lines changed sides: ${flipped.join(', ')}`);
  check(after.sides['worker->audit'], 'the new connection is not routed');
}

export async function pageData() {
  const dir = folder('page-data');
  const out = path.join(dir, 'out');
  const file = write(dir, DATA);
  const before = await routed(file, out);
  checkAsWritten(before);
  fs.writeFileSync(file, editedData());
  checkKept(before, await routed(file, out));
  // a broken entry is reported, the rest still renders
  const bad = await render(write(dir, DATA.replace('["queue", "worker"],', '["queue"],')), out);
  checkReported(bad, /bad-line: line=4 message=needs "from" and "to"/, 'bad-line');
}
