# The format

A graphally diagram is a web page. Inside `<diagram>` you write HTML and CSS; the browser lays the page out as it would any page, and graphally reads where every box landed and writes the result as SVG. A source has three parts, and none of them holds a coordinate:

- **The page**: HTML elements styled with CSS. Every element is a box the browser places, and `shape="…"` draws one as a flowchart or BPMN shape.
- **The connections**: a JSON list of which element joins which. graphally routes each line around the boxes and places its label.
- **Scripts**, for what the page cannot say. A plain `<script>` runs _before_ layout, as in a browser, and makes elements: repeated items, bars placed by their dates, the rows of a sequence diagram. A `<script type="graphally">` runs _after_ layout and draws the marks no box gives (a track, a ring, a bracket), taking every point from an element.

```html
<diagram width=1000>
<div class="grid grid-cols-4 gap-10 items-center justify-items-center">
  <i shape=start id=placed></i>
  <div shape=task id=check>Check stock</div>
  <i shape="gateway exclusive" id=in-stock></i>
  <div shape=cylinder id=orders>Orders DB</div>
</div>
<script type="application/json">
[
  ["placed", "check"],
  ["check", "in-stock"],
  { "from": "in-stock", "to": "orders", "label": "in stock" }
]
</script>
</diagram>
```

The grid puts four items in one row, each centred in its column. The start event and the gateway are empty `<i>` elements, so each takes its shape's own size, and the task and the database are sized by their text. The first two connections use the short form, `["from", "to"]`; the third is an object, which can carry a label and any other option.

Each tool below does only what the ones above it cannot, so reach for them in this order:

| To… | use |
| --- | --- |
| place boxes in rows, columns and grids | HTML structure and utility classes: `flex justify-center gap-6` |
| say what no class can | plain CSS in a `<style>` |
| make repeated elements, turn dates into grid columns or messages into rows | a plain `<script>`, before layout |
| draw marks no box gives: tracks, rings, leaders, brackets, slabs | the drawing script, after layout |

Any form a page can hold renders; `design.md` is about choosing one. This page covers what every diagram uses. A topic of its own has its own page: BPMN and standard flowcharts in `process.md`, dates in `plan.md`, sequence diagrams in `sequence.md`, icons in `icons.md`, fonts in `fonts.md`, motion in `motion.md`.

## Contents

- [The page](#the-page): size, layout, what is drawn, colours, background and themes
- [Shapes](#shapes)
- [Classes and icons](#classes-and-icons): utility classes, graphally's own classes, shorthands kept for older files, icons
- [Before layout](#before-layout): a plain script, the helpers
- [Connections](#connections)
- [Changing a diagram](#changing-a-diagram): moving one element, the edit command
- [The script](#the-script): boxes and points, every call and option, [the drawn line](#the-drawn-line)
- [How lines find their way](#how-lines-find-their-way)

## The page

### Size and text

`width` on `<diagram>` sets the page's width in px, 1200 by default. The SVG adds a 24px margin on every side, painted with the diagram's background. The page grows to hold its top-level elements whole, their padding included, and whatever the script draws beyond them.

`--text-size` is the size the theme's text sizes follow: names, `<small>` lines, titles, keys and line labels scale together from it. It is 13px by default; `:root { --text-size: 16px }` enlarges them all. A size you set in a rule of your own stays as you set it.

### Layout

Any CSS layout works: grid (with `grid-column: span 2` and `subgrid`), flexbox, `position: absolute` inside a `position: relative` box, margins and padding. Elements paint in page order, as in a browser: a later sibling covers an earlier one, and `z-index` changes that as it does in a browser.

**Text that takes no room.** A title, caption or note that belongs beside boxes but must not move them hangs from a `position: relative` parent with `position: absolute`: `bottom: 100%` puts it above the parent, `top: 100%` below it. Centring and rows then count only the boxes, and the lines into them run straight: a column's heading no longer pushes its cards below the box they connect to. Nothing makes way for it either, so leave it room.

### What is drawn

graphally draws what CSS paints:

- **Boxes**: backgrounds and `linear-gradient()`, borders (solid, dashed or dotted, set per side), `border-radius`, `box-shadow`, `outline`, `clip-path: polygon(…)`, `overflow: hidden` with `text-overflow: ellipsis`, `transform`, `rotate` and `scale`, `::before` and `::after`, and shapes. A box with a fill or a border that the layout leaves no width or height is reported (`zero-size`): it would draw nothing. A shape lays its children out as a plain box does: a block child with no width of its own fills the shape's content width.
- **Text**: its font, size, weight, style and colour, `text-transform`, `letter-spacing`, underline and line-through, list bullets, and text turned on its side for a lane's or a band's name (`writing-mode: sideways-lr` reads upward, `vertical-rl` downward).
- **Pictures**: `<icon>` ([Icons](#icons)), `<img src="logo.svg">` with a path relative to the diagram file, and inline `<svg>`, each sized with CSS like any element. The SVG holds the image itself, so it travels with the file.

So a component's own CSS carries over: a card's shadow, a badge's dot made with `::before`, a truncated name, a chevron turned with `rotate(45deg)`.

A few things are not drawn, and are drawn in the script instead: inset shadows, radial and conic gradients, background images, any `filter` but `grayscale()`, letters stacked upright (`text-orientation: upright`), and a different radius per corner (every corner takes the top-left one: round and clip a container with `overflow: hidden` instead).

### Colours

Any CSS colour works. The theme's tokens also change with the dark theme:

| Token                                                                           | For                                |
| ------------------------------------------------------------------------------- | ---------------------------------- |
| `--ink`                                                                         | text                               |
| `--muted`                                                                       | secondary text                     |
| `--line`                                                                        | borders                            |
| `--rule`                                                                        | light separators and section rules |
| `--wire`                                                                        | connections                        |
| `--card`                                                                        | a card's fill: white               |
| `--wash`                                                                        | a pale grey fill                   |
| `--bg`                                                                          | the figure's background            |
| `--woad` (blue), `--rust` (red), `--teal`, `--green`, `--purple`, `--amber`     | strong colours                     |
| `--lane-a` (blue), `--lane-b` (green), `--lane-c` (purple), `--lane-d` (orange) | pale fills                         |

A literal colour, such as `#0b3d2e`, stays as written in both themes. Custom properties of your own (`:root { --brand: #0b3d2e }`) work as in any page, in CSS and as colours in the drawing script and the connections. A brand palette redefines the tokens themselves in `:root` (`--woad: #0b5fff`): the light copy takes them, and the dark copy keeps the dark theme's.

### Background and themes

Every figure paints its own background, the theme's `--bg`: white, for a document. `background="#fff"` on `<diagram>` sets another colour, and `background="none"` removes it, which suits a README, whose page is white or one of GitHub's darks. With no background, whatever is painted in `--bg` (a label's halo, a line's casing) is cut through to the page, so it matches any of them.

`theme=dark` on `<diagram>` draws the dark theme, and `render --themes` writes both copies, `diagram.svg` and `diagram-dark.svg`; use the tokens for colours, so the dark copy follows. A GitHub page shows the copy for its reader's GitHub theme when the two images' addresses end in `#gh-light-mode-only` and `#gh-dark-mode-only`.

### Headings, fonts, several diagrams

A heading is page text like any other: `<h2 class="text-2xl font-semibold">` and a `<p class="text-muted">` under it. `fonts="Barlow:400,600"` loads Google fonts, and an `@font-face` rule in the `<style>` loads a font file of your own; both are embedded in the SVG (`fonts.md`).

A file may hold several `<diagram>` elements among HTML of its own (a report, a wiki page). Each keeps its `<style>`, scripts, connections and ids to itself, and the page's CSS does not reach into it.

## Shapes

`shape="…"` on any element draws it as that shape. The element stays a box in the layout, sized by its content and your CSS: its background is the shape's fill, and its border the outline (`border-style: dashed` dashes it; `border: 0` removes it). A shape starts with a white fill, a 1.5px ink outline and its content centred.

A shape's padding fits a label: a slanted shape (`hexagon`, `parallelogram`, `trapezoid`, `chevron`) keeps about 30px a side clear of its slanted edges, taken from the width you set, so a narrow one wraps its label or grows. A small shape sets its own padding (`padding: 4px 12px`); a mark with no text takes `padding: 0; min-height: 0` with its width and height.

Names in brackets are other names for the same shape.

| Shapes |  |
| --- | --- |
| `rect`, `rounded`, `stadium` (`pill`, `terminator`), `ellipse`, `circle` | basic: on an element, `rounded-lg` and `rounded-full` do the same; for the script's `shape()` and a flowchart's terminal |
| `diamond` (`decision`), `hexagon`, `triangle`, `parallelogram` (`io`), `trapezoid` | geometric |
| `semicircle` | the top half of an ellipse filling the box: twice as wide as high is a half disc |
| `chevron`, `chevron-start` | phase bars: a notch and a point; a flat start and a point |
| `arrow-right`, `arrow-left`, `arrow-up`, `arrow-down` | block arrows |
| `cylinder` (`database`, `data-store`), `cylinder-h` (`queue`) | stores |
| `document`, `documents`, `note` (`data-object`), `callout`, `cloud` | documents and notes |
| `manual-input`, `predefined`, `delay`, `off-page` | flowchart (`process.md`) |
| `task`, `subprocess`, `start`, `event`, `end`, `gateway`, `annotation`, `group` | BPMN; the words after the name choose a marker: `gateway exclusive`, `end message` (`process.md`) |
| `cycle` (`repeat`, `loop`) | a repeat badge: a ring with two chasing arrows, 28px |

## Classes and icons

### Utility classes

Utility classes have Tailwind's names; write them on the element, with no `<style>`: `flex`, `grid grid-cols-3`, `flex-col`, `justify-center`, `justify-between`, `items-center`, `self-end`, `place-items-center`, `gap-6`, `gap-x-20`, `p-4`, `px-6`, `mt-10`, `mx-auto`, `w-40`, `w-full`, `max-w-xs`, `col-span-2`, `col-start-3`, `col-span-full`, `row-span-2`, `grid-cols-subgrid`, `relative`, `absolute`, `text-center`, `font-semibold`, `uppercase`, `rounded-lg`, `border`, `border-2`, `border-dashed`.

The spacing scale is Tailwind's: one step is 4px, so `gap-6` is 24px. Square brackets take any value, with an underscore standing for a space: `w-[130px]`, `grid-cols-[160px_repeat(7,1fr)]`, `col-[2/-1]`, and any property: `[grid-template-areas:'names_bars']`.

Colours are Tailwind's palette (`bg-blue-50`, `text-slate-500`, `border-red-600`, `bg-teal-500/20`) or the theme's tokens (`bg-wash`, `bg-card`, `text-muted`, `border-rust`); both change with the dark theme. Text sizes follow `--text-size`: at its default 13px, `text-xs` is 11px, `text-sm` 11.5px, `text-base` 13px (a label), `text-lg` 15px, `text-xl` 17px, `text-2xl` 22px, and all of them grow with it. Tailwind's `animate-spin`, `animate-ping`, `animate-pulse` and `animate-bounce` play (`motion.md`).

A class that reads like a utility but means nothing here (`bg-blue-450`, `md:flex`, `animate-wiggle`, a typo) is reported as `unknown-utility`. A class you style in your own `<style>` is never reported.

### graphally's own classes

Everything else is Tailwind; these three mean something to the engine.

| Class | Is |
| --- | --- |
| `figure` | an icon over its name, with a `<small>` line under it and no frame: the item of a topology. Lines meet its icon, and one without an icon among siblings that have one keeps the icon's room, so the names line up |
| `badges` | a row of `badge` icons, after a `figure`'s icon at its top-right corner: the shared services an item uses |
| `disabled` | a part that is there but does not run (switched off, kept for rollback, not yet live): grey and dashed, and so is every line to or from it. `"disabled": true` does the same to one line; CSS `opacity` or `filter: grayscale()` is drawn as written |

A key is a plain flex row, each sample an `<i>` drawn as its line or fill: `<div class="flex gap-8"><span class="flex items-center gap-2"><i class="w-8 border-t-2 border-dashed border-rust"></i>stops the release</span><span class="flex items-center gap-2"><i class="h-3 w-5 rounded-sm border border-dashed border-muted"></i>outside our control</span></div>`.

### Shorthands kept for older files

Older files use these; they still render, and a new figure writes what is beside them.

| Older files write | A new figure writes |
| --- | --- |
| `class=node` (`accent`, `external`), `tile`, `card`, `box`, `pill`, `tag`, `banner` | a frame in utilities: `flex items-center gap-3 rounded-md border border-ink bg-card px-3 py-2`, `rounded-full px-3 py-1` |
| `class=group` (`dashed`, `external`, `plain`, `vnet`, `subnet`, `region`), `band` | a wrapper: `flex flex-col gap-4 rounded-xl border border-line bg-wash p-4` with an `<h4 class="text-xs font-semibold text-muted">` (`network.md` for networks) |
| `accent`, `external` on a `figure` | `text-woad font-semibold`, `text-muted` |
| `class=key`, `swatch` | the flex row above |
| `shape=rounded`, `stadium`, `ellipse`, `circle` | `rounded-lg`, `rounded-full`, `aspect-square rounded-full` |
| `title`, `subtitle` on `<diagram>` | an `<h2>` and a `<p>` |
| `"both": true`, `"arrow": false` | `"tail": "arrow"`, `"head": "none"` |
| `"route": "direct"` with `via` | `arrow(from, to, { via })` or `line(…)` in the drawing script |
| `<script type="graphally" before>` with `root`, `el`, `all`, `make` | a plain `<script>`: `document.querySelector`, `document.createElement` |

These class names stay taken, and so are the sequence helper's (`seq`, `msg`, `num`, `guard`, `lifeline`, `activation`, `frag-…`): a class of your own with one of them gets its look too, so name yours differently (`lane`, not `band`). The render warns `class-taken` where your rule leaves part of a block's look standing.

### Icons

`<icon name="…">` places an icon, sized and coloured with CSS: Azure and AWS services by loose names (`app service`, `kv`, `lambda`), generic things (`user`, `database`), Phosphor line icons for any other idea (`ph:rocket-launch`), or a company's own set (`icon-sets="acme: ../brand/icons"` on `<diagram>`, then `acme:shield-check`). An unknown name is reported with the nearest names. The sets, the names and your own: `icons.md`.

## Before layout

A plain `<script>` runs once before layout, as a browser runs it, with the page above it already read: `document.querySelector('#steps')`, `document.createElement('div')`, `append`, `classList`, `dataset`, a loop over a list. What it makes is drawn like anything written in the page, and can be connected by its `id`.

```html
<div id=steps class="flex gap-6"></div>
<script>
  for (const name of ['Plan', 'Build', 'Ship']) {
    const step = document.createElement('div');
    step.id = name.toLowerCase();
    step.className = 'rounded-md border border-line bg-card px-4 py-2';
    step.textContent = name;
    document.querySelector('#steps').append(step);
  }
</script>
```

It can also call the helpers, which place elements from data before layout:

| Call | Does |
| --- | --- |
| `timeline('#plan')` | turns dates into grid columns and places each dated element in its columns (`plan.md`) |
| `schedule()` | works out dates from durations and dependencies; `timeline()` runs it itself, so call it alone only without a timeline |
| `sequence('#seq')` | turns messages into rows, with lifelines and fragments (`sequence.md`) |

What the helpers make are plain elements with classes, styled like everything else.

## Connections

A connection is a line from one element to another, routed around the boxes. Connections are data: a `<script type="application/json">` inside the diagram holds their list. Each entry is either the short form, `["from", "to", "label"]` with the label optional, or an object:

```json
{ "from": "api", "to": "db", "label": "writes", "dashed": true, "out": "bottom" }
```

An object takes any option of `connect` in the drawing script ([Line options](#line-options)). A via point is an element's named point, `"id.anchor"` (`"db.top"`, `"gate.center"`), or `[x, y]`.

**One to many.** `"from"` or `"to"` may be a list: `{ "from": "lead", "to": ["design", "build", "test"], "out": "bottom", "in": "top" }` draws one bundle with a shared trunk, the bus of an org chart. With `"in": "left"` on children stacked in a column, the same entry draws a comb.

**Keys.** A connection is known by its key: its `"id"`, or else `from->to`, with `#2` for a second line between the same two elements. Give an `id` to a line you will refer to.

**A line onto a line.** `"to": "line:<id>"` ends a line on the line with that `id`, square to it where it comes nearest. A BPMN annotation joins the flow it explains this way: `{ "from": "note", "to": "line:cheap", "dotted": true, "head": "none" }`.

**Labels** are set in the theme's small type unless the diagram says otherwise: `:root { --line-label-font: 600 15px 'IBM Plex Sans', sans-serif; --line-label-color: #31475e }`. One line's label takes its line's colour with `"labelColor": true`, or a colour of its own with `"labelColor": "rust"`.

## Changing a diagram

`nudge="dx,dy"` on any element moves it that many px from where the layout put it, and the lines follow: `<div class=card id=db nudge="0,20">` is 20px lower. A nudge corrects the layout; to place something properly, change the grid.

Edit the file, or let `edit.mjs` make the change; it keeps the rest of the file as written:

```sh
node ${CLAUDE_SKILL_DIR}/scripts/edit.mjs diagram.html --move db 0,20 --connect audit db "archives" --unline 'api->queue'
```

`--move id dx,dy` adds to an element's nudge; `--connect from to "label" '{json}'` adds a connection; `--line 'from->to' '{json}'` merges options into one (`null` removes an option); `--unline` removes one; `--lines` prints them with their keys; `--diagram id` chooses the diagram in a file of several. Quote a key: `>` is a redirection to the shell. `--edits '[…]'` applies edits written as JSON (`text`, `attr`, `cell`, `place`, `remove`, `duplicate`, `insert`, `wrap`, `unwrap`, `style`, `rule`), listed with their fields at the top of `scripts/lib/edits.mjs` and `scripts/lib/edits/structure.mjs`.

Render again afterwards, without `--recompute`: every line keeps the sides it used in the previous SVG, so only what changed moves. `--recompute` routes everything afresh.

## The script

The drawing script, `<script type="graphally">`, runs after the page is laid out and draws what is not a plain connection. Give it that type: a plain `<script>` runs before layout ([Before layout](#before-layout)), where there are no boxes yet.

### Boxes and points

After layout, every element has a box: the rectangle the browser gave it. A box has named points, and the script takes every position from them, so nothing in it is a measured coordinate.

| Write | Gives |
| --- | --- |
| `el('id')`, `el('.selector')` | an element's box |
| `all('.selector')` | every matching element's box, in page order |
| `box.x`, `box.y`, `box.w`, `box.h` | its top-left corner, width and height, in px |
| `box.center`, `box.top`, `box.right`, `box.bottom`, `box.left` | its centre and the middle of each side, as points: the right edge is `box.right.x` |
| `box.topLeft`, `box.topRight`, `box.bottomLeft`, `box.bottomRight` | its corners |
| `box.at('top', 0.25)` | the point a fraction of the way along a side |
| `box.el` | the element itself: `box.el.dataset`, `box.el.matches('.reply')` |
| `point.x`, `point.y` | its coordinates |
| `point.up(distance)`, `point.down(…)`, `point.left(…)`, `point.right(…)` | a new point, that far away |
| `point.move(across, down)` | a new point, moved by both |
| `pt(x, y)` | a point |
| `mid(from, to)` | the point halfway between |
| `lerp(from, to, fraction)` | the point that fraction of the way |

Wherever a call below takes a place (`from`, `to`, `point`), it takes an element, an id, a selector or a point. `connect` and `depend` join elements, so a routed line that must pass a point takes it as a `via` point.

### Lines

| Call | Draws |
| --- | --- |
| `connect(from, to, options)` | a line routed around the boxes, as a connection in the data is; `connect(from, to, 'reads')` gives the label alone |
| `arrow(from, to, options)` | a straight arrow between the facing sides of two boxes, its label beside its middle; with `via`, straight through those points |
| `curve(from, to, options)` | a curved arrow; `bend` is how far its middle bows from the straight line, in px (40 by default), to the left of the way it runs, or to the right when negative; with `via`, smooth through those points |
| `line(points, options)`, `track(points, options)`, `area(points, options)` | the drawn line, one long line through many points: `track` draws it thick with a marker at every point, `area` closes it round and fills it ([The drawn line](#the-drawn-line)) |
| `depend(from, to, { color, dashed })` | a dependency on a time chart, from the end of one bar to the start of another (`plan.md`) |
| `draw.moveTo(point).lineTo(point).quadraticCurveTo(control, point).bezierCurveTo(control1, control2, point).closePath()` | any path, as on a canvas |
| `draw.arc(center, radius, startAngle, endAngle)` | an arc, its angles in degrees clockwise from the right |

### Marks

| Call | Draws |
| --- | --- |
| `shape('gateway parallel', point, { size, w, h, fill, stroke, width, dashed })` | a shape from [the list](#shapes), centred on the point: `size` for both sides, or `w` and `h` |
| `gate(point, 'G1', { fill, size })` | a red decision diamond with a label, for phase charts |
| `text(point, 'words', { size, weight, italic, color, anchor, baseline, halo, font, rotate })` | text at the point, as SVG's `<text>` sets it (below) |
| `icon(point, 'name', { size, color })` | an icon centred on the point; `color` paints a line icon, or a one-colour icon of your own |
| `animate(target, keyframes, options)` | an element or a drawn mark, moving when the figure is shown (`motion.md`) |

`text` stands as SVG's `<text>` does: its baseline on the point and its words starting there. `anchor` is `start` (the default), `middle` or `end`; `baseline: 'middle'` centres the words on the point across their height; `halo: true` rims the words in the colour under them, so a line through them does not cross the letters; `font` is a family named in `fonts` (without it, the theme's Inter); `rotate` turns the text by degrees about its point (`-90` runs it up an upright bar).

Every call that draws a mark returns it, for `animate`: `draw` paths, `line`, `track`, `area`, `text`, `shape`, `icon`, `gate`, `arrow` and `curve`.

### Styles

A `draw` path takes its style from `.style({ … })`; every other call takes its style as options. A path has no ends unless `head` or `tail` gives it one.

| `.style` option | Does |
| --- | --- |
| `color`, `width`, `dashed` | the stroke |
| `fill` | a fill: a token or any CSS colour, `color-mix()` of tokens included; with `width: 0`, no outline |
| `head`, `tail` | an end, from the list under Line options |
| `cap`, `join` | `round`, `butt` or `square` |
| `casing: 3` | a rim in the ground colour (or `casingColor`), so the line stays distinct where it crosses another |

### Line options

`connect`, `arrow` and `curve` take these options:

| Option | Does |
| --- | --- |
| `label` | the line's label |
| `labelColor` | `true` sets the label in the line's colour; or give a colour |
| `color` | a token's name (`'teal'`, `'rust'`), a Tailwind palette name (`'red-600'`, `'slate-500/40'`), a custom property (`'var(--brand)'`) or any CSS colour; a name that is none of these is reported |
| `width`, `dashed`, `dotted` | the stroke |
| `head`, `tail` | the ends: `arrow`, `open`, `circle`, `dot`, `diamond`, `open-diamond`, `slash` or `none`; `head` is `arrow` by default, `tail` none, so `"tail": "arrow"` gives a head at each end and `"head": "none"` none |
| `message: true`, `default: true`, `conditional: true` | BPMN's message, default and conditional flows (`process.md`) |
| `flow: true` | gaps and a dot moving along the line (`motion.md`) |

`connect`, and a connection in the data, also take:

| Option | Does |
| --- | --- |
| `out`, `in` | the sides it leaves and enters: `top`, `right`, `bottom` or `left` |
| `near: 'from'`, `near: 'to'` | puts its label as close to that end as the space allows, rather than at the middle, and at least 6px clear of the box |
| `via: [points]` | waypoints it passes through, its label on the longest leg between them; a waypoint may carry a mark, `{ "at": "gate.center", "mark": "ring" }`, as on a drawn line |
| `radius` | the corners' rounding in px, 6 by default; `40` turns each jog into a soft S |

### The drawn line

`line(points, options)` draws one long line through any number of points, in order: a flow that climbs through stages, turns back, branches, loops round or runs beside another. It also takes its points as `connect` does, two ends and the stops between: `line('start', 'finish', { via: ['review', 'test'] })`. The same line serves every drawn form:

- `track(points, options)` draws it thick and smooth, with a marker at every point, as on a transit map.
- `area(points, options)` closes it round and fills it (`fill`, `wash` by default) behind the page: a zone, a band, a beam of light. It has an outline only when given a `color`, and runs straight between points unless given `turn: 'smooth'`.
- `arrow(from, to, { via })` and `curve(from, to, { via })` run straight, or smooth, through the points.

The points are elements (often empty ones placed in the page's grid, with a station's name beside them as page text) or points. The options:

- **How it passes each point.** A point is an id, an element, a point, or `{ at, dir, … }`, where `dir` is `'h'` (level), `'v'` (upright), an angle in degrees clockwise from the right (`0` →, `90` ↓, `-90` ↑), or `'through'`, straight on. By default the line passes each point level or upright, whichever is nearer the way it runs there; `dir` among the options sets that for every point.
- **How it turns.** `turn: 'round'` makes right angles with rounded corners of `radius` (the default of `line` and `connect`); `'smooth'` draws curves (the default of `track`); `'straight'` runs straight to each point (the default of `arrow` and `area`).
- **Width.** `width` sets the whole line's width (`line` 1.5, `track` 6). A width per point, `{ at: 'review', width: 14 }` or `widths: [2, 14, 6]`, makes the line swell and narrow between them. A width is a quantity (volume, people, traffic): say what it measures.
- **Marks.** `{ at, mark, icon, color, size }` marks a point with a `ring`, `dot`, `end` (a ring with a dot), `diamond` or `none`; `icon: 'ph:bell'` sits in the mark. A track marks every point unless given `stations: false`; a line marks only the points that ask.
- **Labels.** `label` goes on the middle leg; `labels: ['fail', null, { text: 'above 2%', side: 'below' }]` gives one per leg, on the leg's longest straight run. `side` is `above`, `below`, `left` or `right`; `along: 0.2` puts a label that fraction of the way along its leg.
- **The stroke.** `color`, `dashed`, `casing` (a rim of the ground colour where it crosses another line), `head` and `tail` (`track` has none, the rest an arrow; `head: 'none'` drops it), `attach: 'edge'` (ends on an element's edge rather than its middle), `flow: true` (`motion.md`) and `layer: 'back'` (behind the page, as an `area` is; `shape` and `text` take it too).

```js
area([el('van').topLeft.move(-20, -20), el('door').topRight.move(20, -20), el('door').bottomRight.move(20, 20), el('van').bottomLeft.move(-20, 20)], { radius: 14 });
track(['depot', 'sorting', 'van', { at: 'door', mark: 'diamond' }, 'neighbour', 'delivered'], { widths: [12, 10, 6, 6, 4, 4] });
track(['door', { at: 'locker', icon: 'ph:package', color: 'amber' }], { color: 'amber', width: 4, turn: 'round', stations: false, labels: ['nobody home'] });
line('author', 'archive', { via: [{ at: 'gate', mark: 'diamond' }], labels: ['submits', 'files'], attach: 'edge' });
```

Drawn lines and texts are checked like routed ones: through the page's text, or on another text, they are reported.

## How lines find their way

`connect`, and every connection in the data, finds its own way between boxes.

**What blocks a line**: every box with a background, a border or a shape; text outside boxes, a group's title among it; and the script's straight lines. A heading in a line's way makes it detour, so set the heading clear of it: in a narrow group, to the left or below the items.

**What lets it through**: a box that holds other boxes in the HTML, so the line can reach them (a framed box, such as a subnet, still keeps out lines that do not connect into it); a box painted behind boxes it does not hold, such as a lane's background in the same grid cells; a full-width header strip without an id; and a lane, a box as wide as its parent with one as wide above or below it, which a line between lanes crosses straight.

**Lining up.** Two boxes line up only when they share a grid row or column: put boxes that a straight line joins in one grid, or a `subgrid`, rather than nudging one with margins. Lines that share a side of a box spread along it so they do not cross, and lines into one box with the same label and style merge into one trunk.

**Room.** A line keeps 6px from boxes, so it passes through any gap wider than 12px; a labelled line needs a gap wider than its label, about 7px per character.

**Steering.** Where a line takes a way you do not want, give it `out` and `in` sides, or `via` points taken from elements (`mid(el('api').right, el('db').left)`), and keep it routed. `arrow` and `draw` go exactly where you say: use them where the way is obvious, straight down a column or along a band. The script's drawings paint above the page, except those with `layer: 'back'`: a spine that passes behind a row of cards is a drawn line with `layer: 'back'`.

Every problem the render reports names its cause and, where it can, the fix; the render's summary also counts crossings, each named on a line of its own: a warning where two lines cross (fewer read better), a problem where the lines of one bundle cross because they could not meet on one trunk.
