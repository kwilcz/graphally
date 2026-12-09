# Phase and role charts, matrices, anything else

Any figure is a grid. A phase and role chart has a label column and one column per stage; rows are what happens in each stage. Bands of cards line up with the stages through `subgrid`. Gates and other marks on a boundary come from the drawing script, placed from the elements on either side.

```html
<diagram width=1300>
<p class="text-lg font-semibold">Making the book</p>
<p class="mb-5 text-muted">From manuscript to bookshop</p>
<style>
  .lab { display: flex; flex-direction: column; justify-content: center; padding: 0 14px; border-radius: 8px; background: var(--wash); font-weight: 600; }
  .lab small { font-weight: 400; color: var(--muted); }
  .phase { height: 44px; margin: 0 -6px; border: 0; color: var(--card); font-weight: 700; }
  .stage { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 50px; border-radius: 8px; background: var(--wash); font-weight: 600; }
  .stage small { font-weight: 400; color: var(--muted); }
  .strip { grid-column: 2 / -1; display: grid; grid-template-columns: subgrid; margin: 0 -6px; padding: 10px 6px; border-radius: 10px; }
  .strip > div { padding: 10px 12px; border-radius: 8px; background: var(--card); }
  .strip small { display: block; margin-top: 4px; color: var(--muted); }
</style>
<div class="grid grid-cols-[160px_repeat(4,minmax(0,1fr))] gap-x-3 gap-y-2 mx-[6px]">
  <div class=lab>Phase</div>
  <div class="phase col-[2/4] ml-0 bg-woad" shape=chevron-start>1&nbsp; Write</div>
  <div class="phase col-[4/6] mr-0 bg-teal" shape=chevron id=p2>2&nbsp; Produce</div>

  <div class=lab>Stage</div>
  <div class=stage id=s0>Outline<small>month 1</small></div>
  <div class=stage id=s1>Draft<small>months 2-4</small></div>
  <div class=stage id=s2>Edit<small>months 5-6</small></div>
  <div class=stage id=s3>Print<small>month 7</small></div>

  <div class="lab mt-3">Author<small>what they write</small></div>
  <div class="strip mt-3 bg-lane-a">
    <div id=c0>Pitch<small>The idea and the outline</small></div>
    <div id=c1>Chapters<small>One a fortnight</small></div>
    <div id=c2>Answers<small>Every query in the margin</small></div>
    <div id=c3>Sign-off<small>On the final proof</small></div>
  </div>
  <div class=lab>Publisher<small>what it makes</small></div>
  <div class="strip bg-lane-b">
    <div id=v0>Editor<small>Agrees the plan</small></div>
    <div id=v1>Editor<small>Reads each chapter</small></div>
    <div id=v2>Copy-editor<small>Marks the text</small></div>
    <div id=v3>Printer<small>Runs the copies</small></div>
  </div>
</div>
<script type="graphally">
// A gate on the boundary after stage 1: the middle of the gap between two stages.
const edge = i => mid(el('s' + i).right, el('s' + (i + 1)).left).x;
gate(pt(edge(1), el('p2').center.y), 'G1', { size: 30 });
for (let i = 0; i < 4; i++) arrow(el('c' + i).bottom, el('v' + i).top, { color: 'muted' });
</script>
</diagram>
```

## How to

- **Columns are stages**: `grid-cols-[160px_repeat(N,minmax(0,1fr))]`, a label column and N equal columns. A phase spans its stages (`col-[2/4]`). A chevron (`shape=chevron`, the first one `chevron-start`) is one shape for it; a tinted column behind its stages, a band across the top, or a line that climbs from phase to phase are others. Choose the one that shows the point, not the one in the example.
- **Bands that line up with the stages**: `grid-column: 2 / -1; display: grid; grid-template-columns: subgrid`. Each card in the band falls into its stage's column.
- **Boundaries**: the x of the boundary after stage i is `mid(el(si).right, el(si+1).left).x`. Put gates, dividers or a loop marker there with `gate`, `draw` or `shape`.
- **A centred card over two stages** (a decision between them): span the two columns and `justify-self-center` with a width: `col-[3/5] justify-self-center w-[260px]`.
- **A spine behind a row of cards** (a flow line through a band): an absolutely placed element first in the band (`absolute left-0 right-0 top-1/2 h-[3px] bg-woad`), cards after it with `position: relative`; the script's drawings paint above the page, so a line that must pass behind boxes belongs in the page.
- **Marks on a value axis** (a bar chart, a range that narrows, a threshold) are widths in % of their track, in plain CSS: a bar `w-[25%]`, or `w-[calc(9/144*100%)]` to keep the value and the scale as data; one that starts partway `ml-[12.5%] w-[12.5%]`; a point `absolute left-[40%] -translate-x-1/2` in a `relative` track; one too small to see `min-w-[3px]`. A line through every row (a target, a limit, where the answer lies) needs all the tracks in one `relative flex flex-col justify-around` column, with the names and the values in flex columns beside it at the same gap and row height: `<i class="absolute inset-y-0 left-[20%] border-l-2 border-dashed border-rust">` in it is drawn as its border, and its label hangs from it (`<span class="absolute bottom-full not-italic">`). Not a cell laid over a 3-column grid: `row-span-full` misses the auto rows, `items-center` collapses it, and a placed cell pushes the other cells along.
- **Matrices** are a grid with a header row and column; **step cards** a flex row with `arrow` between neighbours.
- **Colours of your own** belong in CSS variables on the container, so one change recolours the chart; theme tokens follow the dark theme, hex colours do not.

## Pitfalls

- Explicit rows (`row-[4]`) count every row above, the title too: prefer auto placement.
- A class of yours named like a building block (`band`, `group`, `node`) gets its look too.
