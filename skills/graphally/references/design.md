# Designing a figure

Every figure, a network for a README as much as a slide for a proposal, earns its place the same
way: its form shows the point, and the reader sees what matters before reading a label. This page
says what a figure must hold and how to find its form. How it looks is the design's own choice,
made from the content, the reader and the brand; a notation (BPMN, a flowchart, UML) keeps its
standard too ([process.md](process.md), [sequence.md](sequence.md)). Slides, printed pages and
posts add their sizes and techniques: [infographics.md](infographics.md).

This reference holds no finished figure on purpose: a designer shown one example reproduces its
features, even its flaws, when asked for something new (Jansson and Smith, *Design Studies*,
1991). Every figure starts from its own content.

## Contents

- [The method](#the-method): the point, the hero, the numbers, the rest
- [Inventing the hero](#inventing-the-hero): three candidates, then the one only this content has
- [What shape and space say](#what-shape-and-space-say)
- [What the reader needs](#what-the-reader-needs)
- [Building any form](#building-any-form)
- [Before you hand it over](#before-you-hand-it-over)

## The method

1. **The point.** One sentence the reader should take away, in the reader's terms: "every
   spoke's traffic leaves through one firewall", not "network overview"; "payments and packing
   hold up orders", not "order system". The figure's form carries it; a title, when the figure
   has one, may state it.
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
   Learning*, 2009), a key for every colour, line style or shape that means something (at the
   foot, from the left), and a note for what the figure assumes or leaves out. Source and owner
   come from the brief; when it names neither, leave them out rather than invent them, and say
   so to the user.

One figure per point. A brief with several points gets several figures, or one figure whose
sections each carry one.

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

Then keep the candidate only this content could have. One that would fit another client or
another subject unchanged is generic; drop it, however polished it would look. Give the chosen
form one idea of its own that a reader remembers: a single element that breaks the pattern, a
boundary that one item crosses, an empty space where something is missing.

## What shape and space say

Shape, region and position carry meaning before any label does, so each is chosen for what it
says (Moody, "The Physics of Notations", *IEEE TSE* 35, 2009):

- **A thing's shape comes from what it is**: a stage, an actor, an area, a record each take a
  form of their own. Rows of identical boxes read as a form to fill in, not as a picture; where a
  notation fixes the shapes (BPMN, UML), its shapes stay.
- **A frame means a boundary**: something is inside it. A shared region or band says "part of"
  without a line (common region: Palmer, *Cognitive Psychology* 24, 1992), and a band or bridge
  between two things says "joined" more strongly than a thin line (connectedness: Palmer and
  Rock, *Psychonomic Bulletin & Review* 1, 1994). A single item (a source, a service, a
  consumer) is its icon and its name, and its lines meet the icon: a card around one item claims
  a boundary with nothing else inside it.
- **A boundary makes inside and outside places**: what lies beyond it is outside, and a line
  that crosses it is a way in or out.
- **Things that connect share a row or a column**, so the line between them runs straight: a
  reader follows a line with few bends and no crossings most easily (Purchase, *Graph Drawing*,
  1997).

## What the reader needs

- **A glance is enough.** The point, and what happens, read from the form in a few seconds,
  before any label or note. What would need a sentence to be read is a form to change, not a
  note to add: notes stay few and short.
- **Every mark means something**, and the figure says what: each colour, line style or shape
  stands for one thing throughout, named in the key; a mark that explains nothing goes
  (coherence: Mayer, 2009). Marks too thin or too many to see one by one (seventy hairline
  slices) read as texture and say nothing: draw marks the eye can count or compare.
- **Nothing the brief does not say**, unless it is marked as assumed: a technical detail from
  general knowledge (SNAT on the firewall, a SKU, a region read from a name) is left out or
  labelled "assumed", and named to the user. A number worked out from the brief (a payback
  year, a share of a total) says so in the note.
- **Nothing looks measured that isn't.** Bars of different lengths, slices, a filled level and
  an area read as quantities: they come only from a number the brief gives. Illustrative marks
  (records, examples, a crowd) are alike, and a note says they are not counts.
- **What the figure follows stays recognisable** from where it starts to where it ends (a
  source into the reports, traffic through a firewall), so the reader follows it without a
  legend.
- **A clear order to read it in**: one direction, or steps numbered when their order matters.
- **No space without a job.** Each box is as large as what it holds, regions sit close, and the
  figure is as compact as its content: an empty box reads as something missing, and dead space
  shrinks every label when a page scales the figure down. Where room is left, the content grows
  into it (data density: Tufte, *The Visual Display of Quantitative Information*, 1983).
- **Legible where it is read.** A figure in a page (a README, a wiki, a report) is shown at
  most about 880px wide: a wider one is scaled down, so at 1000 to 1400 wide its labels are 15
  to 17px, 13px at the least (`:root { --text-size: 16px }` raises every default size, line
  labels included), and one that fits in 880 is shown at its size. Text keeps a contrast of
  4.5:1 with its ground, 3:1 when large (WCAG 2.2, 1.4.3). Slides, print and posts:
  [infographics.md](infographics.md).

The look is free. The theme's defaults (Inter, its colours and tokens, a 15px title) hold until
the content, the reader or the brand asks for something else: [fonts.md](fonts.md),
[icons.md](icons.md).

## Building any form

| To build | Use |
|---|---|
| areas, alignment, rows across stages | grid, `grid-template-areas`, subgrid (`charts.md`, `network.md`) |
| a shape | `shape=` (chevron, hexagon, semicircle, trapezoid, cylinder …) or `clip-path: polygon(…)` for any straight-edged one (`documents.md`) |
| a position no grid gives | a before-script that sets `left` and `top` (`documents.md`, placing by angle) |
| a mark with no box | the drawing script around elements the layout placed: `draw` paths, `draw.arc`, `text`, `icon`, `shape` (`format.md`, The script) |
| a callout | a short line of text beside its mark, in the page's grid, or `text()` with a thin leader drawn to the mark |
| a scale | a row of marks sized `calc(var(--v) / max * 100%)` on one axis (`infographics.md`, Lengths to scale) |
| marks a page sits on (a route, a field) | an inline `<svg>` filled by a before-script (`infographics.md`, Shapes the page sits on) |
| a band or region behind boxes it does not hold (a zone, a peering bridge) | a box placed in the same grid cells, before them in the HTML: it paints behind them and blocks no line (`format.md`, what blocks `connect`) |
| items lined up across bands, so lines between them run straight | one grid whose columns every band shares through `subgrid` (`format.md`, `charts.md`) |
| a group that stands out from its neighbours | a lane ground as its background (`--lane-a` to `--lane-d`, which follow the dark theme) with its border and lines in the matching token; a tint with opacity mixes with what lies under it |

## Before you hand it over

Render with `--png1x` and look at the image at full size, as the reader will:

- [ ] A glance is enough: the point reads from the form in a few seconds, no note needed
- [ ] No box or region larger than what it holds, no dead space
- [ ] A single item is its icon and its name, with no card around it
- [ ] The hero belongs to this content: it would not fit another client unchanged
- [ ] Numbers that compare are drawn to scale and labelled; counts are written, not drawn
- [ ] Every colour, line style and shape that means something is in the key; callouts sit by
  their marks
- [ ] Sources, owner and details as the brief gives them; none invented, assumptions marked
- [ ] Every label is legible at the size the figure is shown
- [ ] The render prints ok, or only warnings you meant
