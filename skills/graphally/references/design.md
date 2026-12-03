# Designing a figure

Every figure, a network for a README as much as a slide for a proposal, earns its place the same
way: its form shows the point, and the reader sees what matters before reading a label. This page
says what a figure must hold, how to find its form and how to give it a look of its own
([The look](#the-look)). A notation the user asks for (BPMN, UML) keeps its shapes and line styles,
and the look is designed inside them; a flow, a path or a workflow to explain needs none
([process.md](process.md), [sequence.md](sequence.md)). Slides, printed pages and posts add
their sizes and techniques: [infographics.md](infographics.md).

This reference holds no finished figure on purpose: a designer shown one example reproduces its
features, even its flaws, when asked for something new (Jansson and Smith, *Design Studies*,
1991). Every figure starts from its own content.

## Contents

- [The method](#the-method): the point, the hero, the numbers, the rest
- [Inventing the hero](#inventing-the-hero): three candidates, then the one only this content has
- [The look](#the-look): colour that means something, each element built for this figure
- [Building any form](#building-any-form)
- [Before you hand it over](#before-you-hand-it-over)

## The method

1. **The point.** One sentence the reader should take away, in the reader's terms: "every
   branch's lending runs on one server nobody owns", not "library systems"; "the night shift
   covers half the wards with a third of the nurses", not "staffing overview". The figure's
   form carries it, and its title states it as a sentence, the words that carry it in the
   hero's colour.
2. **The hero.** One form, invented for this content, that shows the point before a label is
   read: abstract or simplified, never an illustrated scene. What the point is about is the
   first thing the reader finds (a single distinct item is seen at a glance: Ware, *Information
   Visualization: Perception for Design*, 2021), with a short callout beside it saying why it
   matters.
3. **The numbers.** Each number compared with something (a whole, a before, a target, another
   group) is written and drawn to scale beside it, in the encoding read most accurately:
   position on a common scale and length before angle, area and colour (Cleveland and McGill,
   *JASA*, 1984). A diagram has them too: address ranges on one scale, durations on a time axis,
   the share of traffic each path takes. A count or a duration with nothing to compare (3 tiers,
   30 days) is written, not drawn: a chart of it shows no data (Tufte, *The Visual Display of
   Quantitative Information*, 1983). A brief with no numbers to compare has nothing to draw to
   scale: the hero carries the point alone.
4. **The rest.** Callouts by what they explain (spatial contiguity: Mayer, *Multimedia
   Learning*, 2009), each colour, line style or shape that means something explained once, by
   a label beside it in its colour or in a key at the foot, from the left, and a note for what
   the figure assumes or leaves out. Source and owner
   come from the brief; when it names neither, leave them out rather than invent them, and say
   so to the user.

One figure per point. A brief with several points gets several figures, or one figure whose
sections each carry one.

A brief that asks one figure to carry several concerns (a landing zone's routing, its
application flows, its data, its operations) makes every reader sort through what is not
theirs. Say so and suggest an overview plus one figure per concern, the views of an
architecture description (ISO/IEC/IEEE 42010:2022) or the levels of the C4 model (Brown, *The
C4 Model for Visualising Software Architecture*, 2018). When the user wants the one figure,
draw it, and keep in it what each concern's reviewer checks.

## Inventing the hero

Sketch three candidates in words before drawing any, one sentence each, each from a different
source, then choose. Designers who weigh several ideas side by side reach better and
more varied designs than those who refine their first (Dow et al., *ACM TOCHI*, 2010).

- **From the content's own structure.** Ask what the facts do: something moves through stages,
  splits, accumulates, shrinks, waits, is contained in something larger, is guarded, branches,
  repeats, or is compared with something else. The verb suggests a form: what moves needs a
  route, what accumulates needs a level, what is contained needs a boundary.
- **From the reader's world.** An object, a place, a tool or a document the reader handles every
  day, reduced to a few shapes: its outline, its sections, its scale. The figure then speaks
  their language before it says anything.
- **From the main number.** A form that makes the number felt: a length against the length it
  replaces, a count of marks against the whole, an area filled to the share, a gap left empty.

Then keep the candidate that shows this content's point best. A form the reader's genre already
knows (a governance pyramid in a proposal, a scope target, a solution as stacked layers, a Gantt
for a plan, a lane per role) is a strong candidate: readers bring what they know of a familiar
form and find their way in it at once (the principle of appropriate knowledge: Kosslyn, *Graph
Design for the Eye and Mind*, 2006). Keep such a form and draw the content's idea in its own
geometry (along its curve, through its depth, across its levels), rather than trading it for
rows and columns that hold the idea more easily: items under headings read as a table, which
suits looking up one item, while a form whose shape carries the dimension suits seeing the pattern
the point is about (cognitive fit: Vessey, *Decision Sciences*, 1991). A figure is generic when its content could be swapped for
another client's and nothing would change, not because its form is familiar: a known form filled
with what only this content has (its rhythm, its numbers, its one exception) is this content's
own. Give the chosen form one idea of its own that a reader remembers: a single element that
breaks the pattern, a boundary that one item crosses, an empty space where something is missing.

## The look

Where the figure is used sets its look. A figure placed in a document (a design, a plan, a wiki
page, a contract) is designed on the theme's defaults (a white ground, near-black text, Inter,
regions filled in grey with a visible border) and keeps Inter unless the user or the brand names
another. A page of its own (a slide, a poster, a one-pager) is judged like a printed brochure and
takes the page's look: a ground of its own, dark or light, a display face for the headline and
the big numbers, the hero filling the page ([infographics.md](infographics.md), The standard).
A brand's colours and type are set as the theme's tokens and with `fonts=` ([format.md](format.md),
a brand palette; [fonts.md](fonts.md)).

- **A header that sets the scene.** The title is the point as a sentence. In a document it is
  set as a document's heading, and a figure people work from (a plan, a topology, a runbook's
  process) takes a small plain title, since the chart is the figure; on a page of its own it is
  the page's headline. A small letter-spaced line above it names the context (the system, the
  document it serves); one or two sentences under it say how to read the figure.
- **Colour carries meaning and draws attention.** Give each path, kind, outcome or owner a
  colour of its own and carry it into that path's lines, labels (`labelColor`) and end marks, so
  the reader follows it with no key; give what the reader must notice first the strongest colour
  on the page. One distinct hue is found at a glance, and a few hues sort items into groups
  before a label is read (Ware, *Information Visualization: Perception for Design*, 2021). Three
  to five colours on the neutral ground, each meaning one thing throughout; what comes before an
  outcome is known stays ink, and what merely waits is grey.
- **One thing stands out.** The element the point is about is the largest of its kind or the
  only one in the strongest colour (the one bottleneck drawn larger than its neighbours, the one
  path in the strongest colour); everything else steps back.
- **It reads at a glance.** A reader takes in a figure's coarse layout, its large shapes and
  patches of colour, in the first fraction of a second, before any line or label (Schyns and
  Oliva, *Psychological Science*, 1994). So the structure is carried by a few masses, not by
  hairlines and small type on white: the second dimension as tinted fields, the hero at the
  page's heaviest weight, the numbers that matter as large numerals, the outcome the reader
  heads for as a solid mark. Air between the masses keeps them apart; a mass is not a card
  around every item.
- **A second dimension, when the content has one.** Something every item sits on (the stage it
  has reached, who owns it, which side of a boundary it sits on, how many items sit under it) laid out as bands, tinted columns or the thickness of a line turns a sequence or
  a tree into a picture of it.
- **Outcomes side by side.** The ends a reader compares (approved or declined, shipped or held) look
  alike within a kind and sit where they can be compared, often in one column.
- **Each element is built for this figure.** Headings set as type, often small and
  letter-spaced, over a thin light rule; sections parted by a light line or a pale tint; notes
  as text set beside what they explain; numbers large where they carry the point; items sized
  to the form they belong to. Ready parts give a figure a generated look: white cards around
  things that need no frame, notes in boxes with a coloured rule down one side, heavy black
  rules between sections, a stock shape (a chevron, a pill) where the content asks for its own
  form, everything one size and one colour.
- **Lines follow the form.** Routed `connect` lines turn at right angles and suit boxes on a
  grid; `"radius": 40` softens their jogs into S-bends. A flow that climbs through stages,
  turns back or branches is one `line` (or a thick `track`) through points the layout placed,
  each passed level, upright, at an angle or straight on, turning in rounded right angles or
  smooth curves, marking its stops and labelling its legs by itself. Its width can carry a
  quantity, swelling and narrowing from point to point; closed round, it is an `area` behind
  the page: a zone, a band, a beam ([format.md](format.md), The drawn line).
- **A key in groups.** Lines, symbols, owners: each group named in small letter-spaced type, the
  swatches in a row; under it, one line for what the figure assumes and what the brief leaves
  out.

## Building any form

| To build | Use |
|---|---|
| areas, alignment, rows across stages | grid, `grid-template-areas`, subgrid (`charts.md`) |
| a shape | `shape=` (chevron, hexagon, semicircle, trapezoid, cylinder …) or `clip-path: polygon(…)` for any straight-edged one (`documents.md`) |
| a position no grid gives | a before-script that sets `left` and `top` (`documents.md`, placing by angle) |
| a mark with no box | the drawing script around elements the layout placed: `draw` paths, `draw.arc`, `text`, `icon`, `shape` (`format.md`, The script) |
| a callout | a short line of text beside its mark, in the page's grid, with no box or rule around it, or `text()` with a thin leader drawn to the mark |
| a scale | a row of marks sized `calc(var(--v) / max * 100%)` on one axis (`infographics.md`, Lengths to scale) |
| marks a page sits on (a route, a field) | an inline `<svg>` filled by a before-script (`infographics.md`, Shapes the page sits on) |
| a band or region behind boxes it does not hold (a zone, a peering bridge) | a box placed in the same grid cells, before them in the HTML: it paints behind them and blocks no line (`format.md`, what blocks `connect`) |
| items lined up across bands, so lines between them run straight | one grid whose columns every band shares through `subgrid` (`format.md`, `charts.md`) |
| a group that stands out from its neighbours | a lane ground as its background (`--lane-a` to `--lane-d`, which follow the dark theme) with its border and lines in the matching token; a tint with opacity mixes with what lies under it |

## Before you hand it over

Render with `--png1x` and look at the image at full size, as the reader will:

- [ ] The title states the point, and the element it is about is the first thing the eye finds
- [ ] At thumbnail size the figure still shows its structure as a few masses (fields, the hero,
  large numerals) and its one thing that stands out, not only thin lines and small text
- [ ] The hero belongs to this content: a familiar form is filled with what only this content
  has, so another client's facts would not fit it unchanged
- [ ] Numbers that compare are drawn to scale and labelled; counts are written, not drawn
- [ ] Every colour, line style and shape that means something is explained once (a label in its
  colour, or the key); callouts sit by their marks as text
- [ ] Each element built for this figure: no card around a single thing, no boxed or ruled
  notes, light separators
- [ ] Sources, owner and details as the brief gives them; none invented, assumptions marked
- [ ] Every label is legible at the size the figure is shown
- [ ] The render prints ok, or only warnings you meant
