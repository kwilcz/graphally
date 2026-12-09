// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// How a page's CSS is painted: gradients, shadows and outlines, images, text set on its side,
// and what a figure on no ground paints in the ground's colour.
import fs from 'node:fs';
import path from 'node:path';
import {
  check,
  countOf,
  checkSucceeded,
  folder,
  longPattern,
  nodeRect,
  pageDiagram,
  render,
  renderedSvg,
  tail,
  write,
} from './helpers.mjs';

const PAINT_CSS = [
  '<style>',
  '    .g { width: 80px; height: 30px; background: linear-gradient(90deg, #ff0000, #0000ff); }',
  '    .s { width: 80px; height: 30px; background: #fff; ' +
    'box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2), 0 0 0 3px #00ff00; border-radius: 6px; }',
  '    .o { width: 80px; height: 30px; outline: 2px solid #ff00ff; outline-offset: 2px; }',
  '    .p::before { content: ""; display: block; width: 10px; height: 10px; background: #00ffff; }',
  '    .n::before { content: "#" attr(data-n); }',
  '    .t { width: 60px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
  '    .r { width: 10px; height: 10px; background: #123456; transform: rotate(45deg); }',
  '  </style>',
].join('\n');
const PAINTED =
  '<div class="flex gap-6 items-center"><div class=g></div><div class=s></div><div class=o></div>' +
  '<div class=p>x</div><div class=t>a long name that does not fit</div>' +
  '<div class=r></div><div class=n data-n=7></div><icon id=turned name=user class=rotate-90></icon></div>';
const GRADIENT = longPattern(
  String.raw`<linearGradient id="[^"]+" gradientUnits="userSpaceOnUse"[^>]*>`,
  String.raw`<stop offset="0" stop-color="rgb\(255, 0, 0\)"><\/stop><stop offset="1" stop-color="rgb\(0, 0, 255\)">`,
);
const UPRIGHT_LABEL =
  '<div class="flex"><div style="width: 20px; position: relative">' +
  '<span style="position: absolute; left: -60px; top: 60px; width: 140px; rotate: -90deg">Systems lane</span></div>' +
  '<div id=w style="flex: 1; height: 140px"></div></div>';

function checkPainted(svg) {
  check(GRADIENT.test(svg) && /fill: url\(#/.test(svg), 'the gradient is not drawn');
  const blurred =
    /<feGaussianBlur stdDeviation="4">/.test(svg) &&
    /fill: rgb\(0, 0, 0\)" fill-opacity="0.2" filter="url\(#/.test(svg);
  check(blurred && /fill: rgb\(0, 255, 0\)"><\/rect>/.test(svg), 'the shadows are not drawn');
  check(/rx="0" style="fill: none; stroke: rgb\(255, 0, 255\)" stroke-width="2"/.test(svg), 'the outline is not drawn');
  check(/width="10" height="10"[^>]*style="fill: rgb\(0, 255, 255\)"/.test(svg), 'the ::before box is not drawn');
  check(
    /<clipPath id=/.test(svg) && /clip-path="url\(#/.test(svg) && />a long[^<]*…<\/text>/.test(svg),
    'the clipped text has no ellipsis',
  );
  check(/<g transform="matrix\(0.7071 0.7071 -0.7071 0.7071 /.test(svg), 'the rotated box is not turned');
  check(/>#7<\/text>/.test(svg), 'content: attr() is not read');
  checkTurnedIcon(svg);
}

// An icon turns as any element does: a Tailwind rotate-90 turns it about its centre.
function checkTurnedIcon(svg) {
  const turn = /<g transform="matrix\(([^)]+)\)">\s*<g data-id="turned" data-box="([^"]+)"/.exec(svg);
  check(turn, 'the icon with rotate-90 is not turned');
  const [a, b, c, d, e, f] = turn[1].split(' ').map(Number),
    [x, y, w, h] = turn[2].split(',').map(Number);
  const [centreX, centreY] = [x + w / 2, y + h / 2];
  check(
    [a, b, c, d].join() === '0,1,-1,0' && Math.abs(e - centreY - centreX) < 1 && Math.abs(centreX + f - centreY) < 1,
    `the icon is not turned a quarter about its centre: matrix(${turn[1]}) on ${turn[2]}`,
  );
}

// Component styling: gradients, shadows, outlines, ::before/::after, clipping with an ellipsis,
// and turns are drawn, not dropped.
export async function pageCssPaint() {
  const dir = folder('page-css-paint');
  const out = path.join(dir, 'out');
  // 548: a 500px content box, the 24px margins inside the width.
  checkPainted(await renderedSvg(dir, out, pageDiagram(`${PAINT_CSS}${PAINTED}`, '', 'width=548')));
  // A plain rule drawn edge to edge, and a label turned upright in a narrow column, stay inside the page.
  const rule = "draw.moveTo(el('w').left).lineTo(el('w').right).style({ dashed: true });";
  checkSucceeded(await render(write(dir, pageDiagram(UPRIGHT_LABEL, rule, 'width=300')), out));
  // A brand palette: the tokens redefined in :root travel with the SVG, after the theme's.
  const brand = pageDiagram('<style>:root { --woad: #0b5fff }</style><div class="card accent">A</div>');
  check(
    /<style>svg\.graphally \{ --woad: #0b5fff; \}<\/style>/.test(await renderedSvg(dir, out, brand)),
    'a token redefined in :root is not carried into the SVG',
  );
  await checkSideColours(dir, out);
}

// A border of one width whose sides differ in colour: a ring with one arc in colour is two
// colours, each on its sides, and a box of no size with one coloured side is a triangle.
async function checkSideColours(dir, out) {
  const css =
    '<style>.ring { width: 28px; height: 28px; border: 4px solid var(--line); border-top-color: var(--woad);' +
    ' border-radius: 50% } .tri { width: 0; height: 0; border: 10px solid transparent;' +
    ' border-bottom-color: var(--rust) }</style>';
  const svg = await renderedSvg(dir, out, pageDiagram(`${css}<div class=ring></div><div class=tri></div>`));
  check(
    countOf(svg, /<path d="M[^"]* A12,12 [^"]*" style="fill: none; stroke: var\(--line\)"/g) === 3 &&
      countOf(svg, /<path d="M[^"]* A12,12 [^"]*" style="fill: none; stroke: var\(--woad\)"/g) === 1,
    'a ring with one side in colour is not drawn side by side',
  );
  check(countOf(svg, /<polygon points="[^"]*" style="fill: var\(--rust\)"/g) === 1, 'the CSS triangle is not drawn');
}

const LOGO =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 10">' + '<rect width="30" height="10" fill="#123"/></svg>';
const HEADER =
  '<div class="flex items-center gap-8"><img src="logo.svg" style="height: 20px">' +
  '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="currentColor"/></svg>' +
  '<b>Title</b></div>';

// A logo in a header: an <img> goes into the SVG as a data: URL, an inline <svg> as it is.
export async function pageImages() {
  const dir = folder('page-images');
  const out = path.join(dir, 'out');
  fs.writeFileSync(path.join(dir, 'logo.svg'), LOGO);
  const svg = await renderedSvg(dir, out, pageDiagram(HEADER, '', 'width=300'));
  check(
    /<image href="data:image\/svg\+xml;base64,[^"]+" x="[\d.]+" y="[\d.]+" width="60" height="20"/.test(svg),
    `the logo is not embedded at its size: ${(svg.match(/<image[^>]{0,80}/) || ['none'])[0]}`,
  );
  check(
    /<svg x="[\d.]+" y="[\d.]+" width="16" height="16"[^>]*viewBox="0 0 16 16"[^>]*><circle/.test(svg),
    'the inline svg is not drawn',
  );
  const noImage = pageDiagram('<img src="nothing.png" style="width: 20px">', '', 'width=300');
  const missing = await render(write(dir, noImage), out);
  check(/image-missing: src=nothing\.png/.test(missing.text), `a missing image is not reported: ${tail(missing.text)}`);
}

// Text set on its side (a BPMN pool's name) is one <text> turned a quarter round about its box's
// centre, upward for sideways-lr; the diagram's title takes the family the page sets on :root.
export async function pageText() {
  const dir = folder('page-text');
  const out = path.join(dir, 'out');
  const body =
    '<style>:root { font-family: Georgia, serif } .pool { writing-mode: sideways-lr; height: 160px; }' +
    ' .down { writing-mode: vertical-rl; height: 120px; }</style>' +
    '<div class="flex gap-10"><div class=pool>Northwind Insurance</div><div class=down>Down the side</div></div>';
  const svg = await renderedSvg(dir, out, pageDiagram(body, '', 'width=500 title="Claims process"'));
  const pool = svg.match(/<text [^>]*>Northwind Insurance<\/text>/)?.[0] || '';
  const down = svg.match(/<text [^>]*>Down the side<\/text>/)?.[0] || '';
  check(
    /text-anchor="middle"/.test(pool) && /transform="rotate\(-90 [\d.]+ [\d.]+\)"/.test(pool),
    `sideways-lr text is not one upward text: ${pool}`,
  );
  check(/transform="rotate\(90 /.test(down), `vertical-rl text is not one downward text: ${down}`);
  check(
    /<text [^>]*font-family: Georgia, serif[^>]*>Claims process</.test(svg),
    "the title did not take the page's font family",
  );
  await checkIconRoom(dir, out);
}

const MIXED =
  '<style>.r { display: flex; gap: 40px; align-items: center } .c { display: grid; gap: 12px; width: 220px }' +
  ' [shape^=task] { width: 130px }</style>' +
  '<div class=r><div class=figure><icon name="app service"></icon>Web app</div><div class=figure>Legacy ERP</div></div>' +
  '<div class=c><div class=node><icon name="app service"></icon>Web shop</div><div class=node>Partner API</div></div>' +
  '<div class=c><div shape=task id=plain>Review</div><div shape="task user" id=typed>Review</div></div>';

// The x and y a text is written at.
const at = (svg, text) => {
  const tag = svg.match(new RegExp(`<text [^>]*>${text}</text>`))?.[0] || '';
  return ['x', 'y'].map((name) => Number(new RegExp(` ${name}="([\\d.]+)"`).exec(tag)?.[1]));
};

// An item without an icon among siblings with one keeps the icon's room: a figure's name on its
// neighbour's line, a node's name beside where the icon would be; a typed task keeps room for its
// marker on the marker's side only, so its label sits half that room (6px) right of a plain one's.
async function checkIconRoom(dir, out) {
  const svg = await renderedSvg(dir, out, pageDiagram(MIXED, '', 'width=600'));
  const [, appY] = at(svg, 'Web app'),
    [, erpY] = at(svg, 'Legacy ERP');
  const [shopX] = at(svg, 'Web shop'),
    [apiX] = at(svg, 'Partner API');
  check(
    Math.abs(appY - erpY) < 1 && Math.abs(shopX - apiX) < 1,
    `names off their neighbours': figures at y ${appY} and ${erpY}, nodes at x ${shopX} and ${apiX}`,
  );
  // The same label in a plain and a typed task of one width: the typed one's 6px to the right.
  const file = path.join(out, 'diagram.svg');
  const [plainX, typedX] = [...svg.matchAll(/<text [^>]*x="([\d.]+)"[^>]*>Review<\/text>/g)].map((m) => Number(m[1]));
  const [plainBox, typedBox] = ['plain', 'typed'].map((id) => nodeRect(file, id));
  check(
    Math.abs(typedX - typedBox[0] - (plainX - plainBox[0]) - 6) < 1,
    `a typed task's label is not 6px right of a plain one's: ${plainX - plainBox[0]} and ${typedX - typedBox[0]} from the left`,
  );
}

// Paint the stylesheet gives an inline SVG's marks reaches the copy, a token as a token; a mark's
// own attribute stays as written.
export async function pageInlineSvgPaint() {
  const dir = folder('page-inline-svg'),
    out = path.join(dir, 'out');
  const body =
    '<style>.mk circle { fill: var(--woad); stroke: #ff0000; stroke-width: 3px; stroke-linecap: round }' +
    ' .mk .big { font-size: 20px }</style>' +
    '<svg class=mk width=40 height=40><circle cx=20 cy=20 r=15></circle>' +
    '<rect x=2 y=2 width=6 height=6 fill="currentColor"></rect><text class=big x=4 y=30>S</text></svg>';
  const svg = await renderedSvg(dir, out, pageDiagram(body));
  check(/<circle[^>]*stroke-linecap="round"/.test(svg), 'a stylesheet line cap on an inline SVG mark was lost');
  check(
    /<svg [^>]*style="color: [^"]*; font-family: Inter[^"]*"/.test(svg) && /<text[^>]*font-size="20"/.test(svg),
    "an inline SVG's text is not set in the page's type, or lost the size its class gives it",
  );
  const filled = /<circle[^>]*fill="var\(--woad\)"/.test(svg);
  const painted = filled && /<circle[^>]*stroke="(#ff0000|rgb\(255, 0, 0\))"/.test(svg);
  check(painted, 'stylesheet paint on an inline SVG mark did not reach the figure');
  check(/<circle[^>]*stroke-width="3"/.test(svg), 'a stylesheet stroke width on an inline SVG mark was lost');
  check(/<rect[^>]*fill="currentColor"/.test(svg), "a mark's own fill attribute was overwritten");
}

// A repeating-linear-gradient() is one period of the line, repeated: a hatch keeps its stripes.
export async function pageRepeatingGradient() {
  const dir = folder('page-repeating-gradient'),
    out = path.join(dir, 'out');
  const body =
    '<style>.h { width: 200px; height: 60px;' +
    ' background: repeating-linear-gradient(45deg, #c4391d 0 4px, transparent 4px 10px) }</style><div class=h></div>';
  const svg = await renderedSvg(dir, out, pageDiagram(body));
  const gradient = /<linearGradient[^>]*spreadMethod="repeat"[^>]*>/.exec(svg)?.[0] || '';
  const value = (name) => Number(new RegExp(`${name}="([-\\d.]+)"`).exec(gradient)?.[1]);
  const period = Math.hypot(value('x2') - value('x1'), value('y2') - value('y1'));
  check(gradient && Math.abs(period - 10) < 0.5, `a repeating gradient lost its 10px period: ${gradient}`);
}

// A figure on no ground (background="none") sits on any page, so what it paints in the ground's
// colour is cut through to that page instead: a line label's halo, a disc on a line and a casing
// are holes (masks) in everything painted before them. On a ground of its own it paints them.
const UNGROUNDED =
  '<div class="flex justify-between p-[40px]"><div class=card id=a>A</div>' +
  '<div class=card id=b>B</div></div><script type="application/json">[{ "from": "a", "to": "b", "label": "calls" }]</script>';
const UNGROUNDED_MARKS =
  'line([pt(20, 15), pt(280, 15)], { width: 2 }); ' +
  "line([pt(150, 2), pt(150, 28)], { width: 2, casing: 3 }); shape('circle', pt(60, 15), { size: 14, fill: 'var(--bg)' })";

export async function pageNoGround() {
  const dir = folder('page-no-ground'),
    out = path.join(dir, 'out');
  const grounded = await renderedSvg(dir, out, pageDiagram(UNGROUNDED, UNGROUNDED_MARKS, 'width=300'));
  check(
    /<text class="g-edge"[^>]*stroke: var\(--bg\)/.test(grounded) && !/<mask /.test(grounded),
    'a figure on its own ground does not paint its halo in --bg',
  );
  const svg = await renderedSvg(dir, out, pageDiagram(UNGROUNDED, UNGROUNDED_MARKS, 'width=300 background="none"'));
  const [defs, drawing = ''] = svg.split('</defs>');
  check(!/(fill|stroke): var\(--bg\)/.test(drawing), 'a figure on no ground still paints --bg');
  check(/<text class="g-edge"[^>]*fill: none; stroke: #000">calls</.test(defs), "the label's halo is no hole");
  check(/stroke-width="8"[^>]* style="fill: none; stroke: #000"/.test(defs), 'the casing is no hole');
  check(/style="fill: #000; stroke: none"/.test(defs), 'the disc is no hole');
  // The first line is painted before the casing that crosses it, so the casing's hole cuts it.
  const first = drawing.indexOf('d="M20,15 L280,15"'),
    casing = drawing.indexOf('mask="url(#pg-cut1)"');
  check(
    /^\s*<g>\s*<g mask="url\(#pg-cut0\)">/.test(drawing) && first > 0 && first < casing,
    'the line under the casing is not cut by it',
  );
}
