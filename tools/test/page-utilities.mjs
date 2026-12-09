// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The utility classes: where they place a box, the values Tailwind gives them, its palette and
// how a colour follows the dark theme, variants, and what is reported as no utility.
import path from 'node:path';
import { utility } from '../../skills/graphally/scripts/lib/engine/css/utilities.js';
import {
  check,
  checkSucceeded,
  countOf,
  folder,
  nodeRect,
  pageDiagram,
  render,
  renderedSvg,
  svgOf,
  tail,
  write,
} from './helpers.mjs';

const UTILITIES = [
  '<style>.wobble { color: red }</style>',
  '<div class="flex justify-center gap-6 p-4"><div class=card id=a>A</div><div class=card id=b>B</div>' +
    '<div class=card id=c>C</div></div>',
  '<div class="grid grid-cols-[100px_1fr_100px] gap-x-[20px] mt-10"><div class="card col-start-3" id=r>R</div>' +
    '<div class="card col-span-full mx-auto w-40" id=w>W</div></div>',
  '<p class="wobble text-muted">note</p>',
].join('\n');

function checkPlaced(svgFile) {
  const [first, second, third] = ['a', 'b', 'c'].map((nodeId) => nodeRect(svgFile, nodeId));
  // The page is 700px wide, its 24px margin inside: the content box runs from 24 to 676, its middle at 350.
  const middle = (first[0] + third[0] + third[2]) / 2;
  check(Math.abs(middle - 350) < 1, `justify-center: the row's middle is at ${middle}, not 350`);
  check(
    Math.abs(second[0] - first[0] - first[2] - 24) < 0.5,
    `gap-6: ${second[0] - first[0] - first[2]}px between the boxes, not 24`,
  );
  const right = nodeRect(svgFile, 'r');
  const wide = nodeRect(svgFile, 'w');
  check(Math.abs(right[0] - (676 - 100)) < 1 && Math.abs(right[2] - 100) < 1, `col-start-3 in a 100px track: ${right}`);
  check(Math.abs(wide[2] - 160) < 0.5 && Math.abs(wide[0] + wide[2] / 2 - 350) < 1, `w-40 mx-auto: ${wide}`);
  check(
    right[1] - (first[1] + first[3]) > 40 + 16 - 1,
    `mt-10 and p-4: ${right[1] - (first[1] + first[3])}px below the row`,
  );
}

// A class that reads like a utility and means nothing is reported, with a hint for its kind; the
// author's own class, a state (hover:) and what only moves (transition) are not.
const UNKNOWN =
  '<style>.wobble { color: red }</style>' +
  '<div class="flex bg-blue-450 justify-centre wibble:flex blur-sm animate-wiggle wobble transition hover:bg-blue-600 md:flex">x</div>';

async function checkUnknown(dir, out) {
  const bad = await render(write(dir, pageDiagram(UNKNOWN, '')), out);
  const reported = ['bg-blue-450', 'justify-centre', 'wibble:flex', 'blur-sm', 'animate-wiggle'];
  check(
    bad.code === 1 && reported.every((cls) => bad.text.includes(`unknown-utility: class=${cls} `)),
    `expected unknown-utility for ${reported.join(', ')}: ${tail(bad.text)}`,
  );
  check(countOf(bad.text, /unknown-utility:/g) === reported.length, `more was reported: ${tail(bad.text)}`);
  check(
    /class=bg-blue-450 .*Tailwind's palette \(bg-blue-500/.test(bad.text) &&
      /class=wibble:flex .*variants:/.test(bad.text) &&
      /class=animate-wiggle .*animate-spin, animate-ping/.test(bad.text),
    `the hint does not say what is known: ${tail(bad.text)}`,
  );
}

export async function pageUtilities() {
  const dir = folder('page-utilities');
  const out = path.join(dir, 'out');
  checkSucceeded(await render(write(dir, pageDiagram(UTILITIES, '')), out));
  checkPlaced(path.join(out, 'diagram.svg'));
  await checkUnknown(dir, out);
}

// What a class means, as Tailwind has it. A palette colour has a value for each theme (its shade
// mirrored), a token is the theme's own, a modifier fades either.
const MEANINGS = {
  'bg-blue-500': 'background-color:#3b82f6',
  'bg-blue-50': 'background-color:var(--tw-light, #eff6ff) var(--tw-dark, #172554)',
  'text-slate-700/80': 'color:var(--tw-light, rgb(51 65 85 / 0.8)) var(--tw-dark, rgb(203 213 225 / 0.8))',
  'text-white': 'color:var(--tw-light, #ffffff) var(--tw-dark, var(--card))',
  'border-black': 'border-color:var(--tw-light, #000000) var(--tw-dark, var(--ink))',
  'bg-wash': 'background-color:var(--wash)',
  'bg-woad/10': 'background-color:color-mix(in srgb, var(--woad) 10%, transparent)',
  'border-woad/30': 'border-color:color-mix(in srgb, var(--woad) 30%, transparent)',
  'stroke-rose-500/50': 'stroke:rgb(244 63 94 / 0.5)',
  'bg-[#eef]': 'background-color:#eef',
  'text-current': 'color:currentColor',
  rounded: 'border-radius:4px',
  'gap-6': 'gap:24px',
  '-mt-2': 'margin-top:-8px',
  'size-10': 'width:40px;height:40px',
  'w-[calc(100%-2rem)]': 'width:calc(100% - 2rem)',
  // A size of the text scale follows --text-size, as the theme's own text does (13px by default).
  'text-base': 'font-size:var(--text-size, 13px);line-height:calc(var(--text-size, 13px) * 18 / 13)',
  'text-sm/6': 'font-size:calc(var(--text-size, 13px) * 11.5 / 13);line-height:24px',
  'text-[15px]': 'font-size:15px',
  // Tailwind 3.4's animations, with their keyframes.
  'animate-none': 'animation:none',
  'animate-[wiggle_1s_ease-in-out_infinite]': 'animation:wiggle 1s ease-in-out infinite',
  'self-start': 'align-self:flex-start',
  transition: '',
};
const NO_UTILITY = ['bg-blue-450', 'bg-blue-500/x', 'text-nothing', 'justify-centre', 'blur-sm', 'animate-wiggle'];

function checkMeanings() {
  for (const [cls, css] of Object.entries(MEANINGS)) {
    check(utility(cls) === css, `${cls} is ${JSON.stringify(utility(cls))}, not ${css}`);
  }
  for (const cls of NO_UTILITY) check(utility(cls) == null, `${cls} was taken as a utility: ${utility(cls)}`);
  const spin = utility('animate-spin');
  check(
    spin?.css === 'animation:spin 1s linear infinite' &&
      /@keyframes spin \{ to \{ transform: rotate\(360deg\) \} \}/.test(spin.keyframes),
    `animate-spin is ${JSON.stringify(spin)}`,
  );
}

const ROW = '<div class="card w-10 first:w-20 odd:h-10 even:h-20 last:w-30" id=r$>$</div>';
const TAILWIND = [
  // An author's own .ring is theirs: it gets no ring from the utility of that name.
  '<style>.ring { width: 40px; height: 40px; border: 3px solid #123456 }</style>',
  // w-20 is met first, and still wins over size-10 where both are on one element.
  '<div class="w-20"></div>',
  '<div class="flex gap-4 items-start">',
  '<div class="card size-10 w-20 text-white bg-blue-500" id=order>o</div>',
  '<div class="card w-20 sm:w-40 lg:w-60 hover:w-80 bg-blue-50 border-blue-200" id=screen>s</div>',
  '<div class="card bg-woad/10 border border-woad/30 text-woad ring-2 ring-teal/40" id=tint>t</div>',
  '<div class="card bg-amber-100 dark:bg-fuchsia-600 ring-2 ring-inset ring-rose-500/50" id=dark>d</div>',
  '<div class="ring"></div></div>',
  `<div class="flex gap-2 mt-4">${[1, 2, 3].map((n) => ROW.replaceAll('$', n)).join('')}</div>`,
].join('\n');

// The value a paired colour has in each theme: [light, dark], or undefined when it has none.
function themesOf(svg, light) {
  const escaped = light.replace(/[()]/g, '\\$&');
  const name = svg.match(new RegExp(`(--gt-[a-z0-9]+): ${escaped};`))?.[1];
  const dark = name && svg.match(new RegExp(`\\[data-theme="dark"\\] \\{[^}]*${name}: ([^;]+);`))?.[1];
  return dark && [light, dark];
}

function checkColours(svg) {
  const pairs = {
    'bg-blue-50': ['rgb(239, 246, 255)', 'rgb(23, 37, 84)'],
    'border-blue-200': ['rgb(191, 219, 254)', 'rgb(30, 64, 175)'],
    'bg-woad/10': ['rgba(31, 99, 182, 0.1)', 'rgba(127, 175, 243, 0.1)'],
    'border-woad/30': ['rgba(31, 99, 182, 0.3)', 'rgba(127, 175, 243, 0.3)'],
    'ring-teal/40': ['rgba(18, 128, 122, 0.4)', 'rgba(79, 193, 184, 0.4)'],
    'dark:bg-fuchsia-600': ['rgb(254, 243, 199)', 'rgb(192, 38, 211)'],
  };
  for (const [cls, [light, dark]] of Object.entries(pairs)) {
    const themes = themesOf(svg, light);
    check(themes?.[1] === dark, `${cls}: ${light} is ${themes?.[1]} in the dark theme, not ${dark}`);
  }
  check(/fill: rgb\(59, 130, 246\); stroke: var\(--line\)/.test(svg), 'bg-blue-500 did not paint the card');
  check(/<text [^>]*fill: var\(--card\)[^>]*>o</.test(svg), "text-white is not the theme's surface colour");
  check(/<text [^>]*fill: var\(--woad\)[^>]*>t</.test(svg), 'text-woad is not the token');
  check(
    /<rect [^>]*style="fill: none; stroke: rgba\(244, 63, 94, 0\.5\)" stroke-width="2">/.test(svg),
    'ring-2 ring-inset ring-rose-500/50 is not drawn inside the box',
  );
  // A ring around a tinted box is a band around it: under the box it would show through the tint.
  check(
    /data-id="tint"[^>]*>\s*<rect [^>]*style="fill: none; stroke: var\(--gt-[a-z0-9]+\)" stroke-width="2">/.test(svg),
    'ring-2 ring-teal/40 around a tinted card is not a band around it',
  );
  // A rect for the ground, one for each of the seven cards, for the ring inside one and the ring
  // around another, and one for the author's .ring: a ring of the utility would be one more.
  check(
    /stroke: rgb\(18, 52, 86\)" stroke-width="3"/.test(svg) && countOf(svg, /<rect /g) === 11,
    'the author class .ring was drawn as the utility ring, or lost its own border',
  );
}

function checkVariants(svgFile) {
  const sizeOf = (nodeId) => nodeRect(svgFile, nodeId).slice(2).join('×');
  check(sizeOf('order') === '80×40', `size-10 w-20: ${sizeOf('order')}, not 80×40 (the narrower class wins)`);
  // The diagram is 700px wide: sm: (640px) holds, lg: (1024px) does not, hover: never does.
  check(nodeRect(svgFile, 'screen')[2] === 160, `sm:w-40 lg:w-60 at 700px: ${nodeRect(svgFile, 'screen')[2]}px wide`);
  const rows = ['r1', 'r2', 'r3'].map(sizeOf).join(' ');
  check(rows === '80×40 40×80 120×40', `first: odd: even: last: gave ${rows}`);
}

// A palette colour names a colour wherever one is taken: a connection's color and labelColor, and
// a drawing script's text, each with a value for the dark theme as its class has. A colour that is
// none is a problem, and the line keeps the theme's colour, not an invisible stroke.
async function checkNamedColours(dir, out) {
  const body =
    '<div class="flex gap-x-24"><div class=card id=a>A</div><div class=card id=b>B</div><div class=card id=c>C</div></div>' +
    '<script type="application/json">[{ "from": "a", "to": "b", "label": "red", "color": "red-600", "labelColor": true },' +
    ' { "from": "b", "to": "c", "color": "teal/50" }]</script>';
  const script = "text(el('a').bottom.down(16), 'note', { color: 'blue-500', anchor: 'middle' })";
  const svg = await renderedSvg(dir, out, pageDiagram(body, script));
  const red = themesOf(svg, '#dc2626');
  check(red?.[1] === '#f87171', `red-600 in a connection is ${red} in the two themes, not #dc2626 and #f87171`);
  const name = svg.match(/--gt-[a-z0-9]+(?=: #dc2626;)/)?.[0];
  check(
    new RegExp(`data-edge="a-&gt;b"[^>]*><path [^>]*stroke: var\\(${name}\\)`).test(svg),
    'the line a->b is not drawn in red-600',
  );
  check(new RegExp(`fill: var\\(${name}\\)[^>]*>red<`).test(svg), "the label does not take its line's red-600");
  check(
    /data-edge="b-&gt;c"[^>]*><path [^>]*stroke: color-mix\(in srgb, var\(--teal\) 50%, transparent\)/.test(svg),
    'teal/50 in a connection is not the faded token',
  );
  check(/<text [^>]*fill: #3b82f6[^>]*>note</.test(svg), "blue-500 in a script's text() is not Tailwind's blue-500");
  const typo = body.replace('"teal/50"', '"tael"');
  const result = await render(write(dir, pageDiagram(typo)), out);
  check(
    result.code === 1 && /unknown-color: value=tael .*did you mean teal\?/.test(result.text),
    `an unknown colour name is not reported: ${tail(result.text)}`,
  );
  check(
    /data-edge="b-&gt;c"[^>]*><path [^>]*stroke: var\(--wire\)/.test(svgOf(out)),
    "the line with an unknown colour is not drawn in the theme's wire",
  );
}

// --text-size scales the text-* classes with the theme's own text: at 20px, text-base is 20px
// like plain text, text-sm 11.5 of 13 of it; at the default 13px nothing changes.
async function checkTextScale(dir, out) {
  const body =
    '<p id=plain>plain</p><p class=text-base id=base>base</p><p class=text-sm id=small>small</p><p class=text-2xl id=big>big</p>';
  const sizes = async (root) => {
    const svg = await renderedSvg(dir, out, pageDiagram(`<style>:root { --text-size: ${root} }</style>${body}`, ''));
    return Object.fromEntries(
      ['plain', 'base', 'small', 'big'].map((word) => [
        word,
        Number(svg.match(new RegExp(`<text [^>]*font-size: ([\\d.]+)px[^>]*>${word}<`))?.[1]),
      ]),
    );
  };
  const scaled = await sizes('20px');
  check(
    scaled.plain === 20 &&
      scaled.base === 20 &&
      Math.abs(scaled.small - (20 * 11.5) / 13) < 0.05 &&
      Math.abs(scaled.big - (20 * 22) / 13) < 0.05,
    `at --text-size 20px the text is ${JSON.stringify(scaled)}`,
  );
  const plain = await sizes('13px');
  check(
    plain.base === 13 && plain.small === 11.5 && plain.big === 22,
    `at the default 13px the text-* sizes moved: ${JSON.stringify(plain)}`,
  );
}

// Tailwind's animate-spin plays in the figure, turning about the box's middle, as in a browser;
// the still is the box at rest.
async function checkTailwindAnimation(dir, out) {
  const body =
    '<div class="flex gap-6"><div class="card animate-spin" id=s>S</div><div class="card animate-pulse" id=p>P</div></div>';
  const result = await render(write(dir, pageDiagram(body, '', 'width=400')), out, ['--recompute']);
  checkSucceeded(result);
  const svg = svgOf(out);
  check(/<g data-anim="\d+"[^>]*>\s*<g data-id="s"/.test(svg), 'the spinning card is not animated');
  check(/animation: pg-k\d+ 1000ms linear 0ms infinite/.test(svg), 'animate-spin does not run 1s, linear, for ever');
  check(/rotate\(360deg\)|rotate: 360deg|rotate\(360\)/.test(svg), 'animate-spin does not turn a whole turn');
  check(
    /animation: pg-k\d+ 2000ms cubic-bezier\(0\.4, 0, 0\.6, 1\) 0ms infinite/.test(svg),
    'animate-pulse does not run 2s',
  );
}

// Tailwind's palette, opacity modifiers, the dark theme's colours and variants, as a figure
// draws them.
export async function pageTailwind() {
  checkMeanings();
  const dir = folder('page-tailwind');
  const out = path.join(dir, 'out');
  const svg = await renderedSvg(dir, out, pageDiagram(TAILWIND, ''));
  checkColours(svg);
  checkVariants(path.join(out, 'diagram.svg'));
  // --dark compiles in the dark theme: the dark: colour and the mirrored shade are painted.
  const night = await renderedSvg(dir, out, pageDiagram(TAILWIND, ''), ['--dark']);
  check(
    /fill: rgb\(192, 38, 211\)/.test(night) && /fill: rgb\(23, 37, 84\); stroke: rgb\(30, 64, 175\)/.test(night),
    'the dark render did not paint dark:bg-fuchsia-600 or the mirrored blue-50 and blue-200',
  );
  await checkNamedColours(dir, out);
  await checkTextScale(dir, out);
  await checkTailwindAnimation(dir, out);
}
