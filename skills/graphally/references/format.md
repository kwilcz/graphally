# The format

A diagram is a web page inside `<diagram>`: the browser places every box and wraps every
line, and graphally turns the page into SVG. The connections are data, a JSON list routed
around the boxes; a drawing script draws what has no box. Nothing in the source is a
coordinate.

Reach for the tools in this order. HTML structure and utility classes (`flex
justify-center gap-6`) place almost everything. Plain CSS in a `<style>` covers what a class
cannot say. The helpers (dates, sequences) do only what CSS cannot: they turn dates into
grid columns and messages into rows. The drawing script draws every mark no box gives:
tracks, rings, leaders, brackets, slabs. Any form a page can hold renders; `design.md`
is about choosing one.

```html
<diagram width=1000>
<div class="grid grid-cols-4 gap-10 items-center justify-items-center">
  <div class="flex flex-col items-center gap-1 text-sm"><i shape=start id=in></i>Order placed</div>
  <div shape=task id=check>Check stock</div>
  <i shape="gateway exclusive" id=ok></i>
  <div shape=cylinder id=db>Orders DB</div>
</div>
<script type="application/json">
[
  ["in", "check"],
  ["check", "ok"],
  { "from": "ok", "to": "db", "label": "in stock" }
]
</script>
</diagram>
```

## Contents

- [The page](#the-page): width, what is drawn, colours, themes
- [Shapes](#shapes)
- [Classes and icons](#classes-and-icons): utility classes, building blocks
- [Before layout: dates and sequences](#before-layout-dates-and-sequences)
- [Connections](#connections)
- [Moving one thing](#moving-one-thing), [Changing a diagram](#changing-a-diagram)
- [The script](#the-script): every call and option
- [Lines](#lines): how connections find their way
- [Motion](#motion): lines that flow, boxes that appear in order
- [Problems](#problems)

## The page

- `width` on `<diagram>` sets the page width (default 1200); the SVG adds a 24px margin on
  each side, painted with the diagram's background. The page holds the diagram's top-level
  elements whole (an empty padding included) and whatever the script draws beyond them.
- `:root { --text-size: 16px }` scales every default size of the theme's text together (13px
  by default): names, `<small>` lines, titles, keys and line labels. A rule of yours that sets a
  size keeps it; `--line-label-font` still sets the labels' own.
- Any CSS for layout works: grid (with `grid-column: span 2`, `subgrid`), flexbox,
  `position: absolute` inside a `position: relative` box, margins, padding.
- What is drawn: background colours and `linear-gradient()`, borders (solid, dashed,
  dotted, per side), `border-radius`, `box-shadow`, `outline`, `clip-path: polygon(…)`,
  `overflow: hidden` (with `text-overflow: ellipsis`), `transform` and `rotate`/`scale`,
  `::before` and `::after` (with `content: attr(data-n)`), shapes, text with its font,
  size, weight, style, colour, `text-transform`, `letter-spacing`, underline and
  line-through, text turned on its side (`writing-mode: sideways-lr` reads upward, for a
  lane's or a band's name; `vertical-rl` and `sideways-rl` read downward), list bullets, `<icon>`, and images: `<img src="logo.svg">` (a path
  relative to the diagram file; the SVG holds the image, so it travels with it) and inline
  `<svg>`, sized with CSS (`height: 28px`) like any element. A logo goes in a header this
  way.
- Elements paint in page order, as in a browser: a later sibling over an earlier one. A
  positive `z-index` paints in front of its siblings and a negative one behind them (on a
  positioned element, or an item of a flex or grid container).
- What is not drawn: inset shadows, radial and conic gradients, background images,
  `filter` other than `grayscale()`, letters stacked upright (`text-orientation: upright`
  is drawn turned), a different radius per corner (every corner
  takes the top-left radius: round and clip a container instead, `overflow: hidden`). Draw such
  marks in the script instead.
- So a component's own CSS carries over: a card's shadow, a badge's dot made with
  `::before`, a focus ring, a truncated name, a chevron turned with `rotate(45deg)`.
- Colours: any CSS colour, or the theme tokens, which follow the dark theme: `var(--ink)`
  (text), `--muted`, `--line` (borders), `--rule` (light separators and section rules), `--wire` (connections), `--card` (white), `--wash`,
  `--bg`; strong `--woad` (blue), `--rust` (red), `--teal`, `--green`, `--purple`, `--amber`;
  pale `--lane-a` (blue),
  `--lane-b` (green), `--lane-c` (purple), `--lane-d` (orange). Literal colours stay as
  written in both themes. Custom properties of your own (`:root { --brand: #0b3d2e }`, or on any
  element) work as in a page, in CSS and as colours of the drawing script and the connections.
  A brand palette redefines the tokens themselves in `:root` (`--woad: #0b5fff; --ink: #000`):
  the light copy carries them, and the dark copy keeps the dark theme's.
- `title` and `subtitle` on `<diagram>` add the standard heading; or write your own `<h1>`.
- Fonts: `fonts="Barlow Condensed:700,800; Barlow:400,600"` on `<diagram>` loads Google fonts; a
  font file of your own (a licensed brand font) is an `@font-face` rule in the `<style>`. Both are
  measured for layout and embedded in the SVG. Choosing, loading and licensing: `fonts.md`.
- Every figure paints its own background, the theme's `--bg` (white, for a document):
  `background="#fff"` on `<diagram>` sets a colour, `background="none"` leaves it transparent, in
  the SVG and the PNG alike: the choice for a README, whose page is white or one of GitHub's
  darks (`#0d1117`, `#212830`). On no ground, whatever is painted in `--bg` (a label's halo, a
  casing, a disc that hides the line behind it) is cut through to the page, so it matches any
  of them. `theme=dark` draws the dark theme; `render --themes` writes both (`diagram.svg`,
  `diagram-dark.svg`). Use the tokens for colours, so the dark copy follows.
- A file may hold several `<diagram>` elements, among HTML of its own (a report, a wiki
  page). Each keeps its `<style>`, scripts, connections and ids to itself, and the page's
  CSS does not reach it, so two diagrams may both have `id=api` and a `.lane` of their own.
- A title, caption or note that belongs beside boxes but must not move them hangs with
  `position: absolute` from a `position: relative` parent: `bottom: 100%` above it,
  `top: 100%` below it. It takes no room, so centring and rows count only the boxes, and the
  lines into them run straight: a column's heading no longer pushes its cards below the box
  they connect to. Leave it room, since nothing makes way for it: a margin above the column,
  equal padding at the top and bottom of a drawn box that hangs a title and a caption.

## Shapes

`shape="…"` on any element draws it as that shape. The element is still a box in the
layout, sized by its content and your CSS; its background is the shape's fill and its
border the outline (`border-style: dashed` dashes it). By default a shape has a white fill,
a 1.5px ink outline and centred content. For a filled bar, set `border: 0` and a background;
`border: 0` draws any shape without its outline. A shape's padding and minimum height fit a
label: a slanted shape keeps its text off its slanted sides with wide side padding (28px each
side for `hexagon`, `parallelogram` and `trapezoid`, 30px for `chevron`), taken from the
width you set, so a narrow one wraps its label or grows. A small shape or one of a set size (a
honeycomb's cells) sets its own padding (`padding: 4px 12px`); a mark without text (a 14px
triangle) takes `padding: 0; min-height: 0` with its width and height.

| Shapes | |
|---|---|
| `rect`, `rounded`, `stadium` (`pill`, `terminator`), `ellipse`, `circle` | basic |
| `diamond` (`decision`), `hexagon`, `triangle`, `parallelogram` (`io`), `trapezoid` | geometric |
| `semicircle` | the top half of an ellipse filling the box: twice as wide as high is a half disc |
| `chevron`, `chevron-start` | phase bars: a notch and a point; a flat start and a point |
| `arrow-right`, `arrow-left`, `arrow-up`, `arrow-down` | block arrows |
| `cylinder` (`database`, `data-store`), `cylinder-h` (`queue`) | stores |
| `document`, `documents`, `note` (`data-object`), `callout`, `cloud` | documents and notes |
| `manual-input`, `predefined`, `delay`, `off-page` | flowchart |
| `task`, `subprocess`, `start`, `event`, `end`, `gateway` | BPMN |
| `annotation`, `group` | BPMN artifacts: a note in an open bracket, a dash-dot box around related items |
| `data-object input`, `data-object output`, `data-object collection` | BPMN data: an open or a filled arrow in the corner, three bars below |
| `cycle` (`repeat`, `loop`) | a repeat badge: a ring with two chasing arrows, 28px |

A standard flowchart (ISO 5807), when the user asks for one: `terminator` starts and ends every
path, `rect` is a step (an imperative), `decision` a question whose exits each carry their
answer, `io` data read or written, `predefined` a process defined elsewhere, `document`,
`cylinder` stored data, `manual-input`, `delay` a wait; flowlines with arrowheads run top to
bottom or left to right, without lanes unless asked for, and without BPMN's events.

Markers follow the shape name: `gateway exclusive` (×), `gateway parallel` (+),
`gateway inclusive` (○), `gateway complex` (✱), `gateway event-based` (a pentagon in a
double circle; `gateway event-based start` when it starts the process, `gateway event-based
parallel` for the parallel variant); `start`, `event` or `end` with a trigger: `message`,
`timer`, `signal`, `error`, `escalation`, `conditional`, `link`, `compensation`, `cancel`,
`multiple`, `parallel-multiple`, and `end terminate`. An intermediate event catches (an open
marker) unless it has `throw` (a filled one, as on every end event); `non-interrupting`
dashes the rings of a start or intermediate event; `task loop`, `task multi` (instances in parallel, three upright bars), `task sequential` (one
after another, three flat bars), `subprocess loop`; `ad-hoc` (~) and `compensation` (⏪) at the bottom of a task or subprocess;
`subprocess transaction` (a double border); a task's type in
its top-left corner: `task user`, `service`, `send`, `receive`, `manual`, `script`,
`business-rule`. Events are 36px
(`end` has a 3px outline), gateways 44px; set `width` and `height` to change them, and a
larger gateway or event draws its marker's strokes heavier in proportion.

Markers take the outline's colour unless `--marker` gives them one: `.rejected [shape^=end] {
border-color: var(--rust); --marker: var(--ink) }` rings an end event in red around a black
envelope. A throwing event's marker (every end event's, an intermediate event's with `throw`)
must have a dark fill (BPMN 2.0.2, 7.5): `marker-light` reports one under 4.5:1 against the
event's fill. In a task smaller than 52px (a symbol in a key) the type's marker shrinks with it.

## Classes and icons

**Utility classes** have Tailwind's names. Write them on the element, with no `<style>`:
`flex`, `grid grid-cols-3`, `flex-col`, `justify-center`, `justify-between`,
`items-center`, `self-end`, `justify-self-center`, `place-items-center`, `gap-6`,
`gap-x-20`, `p-4`, `px-6`, `mt-10`, `mx-auto`, `w-40`, `w-full`, `max-w-xs`,
`col-span-2`, `col-start-3`, `col-span-full`, `row-span-2`, `grid-cols-subgrid`, `relative`,
`absolute`, `text-center`, `font-semibold`, `uppercase`, `rounded-lg`, `border`,
`border-2`, `border-dashed`. The spacing scale is Tailwind's: one step is 4px, so `gap-6`
is 24px. Brackets take any value: `w-[130px]`, `grid-cols-[160px_repeat(7,1fr)]`,
`gap-[40px_80px]`, `col-[2/-1]`. They also take any property: `[grid-template-areas:'a_b']`.
An underscore stands for a space.
Two differences from Tailwind:
- Colours are the theme tokens: `bg-wash`, `bg-card`, `text-muted`, `text-woad`,
  `border-rust`, `border-line`. They follow the dark theme.
- Text sizes follow the diagram's scale: `text-xs` (11px), `text-sm` (11.5px),
  `text-base` (13px, a label), `text-lg` (15px), `text-xl` (17px), `text-2xl` (22px).

A class that reads like a utility but means nothing is reported as `unknown-utility`. Examples: `bg-blue-500`,
`md:flex`, a typo. A class you style in your own `<style>` is never reported.

**Building blocks** look like the rest of graphally. A utility or a rule of your own overrides
them:
- `figure`: an icon over its name, with a `<small>` line under it, and no frame: the item
  of a topology. Add `external` to mute it, or `accent` to colour it blue. `badges` holding
  `badge` icons, put after its icon, sit at the icon's top-right corner: the shared services the
  item uses.
- `node`: the same in a framed card, the icon beside the name. Add `external` to dash it,
  or `accent` to make it blue.
- `group` with an `<h4>` title (an icon and a `<small>` may go in it). Variants: `dashed`
  or `external`, `vnet`, `subnet`, `region`, `plain`. Put `badges` holding `badge` icons
  in the `<h4>`.
- `tile`: an icon over its name in a small frame.
- A `figure`, `node` or `tile` without an icon among siblings that have one keeps the icon's
  room, so the names line up; give an icon where one fits rather than leave the room empty.
- `band`: a full-width strip of shared services.
- `key` with `swatch`, `swatch dashed` and `swatch box` (a dashed box, for an external or
  disabled part; a filled one takes `border-style: solid` and a `background`): a legend, one
  row per meaning, a swatch taking its line's colour with `border-color`:
  `<div class=key><span><i class=swatch style="border-color: var(--rust)"></i>stops the
  release</span><span><i class="swatch dashed"></i>peering</span></div>`.
- `card`, `box`, `pill`, `tag`, `banner`.
- `disabled` on any of them: a part that is there but does not run (switched off, kept
  for rollback, not yet live). It turns grey, icon included, fades to half and dashes its
  frame, and every line to or from it turns grey and dashed. `"disabled": true` does the
  same to one line. In the legend: `<i class="swatch box disabled"></i>`. Any element with
  CSS `opacity` or `filter: grayscale()` is drawn that way too.

These names are taken (`disabled` too), and so are the sequence helper's: `seq`, `msg`, `num`, `guard`,
`lifeline`, `activation` and `frag-…`. A class of your own with one of them gets their look
too, so name yours differently (`lane`, not `band`; `amount`, not `num`). Where a rule of yours
styles one of these (`num`, `card`, `pill`, `tag`, `badge`, `tile`, `box`, `banner`, `band`,
`swatch`) and leaves some of the block's look standing, the render warns `class-taken` and names
what stays.

`<icon name="…">` places an icon inline, sized and coloured with CSS:

- Azure and AWS services by loose names: `app service`, `kv`, `aks`, `lambda`, `s3`, `alb`.
- Generic: `user`, `users`, `browser`, `mobile`, `server`, `database`, `api`, `globe`, `building`.
- Line icons for any other idea, from Phosphor: `ph:rocket-launch`, `ph:shield-check-bold`.
- A company's own set, from a folder or a sprite: `icon-sets="acme: ../brand/icons"` on
  `<diagram>`, then `acme:shield-check`.

An unknown name is reported with the nearest names. Which set to use, the names, weights,
colours and your own sets: `icons.md`.

## Before layout: dates and sequences

`<script type="graphally" before>` runs on the page before the browser lays it out. Use it to make
elements from a list (`make('div', { class: 'card' }, 'text')`, `root`, `el`, `all`), and
to call the two helpers. Here `el` and `all` return the page's elements, to fill, style and
place; in the drawing script, after layout, they return boxes. `make(tag, attributes, text)`
returns an element to append; what it makes (an `<icon>`, an inline `<svg>`) is drawn like
anything written in the page. Each helper does what CSS cannot. What it makes are plain
elements with classes, styled like everything else.

`schedule()` reads `data-start`, `data-end`, `data-duration` (`5d`, `2w`) and `data-after`
(ids, separated by spaces) on elements, and works out every start and end. An end date
is a boundary, so `data-end=2026-04-30` stops at the start of that day.
`timeline('#plan', { lead: '160px' })` makes `#plan` a grid with one column per day and
places every dated element in it, so a bar's left edge is its start date. The grid
runs from the start of the first month to the month after the last date. Pass `from` and
`to` to set the range yourself, or `unit: 'week'` for long plans. It returns `months`,
`quarters` and `years`, each with a `label` and a `column`, for header cells:

For a Gantt chart, give each task a row of its own (a full-width subgrid row: name in the
lead column, bar on its dates) and draw its dependencies with `depend()` in the drawing
script; the names live in the lead column, not beside the bars, so the lines have room.

```html
<div id=plan class="grid gap-y-2">
  <div class="pill bg-lane-a" id=disc data-start=2026-03-02 data-duration=6w>Discovery</div>
  <div class="pill bg-lane-b" data-after=disc data-end=2026-06-30>Build</div>
</div>
<script type="graphally" before>
  schedule();
  const t = timeline('#plan');
  for (const m of t.months) el('#plan').prepend(make('div', { class: 'text-muted text-sm', style: `grid-row: 1; grid-column: ${m.column}` }, m.label));
</script>
```

`sequence('#seq')` lays out a sequence diagram. Participants are direct children marked
`data-who`, in order. Messages are `<p class=msg data-from=a data-to=b>`, with `reply`
(a dashed return) or `async` (an open head). Fragments are `<div class=frag data-kind=alt
data-guard="…">` holding messages, with `<div class=else data-guard="…">` between their
parts. They nest. A group behind some participants is `<div class="group external"
data-who-group="carrier insurer"><h4>Third parties</h4></div>`.

Each participant gets a column and each message a row, in source order. The helper adds
lifelines, activation bars (from a call to its reply), numbers and fragment boxes. The
arrows are yours, from the drawing script:

```js
for (const m of all('.msg')) {
  const d = m.el.dataset, a = el(d.from).center.x, b = el(d.to).center.x, y = m.bottom.y - 6;
  const o = { dashed: m.el.matches('.reply'), head: m.el.matches('.async') ? 'open' : 'arrow' };
  if (d.from === d.to) draw.moveTo(pt(a + 6, y - 16)).lineTo(pt(a + 40, y - 16)).lineTo(pt(a + 40, y)).lineTo(pt(a + 6, y)).style(o);
  else arrow(pt(a + (b > a ? 6 : -6), y), pt(b + (b > a ? -6 : 6), y), o);
}
```

## Connections

`<script type="application/json">` inside the diagram holds the connections: a list whose
entries are `["from", "to", "label"]` or an object with `from`, `to` and any option of
`connect` (below), `out`, `in` and `via` included: `{ "from": "api", "to": "db", "label":
"writes", "dashed": true, "out": "bottom" }`. Each is routed around the boxes. `via` points
are `"id.anchor"` (`"db.top"`, `"gate.center"`) or `[x, y]`.

`"to"` or `"from"` may be a list: `{ "from": "lead", "to": ["a", "b", "c"], "out": "bottom",
"in": "top" }` draws one bundle with a shared trunk, which is the bus of an org chart.
With `"in": "left"` on children stacked in a column, the same entry draws a comb.

A connection is known by its key: its `"id"`, else `from->to`, with `#2` for a second line
between the same boxes. Give an `id` to lines you want to refer to.

A line can end on another line: `"to": "line:<id>"` joins it to the line with that `id`, where
that line's straight run comes nearest, square to it and clear of its label. A BPMN annotation
joins the flow it explains this way: `{ "from": "note", "to": "line:cheap", "dotted": true,
"arrow": false }`.

The lines' labels are set in the theme's small type unless the diagram says otherwise:
`:root { --line-label-font: 600 15px 'IBM Plex Sans', sans-serif; --line-label-color: #31475e }`
(a CSS `font`, a family the diagram loads). The router measures and places them in it. One
line's label takes `"labelColor": true` for its line's colour, or a colour of its own
(`"labelColor": "rust"`), so a branch's "no" is red with its line.

## Moving one thing

`nudge="dx,dy"` on any element moves it from where the layout put it, and the lines follow:
a box nudged down 20px is `<div class=card id=db nudge="0,20">`. It is a correction on top
of the layout; to place something properly, change the grid instead.

## Changing a diagram

Edit the file. For moves and connections, the edit command does the same patch in one call
and keeps the rest of the file as written:

```sh
node ${CLAUDE_SKILL_DIR}/scripts/edit.mjs diagram.html --move db 0,20 --connect audit db "archives" --unline 'api->queue'
```

`--connect a b "label" '{"dashed": true}'` adds a connection with options;
`--line 'a->b' '{"label": "reads", "via": [[420, 160]]}'` merges options into one (`null`
removes an option); `--lines` prints the connections with their keys. `--edits '[{…}]'` applies
several edits written as JSON, among them edits of an element named by its `id` (or its path in
the source, `"0.2"`): `text`, `attr`, `cell` (its grid cell), `place` (into another element),
`remove`, `duplicate`, `insert`, `wrap` and `unwrap`, `style` (its style attribute) and `rule` (a
rule of the diagram's `<style>`, by its selector). `scripts/lib/edits.mjs` and the files it names
list each one's fields:

```sh
node ${CLAUDE_SKILL_DIR}/scripts/edit.mjs diagram.html --edits '[{"op": "text", "id": "db", "text": "Orders DB"}, {"op": "rule", "selector": ".card", "set": {"padding": "10px"}}]'
```

Render again afterwards, without
`--recompute`: the render reads the previous SVG, and every line keeps the sides it used
there, whether you set them or the router chose them, so only what changed moves.
`--recompute` routes everything afresh.

## The script

`<script type="graphally">` runs after the page is laid out, for what is not a plain
connection. Every point comes from an element. Give it that type: a plain `<script>` would
also run as a page script when the file is opened in a browser (reported as `plain-script`).

| Call | Gives |
|---|---|
| `el('id')`, `el('.css selector')` | an element's box |
| `all('.selector')` | every match, in page order |
| box `.x .y .w .h`; `.center`, `.top`, `.right`, `.bottom`, `.left` | numbers; points (the middle of each side), so the right edge is `box.right.x` |
| box `.topLeft`, `.topRight`, `.bottomLeft`, `.bottomRight`, `.at('top', 0.25)` | corners; a point a fraction along a side |
| point `.x`, `.y`, `.up(d)`, `.down(d)`, `.left(d)`, `.right(d)`, `.move(dx, dy)` | its numbers; the point moved |
| `pt(x, y)`, `mid(a, b)`, `lerp(a, b, t)` | a point; the midpoint; a point a fraction of the way |
| `connect(a, b, { label, via, out, in, … })` | a line **routed** around the boxes; `connect(a, b, 'reads')` is the label alone |
| `arrow(a, b, { label, via, … })` | a straight arrow; boxes connect at their facing sides; the label sits beside its middle; with `via`, straight through those points |
| `curve(a, b, { bend, label, via, … })` | a curved arrow; `bend` is how far its middle bows from the straight line, in px (default 40), to the left of the way it runs, negative to the right; with `via`, smooth through those points |
| `line([points], { turn, radius, labels, color, width, … })`, `track([points], …)`, `area([points], { fill, … })` | the drawn line: one long line through points, each passed level, upright, at an angle or straight on, turning in rounded right angles, smooth curves or straight; `track` is the same line thick, with a marker at every point; `area` closes it round and fills it, behind the page (The drawn line, below) |
| `depend(a, b, { color, dashed })` | a dependency on a time chart: from the end of a to the start of b, clear of every other dated element and of other dependencies |
| `draw.moveTo(p).lineTo(p).quadraticCurveTo(c, p).bezierCurveTo(c1, c2, p).closePath()` | any path, as on a canvas |
| `draw.arc(centre, r, fromDeg, toDeg)` | an arc; degrees clockwise from the right |
| `.style({ color, width, dashed, fill, head, tail, cap, join, casing })` | styles a `draw` path, which has no ends unless `head` or `tail` gives one; `fill` takes a token or any CSS colour, `color-mix()` of tokens included; `width: 0` fills it with no outline; `cap` and `join`: `round`, `butt`, `square`; `casing: 3` rims the line in the ground colour (`casingColor`) so it stays distinct where it crosses another |
| `shape('gateway parallel', p, { size, w, h, fill, stroke, width, dashed })` | a shape centred on a point, from the list above |
| `gate(p, 'G1', { fill, size })` | a red decision diamond with a label, for phase charts |
| `text(p, 'str', { size, weight, italic, color, anchor, halo, font, rotate })` | text centred on a point; `anchor`: `start`, `middle`, `end`; `halo: true` rims it in the colour under it, so a line through it does not cross the words; `font` a family named in `fonts`; `rotate` turns it by degrees about the point (`-90` runs it up an upright bar) |
| `icon(p, 'name', { size, color })` | an icon centred on a point; `color` paints a line icon or a one-colour icon of your own |
| `animate(target, keyframes, { duration, iterations, origin, … })` | moves an element or a drawn mark when the figure is shown, as `element.animate` does in a browser (see Motion) |

`draw` paths, `line`, `track`, `area`, `text`, `shape`, `icon`, `gate`, `arrow` and `curve` return the mark they drew,
for `animate`. Only a `draw` path takes `.style({…})`; `arrow`, `curve`, `connect`, `text` and
the rest take their style as options. `text` without `font` is set in the theme's Inter: name
the figure's family when it has another.

`a`, `b` and `p` take an element, an id, a selector, or a point; `connect` and `depend` join elements, so a routed line that must pass a point takes it as a `via` point.

Options of lines (`connect`, `arrow`, `curve`): `color` (a CSS colour, a token name:
`'teal'`, `'rust'`, or a custom property: `'var(--brand)'`), `width`, `dashed`, `dotted`, `head` and `tail` (`arrow`, `open`,
`circle`, `dot`, `diamond`, `open-diamond`, `slash`, `none`; `head` defaults to `arrow`, `tail`
to none), `both` (a head at each end), `arrow: false` (no head), `labelColor` (`true` for the
line's colour, or a colour), and `message: true` for a BPMN
message flow (dashed, an open circle at the source, an open arrowhead), `default: true` for a
BPMN default flow (a slash at the source) and `conditional: true` for a conditional one (an
open diamond at the source). `connect` also
takes `out` and `in` (`top`, `right`, `bottom`, `left`: the sides it leaves and enters),
`near: 'from'` or `'to'` (its label as close to that end as the space allows, rather than at
the line's middle),
`via: [points]` (waypoints it passes through; the label goes on the longest leg between them; a waypoint in line with the stops before and after it is a corner the line turns on; a waypoint may carry a mark, `{ "at": "gate.center", "mark": "ring" }`, as on a drawn line), `radius` (the corners' rounding in px, 6 by default: `"radius": 40` turns each jog into a soft S, routed and labelled as before), `"route": "direct"` (not routed: drawn exactly through its via points, as the drawn line is, its ends on the boxes' edges; below) and `flow: true` (see Motion).

### The drawn line

`line(points, options)` draws one long line through any number of points, in order (or, as
`connect` takes them, `line('a', 'f', { via: ['b', 'c', 'd', 'e'] })`): a flow
that climbs through stages, turns back, branches, loops round or runs beside another, with
nothing drawn by hand. The same line serves every drawn form:

- `track(points, options)`: drawn thick and smooth, with a marker at every point, as on a
  transit map.
- `area(points, options)`: closed round and filled (`fill`, `wash` by default; an outline only
  when given a `color`), behind the page (a box with a background covers it): a zone, a band, a
  beam of light. Straight between
  points by default, its corners rounded by `radius`; `turn: 'smooth'` makes a soft blob through
  them.
- `connect(a, b, { route: 'direct', via })`, in the script or as data: a connection drawn
  exactly through its via points, its ends on the boxes' edges, instead of routed round boxes.
- `arrow(a, b, { via })` and `curve(a, b, { via })`: straight, or smooth, through the points.

The points are elements (often empty ones placed in the page's grid, a station's name beside
them as page text) or points.

- **How it passes each point**: a point is `'id'`, an element, a point, or `{ at, dir, … }`, where
  `dir` is `'h'` (level), `'v'` (upright), an angle in degrees clockwise from the right (`0` →,
  `90` ↓, `45` ↘, `-90` ↑) or `'through'` (straight on, at whatever angle the points before and
  after lie). By default the line passes each point level or upright, whichever is nearer the
  way it runs there; `dir` among the options sets that default for every point.
- **How it turns between points**: `turn: 'round'` (right angles with rounded corners of
  `radius`: one corner where the two directions meet, out-across-on where they run side by
  side; the default of `line` and `connect`), `'smooth'` (curves that leave and arrive in each
  point's direction; the default of `track`) or `'straight'` (straight to each point, its
  corners rounded by `radius`, none by default; the default of `arrow` and `area`).
- **Width**: `width` for the whole line (`line` 1.5, `track` 6), or a width per point,
  `{ at: 'b', width: 14 }` or `widths: [2, 14, 6]`: the line swells and narrows between them,
  easing from one width to the next, and an arrow's point grows with it. A width is a quantity
  (volume, people, traffic): say what it measures in the key or a label.
- **Marks**: `{ at, mark, icon, color, size }` marks a point: `ring`, `dot`, `end` (a ring with a
  dot), `diamond`, `none`; `icon: 'ph:bell'` sits in a ring, or in the `diamond` or `dot` the
  point names (`{ at: 'tests', mark: 'diamond', icon: 'ph:flask' }`, a check with its icon). A track marks every point (the first a
  dot, the last an end, the rest rings) unless `stations: false`; a line marks only the points
  that ask. Every line lies under every mark, so a branch leaves from beneath its point.
- **Labels**: `label` on the middle leg, or `labels: ['fail', null, { text: 'above 2%', side:
  'below' }]`, one per leg (point to point), on the leg's longest straight run: above a level
  run, beside an upright one, off a slanting one on its upper side; `side` is `above`, `below`,
  `left` or `right`; `along: 0.2` puts it a fraction of the way along its leg instead, clear
  of whatever the leg's middle passes; `labelColor: true` sets them in the line's colour.
- **The line**: `color`, `dashed`, `casing` (a rim of the ground colour where it crosses
  another line; it stops short of the line's ends and arrowhead), `head` and `tail` (`line`,
  `arrow`, `curve` and `connect` end in an arrow, `track` in none; `arrow: false` drops it),
  `attach: 'edge'` (ends on an element's edge rather than its middle, as a connection's do),
  `flow: true` (gaps and a dot travel along it, as on a routed line; see Motion) and
  `layer: 'back'` (behind the page, the default of `area`; `shape` and `text` take it too).

```js
area([el('van').topLeft.move(-20, -20), el('door').topRight.move(20, -20), el('door').bottomRight.move(20, 20), el('van').bottomLeft.move(-20, 20)], { radius: 14 });
track(['depot', 'sorting', 'van', { at: 'door', mark: 'diamond' }, 'neighbour', 'delivered'], { widths: [12, 10, 6, 6, 4, 4] });
track(['door', { at: 'locker', icon: 'ph:package', color: 'amber' }], { color: 'amber', width: 4, turn: 'round', stations: false, labels: ['nobody home'] });
connect('author', 'archive', { route: 'direct', via: [{ at: 'gate', mark: 'diamond' }], labels: ['submits', 'files'] });
```

Drawn lines are checked like routed ones: one through the page's text or through another
line's label is reported (`warning: line-through-text`), and so is a drawn text or a leg label
on another text (`warning: text-overlap`).

## Lines

- `connect` finds its own way. Every box with a background, a border or a shape blocks it,
  and so does text outside boxes (a heading in the way makes it detour: move or align the
  heading clear of the line), a group's title among them: in a narrow group a centred title
  stands where lines drop in from above, so set it to the left or below the items. A box that holds other boxes in the HTML lets it in to reach
  them, and so does a container it connects to: the line ends on the container's border.
  These do not block: a box painted behind boxes it does not hold (a lane's background in
  the same grid cells), a full-width header strip without an id, up to 48px tall, and a
  lane: a box as wide as its parent, with one as wide above or below it and no border all
  round, which a line between lanes crosses straight. A framed box (a subnet) stays a box
  that lines keep out of unless they connect into it. The
  script's straight lines count as taken, so `connect` keeps off them.
- Lines that share a side meet it straight across from their other ends, when each other end
  lies across from the side with 16px or more between them (message flows into a wide pool,
  three boxes beside a tall one); otherwise they split it evenly: one at the middle, two at a
  third and two thirds, n at k/(n+1), ordered so they do not cross. A line alone on two facing sides
  runs straight when both ends fit in the middle 80% of their sides. Lines into (or out of)
  one box with the same label and style merge into one trunk with one label. Two boxes line up only when they share a grid row
  or column: put boxes that a straight line joins in one grid (or a `subgrid`), rather
  than nudging one with margins.
- It keeps 6px from boxes, so it passes through any gap wider than 12px. A labelled line
  needs a gap wider than its label (about 7px per character at the default size).
- Where it takes a way you do not want, give it `via` points (from elements: `mid(a.right,
  b.left)`) or `out`/`in` sides; do not fall back to `draw` with offsets.
- `arrow` and `draw` go exactly where you say: use them when the way is obvious (straight
  down a column, along a band).
- The script's drawings paint above the page, except those given `layer: 'back'` (an area by
  default), which lie behind it: a line that passes behind boxes (a spine through a row of
  cards) is a drawn line with `layer: 'back'`.

## Motion

A figure shown in a browser can move: in a README or a doc (the SVG as an image), on its
own, and in a page that embeds it. Motion needs no script.

- `"flow": true` on a connection: gaps move along the line in its direction, and a dot
  travels it, at one speed for every line. It shows which way something flows, where an
  arrowhead only states it.
- `data-step="1"`, `"2"`… on any element: the elements appear in that order, once, half a
  second apart; a line appears with the later of its two ends, and an element inside a
  stepped box appears with the box. The steps tell a story: a request's path, waves of a
  migration, before and after.

- `animate(target, keyframes, options)` in the drawing script moves anything else, as
  `element.animate` does in a browser. The target is an element (an id, a selector, a box)
  or a mark the script drew. A keyframe takes `opacity`, `rotate` (a number is degrees),
  `translate` (a number, or `[dx, dy]`, in px) and `scale`, with `offset` (0 to 1, spread
  evenly when left out) and `easing`. The options: `duration` and `delay` in ms,
  `iterations` (`Infinity` for ever), `easing` (`linear` unless told), `direction`, `fill`,
  and `origin`, the point it turns and scales about (`'50% 0%'` of its box, `'left top'`,
  or a point). An animated `rotate`, `translate` or `scale` adds to the element's own CSS
  transform, so keyframes that start at `rotate: 0` move an element tilted with
  `transform: rotate(-6deg)` from where it rests. Keyframes can come from a model the script
  runs: animations with one duration stay in step, so a pendulum can swing while a playhead
  crosses its trace.

  ```js
  animate('bob', angles.map((a, i) => ({ offset: i / (angles.length - 1), rotate: a })), { duration: 2600, iterations: Infinity, origin: '50% 0%' });
  ```

The still figure is complete without the motion, and is what a PNG, a print, PowerPoint
or Inkscape shows: the moving marks are drawn on top of it and start hidden, and the
reveal ends where the still is, and an animated element rests where the layout put it. A
reader who asks for reduced motion sees the still. Move
one thing per figure, the one that carries its point: motion draws the eye before anything
else does.

To check the motion, render with `--frames 0,600,1800`: one PNG of the moving figure as it
stands at each time after it is shown (`<name>-600ms.png`), every animation paused there. Look
at a frame early in each movement and one at its end.

## Problems

| Problem | Fix |
|---|---|
| `script-error` | the message and the script's line say what failed (an unknown id, a value that is not a point) |
| `unknown-shape`, `unknown-icon` | use the suggested name |
| `image-missing` | the `<img>` did not load: fix its path, relative to the diagram file |
| `unroutable` | the line has no way through: widen a gap, or give it `via` points |
| `override-ignored … by=x` | the side is blocked by `x`: choose another side |
| `label-crowded` | widen the gap the line runs through, or shorten the label |
| `short-end` | an arrowhead sits on a bend right before its box: give the line room there (a wider gap, other sides, `via`) |
| `lines-overlap` | two lines share a stretch and read as one: give one `via` points or other sides |
| `page-overflow` | the content is wider than `width`: widen `width`, or narrow the columns |
| `text-overlap` | two texts of the page collide, quoted in `texts`: give one more room, or move one. A drawn text or a track's leg label on another text is a warning: move it, or give the label another `side` |
| `line-through-text` | a line runs through a text it does not belong to (a VNet's title, a heading): widen the gap, move the title, or give the line `out`, `in` or `via`. A drawn line or track through text is a warning: move the text, or a stop or point further out |
| `text-cut` | a line's label or a script's `text` reaches past the page's edge, where the SVG cuts it: move it in, or give the page room |
| `warning: flow-missing` | a BPMN step with an id that no sequence flow reaches (`no flow reaches it`) or leaves (`no flow leaves it`): a flow left out of the list. A start event and a boundary event need only a flow out, an end event only one in; message flows do not count, and steps in a `key` are left alone |
| `marker-overlap` | a task's label runs under its type's marker in the top-left corner: keep the task's default 26px `padding-left` (a `padding` rule of yours takes it back), or shorten the label |
| `warning: marker-light` | a throwing event's marker (an end event's, an intermediate event's with `throw`) stands out from the event's fill by less than 4.5:1, so it does not read as BPMN's dark, filled marker: set `--marker` on the event (`var(--ink)`, or a darker shade of its colour) |
| `unknown-line` | a line joins `"line:<id>"` and no line has that `id` (the suggestion is the nearest), or that line has no straight run long enough to join |
| `warning: path-empty` | a drawn path has a start and nothing after it (its two ends met, or a point was missing), so nothing is drawn: check the points it was given |
| `warning: box-overflow` | a box, an icon or a line of text sticks out of the drawn box that holds it (a node wider than its group, a word wider than its card): widen the holder or narrow what is inside. A warning: the render passes, and when the overflow is meant, leave it. What is placed with `position: absolute` (a badge on a corner, a timer on a task's edge) is not reported |
| `label-ambiguous` | another line comes nearly as close to a label as its own line (nearer than three times its gap, and within 24px), with the label between them: a reader gives a label to the nearest line, so it may read as the other's. Give the line a level run with room above it (a label's best place), move the lines apart, or set `near` |
| `mark-near-end` | a mark drawn on a line (a crossing on a zone's edge) leaves the arrowhead or start next to it less than 16px of line (8px without a head), so the line between them cannot be seen: move that item further from the mark |
| `warning: detour` | a line between two items that share a column or row goes round, because a text (a group's title, as a rule) stands in its straight way: the warning names it. Move it below the items (`order: 9` on the `<h4>`), to the far end (`justify-end`) when it is short, or move the items |
| `warning: item-alone` | in a figure of connected items, an item that no line reaches (nor a group that holds it), no badge names and no drawn arrow ends at: a reviewer asks what it is for. Connect it, put its icon as a `badge` on what uses it, or say in the note why it stands alone |
| `warning: off-centre` | two connected items nearly share a column or row, so the line between them meets one away from its centre, or steps aside by `by`: a near miss reads as a mistake. Line up their centres (one grid column or row, matching widths, `justify-self` or `align-self: center`). Lines that share a side of an item (a fan, a merge), boxes that hold other named boxes, lines from the side into an icon above its name, and lines more than 64px from an item's centre (a long bar met at one end) are not reported |
| `warning: text-small` | the figure is wider than a page shows one (about 880px), and the size most of its text is set in would read under 9px there: `labels` is that size, `shown` what it becomes. Set `:root { --text-size: … }` to the size the hint names, which raises every default size, or narrow the figure. A slide, a printed page or a figure opened at full size is read at its size: leave it there |
| `bad-attribute`, `bad-option` | a value that is not allowed (`width=1200px`, a `head` name, a side that is not `top`, `right`, `bottom` or `left`) |
| `warning: class-taken` | a class of yours shares a building block's name, and part of the block's look (named in `keeps`) stays under your rule: set those properties, or rename your class |
| `warning: font-missing` | a Google family could not be loaded (a misspelt name, or offline on its first use), or an `@font-face` file could not be read: check the name on fonts.google.com, or the file's path from the diagram file; the text falls back to the theme's font |
| `unknown-utility` | a class that reads like a utility and means nothing: use a theme colour (`bg-wash`) or a bracket value (`bg-[#eef]`) |
| `plain-script` | a `<script>` without a type would run in the browser: write `<script type="graphally">` |

The script's gates and icons are not checked for overlap with each other: look at the PNG.
The render's summary counts crossings: lines crossing lines. A crossing is not a problem,
but fewer read better; rearranging the grid or giving a line `out`/`in` or `via` removes one.

Designing any figure: `design.md`; slides, print and posts: `infographics.md`; fonts: `fonts.md`;
icons: `icons.md`. Techniques, each with a complete example: `network.md`, `hierarchy.md`,
`process.md`, `sequence.md`, `plan.md`, `charts.md`, `documents.md`, `terraform.md`.
