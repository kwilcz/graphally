# Motion

A figure can move wherever a browser shows it: in a README or a doc (the SVG as an image), on its own, and in a page that embeds it. Move one thing per figure, the one that carries its point: motion draws the eye before anything else does.

## CSS animation

`@keyframes` and `animation` in the diagram's `<style>` play in the SVG, as they would in a browser, and so do Tailwind's `animate-spin`, `animate-ping`, `animate-pulse` and `animate-bounce` (`animate-[hop_4s_ease-in-out_infinite]` plays keyframes of your own).

- On an element they move `opacity`, `visibility`, `transform`, `translate`, `rotate` and `scale`. A colour or a size that changes is not drawn: show a change of state by fading one element out and another in.
- On an inline SVG mark (`<rect>`, `<circle>`, `<path>`, `<g>`, `<text>`) they move anything a browser animates there, and SMIL (`<animate>`, `<animateTransform>`, `<animateMotion>`) works too. A mark that turns about itself needs `transform-box: fill-box; transform-origin: center`.
- One duration for every animation of a loop keeps them in step; place each event with keyframe percentages of that one loop (a 4 s loop: 25% is 1 s).
- Something that travels between places moves inside an inline `<svg>` whose coordinates you set, so each stop is a number you know. A packet that leaves a phone, waits at a tower and arrives at a server:

```html
<style>
  @keyframes hop { 0%, 10% { transform: translate(0, 0) } 35%, 60% { transform: translate(267px, 0) } 85%, 100% { transform: translate(534px, 0) } }
  .packet { animation: hop 4s ease-in-out infinite }
</style>
<svg viewBox="0 0 800 120" class="w-full">
  <g class="packet"><rect x="103" y="40" width="60" height="40" rx="8" fill="var(--woad)" /><text x="133" y="66" text-anchor="middle" fill="white" font-size="15">pkt</text></g>
</svg>
```

The places it travels between can be laid out by the page around it: over an 800px-wide `<svg>`, a grid of three equal columns has its centres at 133, 400 and 667, the packet's three stops. Or draw them in the same `<svg>`.

## Without a script

- **Flow.** `"flow": true` on a connection, or `flow: true` on a drawn line, moves gaps along the line in its direction, and a dot travels it, at one speed for every line. It shows which way something flows, where an arrowhead only states it.
- **Steps.** `data-step="1"`, `"2"`… on any element makes the elements appear in that order, once, half a second apart. A line appears with the later of its two ends, and an element inside a stepped box appears with the box. The steps tell a story: a request's path, the waves of a migration, before and after.

## Animation from the drawing script

`animate(target, keyframes, options)` in `<script type="graphally">` works as `element.animate` does, with positions taken from the layout: the target is an element (an id, a selector, a box) or a mark the script drew. A keyframe takes `opacity`, `rotate` (degrees), `translate` (px, or `[across, down]`) and `scale`, with `offset` and `easing`; the options are `duration`, `delay`, `iterations` (`Infinity`), `easing`, `direction`, `fill` and `origin` (`'50% 0%'`, `'left top'`, or a point). Keyframes can come from a model the script runs:

```js
const angles = [];
for (let moment = 0; moment <= 40; moment++) angles.push(30 * Math.cos((Math.PI * moment) / 20));
animate('bob', angles.map((angle, moment) => ({ offset: moment / 40, rotate: angle })), { duration: 2600, iterations: Infinity, origin: '50% 0%' });
```

## The still figure

The still figure is the page at rest: loops are off and finished animations have ended. It is what a PNG, a print, PowerPoint or Inkscape shows, and what a reader who asks for reduced motion sees, so it is complete without the motion and shows the moment that carries the point. An element at `opacity: 0` at rest is absent from the still and from the checks; movers that overlap at rest give one `text-overlap` warning.

`render --frames 0,600,1800` writes one PNG of the moving figure as it stands at each of those times, in ms after it is shown (`<name>-600ms.png`), with every animation paused there. Look at a frame in each phase of the loop, and check that every moving part agrees with the others at that moment.
