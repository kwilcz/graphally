---
name: graphally
description: Draws diagrams, infographics and slides as SVG and PNG from HTML and CSS - architecture with Azure and AWS icons, networks, processes and flowcharts (BPMN), sequence diagrams, plans and roadmaps, hierarchies and org charts, figures for proposals, and diagrams of Terraform code, each designed around the point it makes. Use it whenever the user wants something shown visually, even without the word diagram - "draw", "diagram", "visualise", "show me how this works", "document this architecture", "make a slide or an infographic". Not for plotting datasets (axes, many data points).
license: Apache-2.0. Copyright (c) 2026 Kamil Wilczyński (kwilcz), https://github.com/kwilcz/graphally. LICENSE.txt has the terms.
compatibility: Requires Node.js 18 or later and Chrome, Chromium or Edge (or `npx playwright install chromium`). Internet once, to download the icon packs and any Google font a diagram names.
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/graphally.mjs *) Bash(node ${CLAUDE_SKILL_DIR}/scripts/edit.mjs *) Bash(node ${CLAUDE_SKILL_DIR}/scripts/tf2graphally.mjs *) Bash(node ${CLAUDE_SKILL_DIR}/scripts/fetch-icons.mjs *)
metadata:
  author: Kamil Wilczyński (kwilcz)
  repository: https://github.com/kwilcz/graphally
  version: "3.0.4"
---

# graphally

A diagram is a small web page, written with what you already know: HTML, Tailwind utility classes, CSS, and inline SVG where you want it. graphally lays the page out in a browser, routes the connections around the boxes and writes an SVG. You place nothing by coordinate.

Make the most beautiful, original figure you can for the brief: the one a leading information designer would be proud to put in front of its readers, with its own form, colour that means something and type that sets the point first. [The look](#the-look) says what that takes. A render that prints `ok` is where the design work starts: look at the full-size picture and keep reworking it until you are proud of it.

This page is all that most figures need. Open a reference only when the last table sends you to it; what the engine's code in `scripts/` does is stated here, so leave it unread.

## The loop

Send three tool calls in one message, in this order: write `diagram.html`, render it, read `diagram.png`.

```sh
node ${CLAUDE_SKILL_DIR}/scripts/graphally.mjs render diagram.html --png
```

The render writes `diagram.svg` (the deliverable) and `diagram.png` (a preview at the figure's size), and prints `ok` or one line per problem with its cause and its fix. A `note:` line says what the engine fixed by itself (a page widened to its content, a gap widened for a label) and asks nothing; write that width or gap in the source to keep it. Then edit the file and send the render and the read together again. Finish when it prints `ok` and you would be proud to show the picture. Start writing straight away: a render takes a second and shows more than planning does.

`${CLAUDE_SKILL_DIR}` is the folder that holds this file. Other flags: `--png2x` (a PNG at twice the size, to publish), `--themes` (adds `diagram-dark.svg`, and with `--png` a `diagram-dark.png`, transparent under `background="none"`: judge it on a dark background, not on white), `--frames 0,800,1600` (PNGs of a moving figure at those times in ms), `--recompute` (forget the last layout after a redesign), `--boxes` (prints the x, y, width and height of each element with an id and the two ends of each line, so you need not read them from the SVG), `--viewer` (adds a line to the `.html` so that it opens in a browser). To change an existing diagram, edit its `.html` and render: lines you did not touch stay where they were.

## The file

The file below shows the format's parts at work (a header, items, a tinted field, coloured lines, a key): the vocabulary, not a layout to reuse.

```html
<diagram width="920" background="none">
  <p class="text-xs font-semibold uppercase tracking-widest text-muted">Support desk · median hours per step</p>
  <h1 class="mt-1 text-2xl font-bold">A ticket waits <span class="text-rust">9 hours for triage</span>, longer than every other step together</h1>
  <p class="mt-1 text-muted">The tinted field is the support team; the red line is where a ticket waits.</p>
  <div class="mt-6 grid grid-cols-4 items-center justify-items-center gap-x-16 px-8 py-12">
    <div class="relative col-[2/5] row-[1] self-stretch justify-self-stretch -mx-8 -my-10 rounded-xl border border-woad bg-lane-a">
      <p class="absolute top-3 left-4 text-xs font-semibold uppercase tracking-widest text-woad">Support team</p>
    </div>
    <div id="form" class="figure col-[1] row-[1]"><icon name="ph:browser-duotone"></icon>Web form<small>customer writes in</small></div>
    <div id="triage" class="figure col-[2] row-[1] font-semibold text-rust"><icon name="ph:funnel-duotone"></icon>Triage<small>9 h</small></div>
    <div id="agent" class="figure col-[3] row-[1]"><icon name="ph:headset-duotone"></icon>Agent<small>1.5 h</small></div>
    <div id="done" class="figure col-[4] row-[1]"><icon name="ph:check-circle-duotone"></icon>Answered<small>0.5 h</small></div>
  </div>
  <div class="flex gap-8"><span class="flex items-center gap-2"><i class="w-8 border-t-2 border-rust"></i>waiting</span><span class="flex items-center gap-2"><i class="w-8 border-t-2 border-wire"></i>work</span></div>
  <script type="application/json">
    [
      { "from": "form", "to": "triage", "label": "queued", "color": "rust", "labelColor": true, "width": 2.5 },
      { "from": "triage", "to": "agent", "label": "assigned" },
      { "from": "agent", "to": "done", "label": "replies" }
    ]
  </script>
</diagram>
```

`<diagram>` takes `width` (the SVG's width in px, its 24px margin inside it; the height follows the content), `background` (a colour, or `none`) and `theme="dark"`. A `<style>` inside it holds any CSS of your own. Ids name what connections and scripts refer to. The field is a box placed in the same grid cells as the items it holds, before them in the HTML: it paints behind them and lets lines through.

## Layout and style

- **Whatever a browser lays out is drawn**: grid, subgrid, flex, `absolute` inside `relative`, borders per side, radius, `box-shadow`, `linear-gradient`, `clip-path: polygon()`, `transform`, `::before` and `::after`, `<img>`, inline `<svg>`. Not drawn: radial and conic gradients, background images, inset shadows, filters.
- **Tailwind utilities** work as you know them (one spacing step is 4px): `flex`, `grid grid-cols-3`, `col-span-2`, `gap-6`, `p-4`, `mt-10`, `w-40`, `items-center`, `justify-between`, `rounded-lg`, `border-2`, `border-dashed`, `font-semibold`, `uppercase`, `text-center`, `relative`, `absolute`, and brackets for any value or property: `w-[130px]`, `grid-cols-[160px_1fr]`, `bg-[#e8f1ff]`, `[grid-area:edge]`. Names and values are Tailwind 3.4's, variants included (`first:`, `last:`, `odd:`, `even:`, `before:`, `after:`, `dark:`); a breakpoint compares with the diagram's width, and states such as `hover:` do nothing.
- **Colours**: Tailwind's palette works (`bg-blue-500`, `text-slate-600`), and the theme's own colours carry the meaning and follow the dark copy: `ink` (text), `muted`, `line` (borders), `rule` (light separators), `wire` (lines), `card` (white), `wash` (pale grey), strong `woad` (blue), `rust` (red), `teal`, `green`, `purple`, `amber`, pale `lane-a` (blue), `lane-b` (green), `lane-c` (purple), `lane-d` (orange). Use them as classes (`bg-wash`, `text-muted`, `border-woad`), as variables (`var(--rust)`), and by name in connections and scripts, as the palette's (`"color": "red-600"`). `/N` fades any of them (`bg-woad/10`, `border-rust/40`, `"teal/50"`).
- **Text sizes**: `text-xs` 11px, `text-sm` 11.5px, `text-base` 13px (a label), `text-lg` 15px, `text-xl` 17px, `text-2xl` 22px, `text-3xl` 28px. `:root { --text-size: 15px }` scales all text together, these sizes included.
- **Two classes of graphally's own**: `figure` (an icon over its name and a `<small>` line, no frame: the item of most figures; 104px wide: a longer name wraps, `w-max` keeps it on one line) and `disabled` (greys an element and dashes its lines). Anything else is utilities: a framed card is `rounded-lg border border-line bg-card px-4 py-3`, a pill `rounded-full px-3 py-1`. Older files' shorthands (`card`, `box`, `node`, `group`…) still style an element, so name classes of your own otherwise.
- **Shapes** CSS does not draw simply: `shape="…"` on any element, which stays a box sized by its content: `diamond`, `hexagon`, `triangle`, `parallelogram`, `trapezoid`, `semicircle`, `chevron`, `arrow-right` (and `-left`, `-up`, `-down`), `cylinder`, `cylinder-h`, `document`, `note`, `callout`, `cloud`. Round ones are utilities: `rounded-full` (a pill), `aspect-square rounded-full` (a circle).
- **Icons**: `<icon name="…">`, sized and coloured with CSS (`w-10 h-10 text-woad`). Azure and AWS services by loose name (`app service`, `lambda`, `sql`), generic ones (`user`, `database`, `browser`), and any Phosphor icon by its name (`ph:rocket-launch`, `ph:database-duotone` for the two-tone weight). The render suggests the nearest names for an unknown one.

## Connections

One `<script type="application/json">` holds the list. graphally routes each line around the boxes and places its label.

```ts
type Connection =
  | [from: Id, to: Id, label?: string]
  | {
      from: Id | Id[]; to: Id | Id[]; // a list draws one bundle with a shared trunk and one label
      label?: string; labelColor?: true | Color; near?: 'from' | 'to';
      out?: Side; in?: Side; // 'top' | 'right' | 'bottom' | 'left': the sides it leaves and enters
      via?: Place[]; radius?: number; // waypoints ("id.top", "id.center", [x, y]); corner rounding
      color?: Color; width?: number; dashed?: boolean; dotted?: boolean;
      head?: End; tail?: End; // End: 'arrow' | 'open' | 'circle' | 'dot' | 'diamond' | 'none'; head is 'arrow', tail 'none'
      flow?: boolean; // a dot travels the line
      id?: string;
    };
```

Lines need room: a line keeps 6px from boxes, and a labelled line needs a gap wider than its label (about 7px a character), so use `gap-x-20` or more where labels sit. Boxes joined by a straight line share a grid row or column. Text outside boxes blocks lines; a caption that must not move boxes hangs `absolute` from a `relative` parent. Steer a line with `out` and `in`, or `via`; a line can start or end at any element with an id, one inside another included.

Figures side by side line up on their icons, as words on a baseline: a long caption adds height below the icons only, and other items in the row (a column a figure fans out to) centre on that line, so a line between them runs along it; `self-center` on an item centres it whole instead (its lines then meet its middle). In a script, a figure's `center`, `left` and `right` are on its icon's middle too, so a `via` taken from them keeps a line level. In a figure, an element between the name and the `<small>` (a bar, a meter) is centred and lines up across the row while the names take as many lines; one after the `<small>` drops with each line the caption wraps to.

**A trunk of your own**, a thin element where many lines meet one: an element with an id at most 6px thick and at least 24px long becomes a line once connected. Each box joined to it meets it square with a dot, as a connection of its own with its own label and style, and a connection from it runs on from its end in its colour. Unpainted, it takes its lines' colour; stretched (`self-stretch`), it runs only from its first branch to its last; a paint or length of its own stays. Steps that can each fail into one stop:

```html
<div class="grid grid-cols-[auto_auto] items-center justify-items-center gap-x-24 gap-y-8">
  <div id="build" class="figure col-[1]"><icon name="ph:hammer"></icon>Build</div>
  <div id="test" class="figure col-[1]"><icon name="ph:flask"></icon>Test</div>
  <div id="ship" class="figure col-[1]"><icon name="ph:rocket-launch"></icon>Ship</div>
  <i id="fail" class="col-[2] row-[1/4] w-0.5 self-stretch"></i>
  <div id="stop" class="figure col-[2] text-rust"><icon name="ph:x-circle"></icon>Release stopped</div>
</div>
<script type="application/json">[["build", "fail", "fails"], ["test", "fail", "fails"], ["ship", "fail", "fails"], { "from": "fail", "to": "stop", "color": "rust" }]</script>
```

## Scripts

A plain `<script>` runs once before layout, as a browser runs it: make repeated elements in a loop with `document.createElement` rather than writing them out. It can call `timeline()` (bars placed by their dates, `references/plan.md`) and `sequence()` (`references/sequence.md`).

`<script type="graphally">` runs after layout and draws marks no box gives (a track, a ring, a bracket, a leader), every position taken from an element:

```ts
declare function el(idOrSelector: string): Box;
declare function all(selector: string): Box[];
interface Box { x: number; y: number; w: number; h: number; el: HTMLElement;
  center: Point; top: Point; right: Point; bottom: Point; left: Point;
  topLeft: Point; topRight: Point; bottomLeft: Point; bottomRight: Point;
  at(side: Side, fraction: number): Point }
interface Point { x: number; y: number; up(d: number): Point; down(d: number): Point; left(d: number): Point; right(d: number): Point; move(dx: number, dy: number): Point }
declare function pt(x: number, y: number): Point;
declare function mid(a: Place, b: Place): Point;
declare function lerp(a: Place, b: Place, t: number): Point;
type Place = string | Box | Point; // an id, a selector, a box or a point

declare function arrow(from: Place, to: Place, o?: LineOptions): Mark; // straight
declare function curve(from: Place, to: Place, o?: LineOptions & { bend?: number }): Mark;
declare function connect(from: Place, to: Place, o?: Connection | string): Mark; // routed, as in the list
declare function line(points: Stop[], o?: DrawnOptions): Mark; // one long line through points, with an arrowhead at its end unless { head: 'none' }
declare function track(points: Stop[], o?: DrawnOptions): Mark; // thick, smooth, a marker at each point
declare function area(points: Stop[], o?: DrawnOptions & { fill?: Color }): Mark; // closed and filled, behind the page
type Stop = Place | { at: Place; dir?: 'h' | 'v' | number | 'through'; width?: number; mark?: 'ring' | 'dot' | 'end' | 'diamond' | 'none'; icon?: string; color?: Color };
type LineOptions = { label?: string; color?: Color; width?: number; dashed?: boolean; dotted?: boolean; head?: End; tail?: End; flow?: boolean; via?: Place[] };
type DrawnOptions = LineOptions & { turn?: 'round' | 'smooth' | 'straight'; radius?: number; widths?: number[]; labels?: (string | null | { text: string; side?: 'above' | 'below' | 'left' | 'right'; along?: number })[]; casing?: number; layer?: 'back' };

declare const draw: { moveTo(p: Point): Path; arc(center: Point, radius: number, startDeg: number, endDeg: number): Path }; // degrees clockwise from the right
interface Path { lineTo(p: Point): Path; quadraticCurveTo(c: Point, p: Point): Path; bezierCurveTo(c1: Point, c2: Point, p: Point): Path; closePath(): Path;
  style(s: { color?: Color; width?: number; dashed?: boolean; fill?: Color; head?: End; tail?: End; cap?: 'round' | 'butt' | 'square'; casing?: number }): Mark }
declare function text(p: Place, words: string, o?: { size?: number; weight?: number; italic?: boolean; color?: Color; anchor?: 'start' | 'middle' | 'end'; baseline?: 'middle'; halo?: boolean; rotate?: number }): Mark; // as SVG's <text>: starts at x, baseline at y
declare function shape(name: string, p: Place, o?: { size?: number; w?: number; h?: number; fill?: Color; stroke?: Color; width?: number; dashed?: boolean }): Mark;
declare function icon(p: Place, name: string, o?: { size?: number; color?: Color }): Mark;
declare function animate(target: Place | Mark, keyframes: Keyframe[], options: KeyframeAnimationOptions & { origin?: string | Point }): void; // as Element.animate; keyframes take opacity, rotate (deg), translate (px or [x, y]), scale, offset
type Color = string; // a theme name ('rust'), a palette name ('red-600', 'teal/50'), 'var(--x)', or any CSS colour
```

A mark at each box comes from a loop over `all()`: `for (const b of all('.step')) text(b.bottom.down(20), '✗', { anchor: 'middle', color: 'rust' })`; one over a row of boxes runs between points beside them: `arrow(el('a').top.up(12), el('c').top.up(12))`.

**Motion** is CSS: `@keyframes` and `animation` in the diagram's `<style>`, and Tailwind's `animate-spin`, `animate-ping`, `animate-pulse` and `animate-bounce`, play in the SVG, on elements (opacity, `transform`, `translate`, `rotate`, `scale`) and on inline SVG marks (anything, SMIL too). The still and the PNG are the page at rest, so the figure is complete without the motion; an element at `opacity: 0` at rest is absent from them. Something that travels between places moves inside an inline `<svg>` whose coordinates you set, or `absolute` in a `relative` box of fixed size. Without a script or CSS: `"flow": true` on a connection, and `data-step="1"`, `"2"`… on elements, which then appear in that order. Check a moving figure with `--frames 0,1000,2000`.

## The look

A reader sees the point before reading a label. Decide in a sentence or two who reads the figure and the one thing it must make obvious; name three forms that could show it, each from a different source, and build the one only this content has, this way:

- **A header that sets the scene.** A small letter-spaced line naming the context (`text-xs uppercase tracking-widest text-muted`); the headline, which states the point as a sentence ("A ticket waits 9 hours for triage", never "Support process"), with the words that carry the point in the colour they have in the figure; one plain sentence on how to read the figure.
- **The form shows the point.** Take it from what the facts do: what moves gets a route, what is compared gets one scale, what is contained gets a boundary, what happens in time gets an axis, what repeats gets a ring. A form the reader's genre knows (a wheel for a loop, a timeline for a plan, zones for a network) is a strong choice, filled with what only this content has.
- **Items stand on the ground; frames are for containers.** A component, a step or a stage is a `figure` (an icon over its name and a `<small>` line) or a shape, with no card around it. What contains things (a network, a team, a phase, a zone) is a tinted field: a pale fill (`bg-lane-a` … `bg-lane-d`, or a `color-mix` tint) with a thin border in the same hue and its name in small letter-spaced type in that hue. A field is the figure's second dimension: who owns what, which side of a boundary it sits on, which stage it has reached. A field holds things: a stage or period with nothing inside to hold is drawn by its measures (a bar as long as it lasts and as tall as what it carries), never as a box left mostly empty.
- **Colour carries meaning, everywhere it appears.** Each path, kind, outcome or owner gets one colour, used for its lines, their labels (`"labelColor": true`), its marks, its key swatch and its words in the headline, so the reader follows it without a key. Three to five colours on the neutral ground; the rest stays ink and grey. Values that rank (risk, priority, how far along) are steps of one hue, darker for more; green, amber and red are for a status the reader acts on, not for a ranking.
- **One thing stands out**: what the point is about is the largest of its kind or the only thing in the strongest colour, and everything else steps back.
- **Masses read first.** At a glance a reader takes in large shapes and patches of colour before any line or label: tinted fields, the hero at the heaviest weight, the numbers that matter as large numerals, an outcome as a solid mark. Air between masses; hairlines and small type carry detail only.
- **Numbers that compare are drawn to scale** (lengths on one axis, from zero) and written beside their marks; a count with nothing to compare is written, not drawn. A bar chart is HTML rows: a grid `grid-cols-[140px_1fr_56px]` of the name, a track holding a bar, and the value in its own column; a bar is a width in % of its track, `w-[25%]` (or `w-[calc(9/144*100%)]`), one that starts partway `ml-[12.5%] w-[12.5%]`, one too small to see `min-w-[3px]`. A line through every row needs all the tracks in one `relative flex flex-col justify-around` column, beside flex columns of the names and the values with the same gap, holding `<i class="absolute inset-y-0 left-[19.7%] border-l-2 border-dotted border-rust">`; an overlay cell in the 3-column grid is the trap (`row-span-full` misses auto rows, `items-center` collapses it, a placed cell pushes the others).
- **Sized for where it is shown.** A figure in a document or README is drawn about as wide as it will be shown (900 to 1000px), with labels of 13 to 15px (`:root { --text-size: 15px }` for a busy figure); a figure drawn wider shrinks its text on the page. A slide is 1600px wide (900 tall for 16:9), with a 56 to 72px headline, labels of 16 to 20px and key numbers of 48 to 80px. Small text is where figures fail: `text-xs` is for the eyebrow alone, and sublabels, cell numbers, axis ticks and the key are 13px (`text-base`) or larger as the reader sees them (16px or larger on a slide), never paler than `text-muted`. The figure sits on the page: `background="none"` and no tinted ground of its own, a slide included, unless the brief asks for one.
- **A moving figure keeps one clock.** Every moving part and any timeline beside it agree at each moment (a job reaches a worker when its bar starts); what moves is large and filled in the colour of its state; the still shows the moment that carries the point.
- **A key in one row at the foot**, a plain flex row as in the file above, each sample an `<i>` drawn as its line (`w-8 border-t-2 border-dashed border-rust`) or fill (`h-3 w-5 bg-lane-a`); callouts as plain text beside the mark they explain.
- **Every part says what it does.** A `<small>` line under each component or step names its job in a few words ("checks stock", "signs the invoice"); a short note beside a region says what the shapes cannot (who waits, what runs on its own); a footnote names what you chose where the brief was silent.
- **Only the brief's facts**: no invented steps, numbers, owners, protocols or sources, and no notes about your own process.

## References

Each is a lookup for one case. Open it only then.

| Open | Only when |
| --- | --- |
| [references/process.md](references/process.md) | the user asks for BPMN or a standard (ISO 5807) flowchart |
| [references/sequence.md](references/sequence.md) | a UML sequence diagram |
| [references/plan.md](references/plan.md) | bars placed by dates: a Gantt chart, a roadmap |
| [references/hierarchy.md](references/hierarchy.md) | an org chart or another tree |
| [references/network.md](references/network.md) | cloud network zones: VNets, subnets, peering, private links |
| [references/charts.md](references/charts.md) | rows lined up across stages (subgrid), matrices |
| [references/infographics.md](references/infographics.md) | a slide, a poster or a one-pager: a page of its own |
| [references/documents.md](references/documents.md) | placing by angle and distance; shapes cut with `clip-path` |
| [references/icons.md](references/icons.md) | a company's own icon set, or icon weights |
| [references/fonts.md](references/fonts.md) | the user names a font |
| [references/motion.md](references/motion.md) | animation beyond the lines above |
| [references/terraform.md](references/terraform.md) | a diagram of a Terraform repository |
| [references/design.md](references/design.md) | the user asks for a showpiece and wants candidate forms weighed |
| [references/format.md](references/format.md) | an option this page does not list |

---

graphally · Copyright (c) 2026 Kamil Wilczyński (kwilcz) · https://github.com/kwilcz/graphally · Apache License 2.0 (LICENSE.txt, NOTICE.txt).
