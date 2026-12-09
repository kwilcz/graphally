# How graphally works

graphally turns a diagram written as a small web page into a finished SVG. The author, usually a coding agent, writes the components and their nesting in HTML, the layout in CSS, and the connections in a JSON list. The browser decides every coordinate.

## The source

```html
<diagram width=1000 title="Orders platform">
<div class="grid grid-cols-3 items-start justify-between gap-x-20">
  <div class=group><h4>Edge</h4>
    <div class=node id=fd><icon name="front door"></icon>Front Door<small>WAF</small></div></div>
  <div class=group><h4>Application</h4>
    <div class=node id=api><icon name="app service"></icon>Orders API<small>App Service</small></div></div>
  <div class=group><h4>Data</h4>
    <div class=node id=db><icon name=sql></icon>Orders DB<small>Azure SQL</small></div></div>
</div>
<script type="application/json">
[ ["fd", "api", "HTTPS"], ["api", "db", "writes"] ]
</script>
</diagram>
```

There are no coordinates or sizes in it. Adding a box is one line, and the page makes room for it; adding a connection is one entry in the list.

The author reaches for the tools in this order: HTML and utility classes with Tailwind's names place almost everything; CSS in a `<style>` covers what a class cannot say; two helpers do only what CSS cannot (dates to grid columns, messages to rows); a drawing script draws only what has no box.

## The pipeline

A render turns `diagram.html` into `diagram.svg` in eight stages, and every problem it finds goes back to the agent. The browser lays the page out by itself; graphally's engine does every other stage.

<img alt="Eight stages in one browser, and problems go back to the agent" src="diagrams/pipeline.svg#gh-light-mode-only"><img alt="Eight stages in one browser, and problems go back to the agent" src="diagrams/pipeline-dark.svg#gh-dark-mode-only">

All of it runs in a headless Chrome, Chromium or Edge, driven by the skill's scripts over the DevTools protocol, so text is measured with the same font that draws it. The folders named below are in `skills/graphally/scripts/lib/engine/`.

1. **Page scripts** (a plain `<script>`, `page-scripts.js`): run before layout as a browser runs them, making or placing elements with the DOM and the helpers `schedule()`, `timeline()` (`time/`) and `sequence()` (`sequence/`); older files' `<script type="graphally" before>` still runs.
2. **Utility classes** (`css/utilities.js`): the classes the page uses become CSS; a class that reads like a utility and means nothing is reported.
3. **Lay out**: the browser lays the page out, with graphally's building blocks and shapes as zero-specificity defaults, so any rule of the author wins.
4. **Read geometry** (`walk/`): every element's box, every line of text with its own measured position and baseline.
5. **Route** (`connect/`, `route/`): the JSON connections, orthogonally, around the boxes.
6. **Drawing script** (`<script type="graphally">`, `script/`): runs with the geometry of every element and draws by name: arrows, gates, dependency lines (`depend()`), text, shapes.
7. **Render** (`page/`, `shapes/`): SVG with colours as CSS tokens, icons as reusable symbols, shapes drawn from path templates over the boxes the browser gave them.
8. **Check** (`checks/`): unknown ids, icons, shapes and classes, crowded labels, short arrow ends, overlapping lines and text, content wider than the page. Each problem is one line that names its fix.

A render stays on this machine, apart from one-time downloads of the icon packs and of a font a diagram names. One call of `render diagram.html --png`, step by step: the script serves the skill and the diagram folder on 127.0.0.1, starts the browser, lets the engine compile the page, and reads back the SVG and a screenshot.

<img alt="A render stays on this machine, apart from one-time downloads" src="diagrams/render-sequence.svg#gh-light-mode-only"><img alt="A render stays on this machine, apart from one-time downloads" src="diagrams/render-sequence-dark.svg#gh-dark-mode-only">

Starting the browser and compiling the diagram take nearly four-fifths of a render, which takes about 0.7 s for one file. The times are the median of five renders of the 21-node Azure architecture sample with `render --png`, the icon packs already downloaded, in headless Chromium on Linux (December 2026):

<img alt="Starting the browser and compiling the diagram take nearly four-fifths of a render" src="diagrams/render-timeline.svg#gh-light-mode-only"><img alt="Starting the browser and compiling the diagram take nearly four-fifths of a render" src="diagrams/render-timeline-dark.svg#gh-dark-mode-only">

The same engine also runs without the script. `tools/build-viewer.mjs` bundles it with the theme and an index of the icon packs (names and upstream files, no artwork) into `skills/graphally/viewer/graphally.min.js`, about 200 KB. A diagram file that loads it, from jsDelivr or a local copy, renders itself where it stands when a browser opens it, from disk too, since it is a classic script rather than a module. The viewer compiles each diagram twice when it draws icons: the first pass names them, the viewer fetches just those files from the draw.io repository and the aws-icons package, and the second pass draws them. It loads Inter from the inter-ui package, so the text measures as it does in a render, and it follows the reader's light or dark setting.

A page may hold many diagrams and other content of its own, so each diagram is isolated. A browser applies a `<style>` to the whole page wherever it sits; the viewer switches each diagram's `<style>` off as it is parsed, and the engine lays the diagram out in a shadow root with a copy of it, measures its labels in another, and the viewer shows the SVG in a third, on `.graphally-view`. So a diagram's CSS stays in it, the page's CSS stays out, and two diagrams' SVG ids (`pg-m0`, a line end) do not meet. The theme's tokens sit on each shadow's host: a page's own `--card` on `:root` does not reach a diagram, a rule on `.graphally-view` does. The CLI lays out in the same shadow roots, so a render and the viewer agree.

## One page, many diagrams

Diagram tools you may know run a separate layout engine for each kind of diagram. graphally has one, the browser's: HTML and CSS place six kinds directly, two helpers do only what CSS cannot, and all eight come out as the same kind of SVG.

<img alt="Eight kinds of diagram, one layout engine: the browser's" src="diagrams/layouts.svg#gh-light-mode-only"><img alt="Eight kinds of diagram, one layout engine: the browser's" src="diagrams/layouts-dark.svg#gh-dark-mode-only">

Every kind of diagram is a page, so no kind needs a layout algorithm of its own:

- **Architecture and networks**: a grid map of areas (`grid-template-areas`) holding groups of nodes; VNets and subnets are nested groups.
- **Hierarchies**: one column per leaf and one row per level; a parent spans the columns of its children, and a connection to a list of children draws one bus.
- **Processes**: one column per step in the order of the flow, one subgrid row per lane.
- **Plans**: `schedule()` resolves `data-after` and durations into dates; `timeline()` makes a grid with one column per day, so a bar's left edge is its start date. `depend()` draws each dependency from the end of one task to the start of the next, clear of every bar.
- **Sequences**: `sequence()` gives each participant a column and each message a row, which CSS auto-placement cannot, and adds lifelines, activation bars, numbers and fragment boxes as plain elements styled by CSS.
- **Anything else**: phase and role charts, matrices, step cards; bands of cards line up with a chart's columns through `subgrid`.

`shape="…"` on an element draws it from a library of path templates (`shapes/`: flowchart, BPMN, stores, block arrows) over the box the browser gave it, with its background and border as fill and outline. There are 100 names, 29 general shapes and 71 for BPMN 2.0, each drawn below on its own at its default fill and outline.

<img alt="100 shape names: 29 general shapes, 71 for BPMN 2.0" src="diagrams/shapes.svg#gh-light-mode-only"><img alt="100 shape names: 29 general shapes, 71 for BPMN 2.0" src="diagrams/shapes-dark.svg#gh-dark-mode-only">

## Routing and labels

Connections are found by A* search over a sparse grid built from the boxes' edges and the channels between them. A path's cost counts:

- its length;
- its bends;
- crossings, priced above bends;
- running along another line or along a group's border;
- passing through groups the line does not belong to. A lane is not such a group: a box as wide as its parent, with a box of the same width above or below it and no border all round, is a row to cross, so a line between two lanes runs straight over the lanes between them.

Routing runs in two passes. The first picks the side each line leaves from. The second fixes where lines meet their boxes: lines that share a side split it evenly, one at the middle, two at a third and two thirds, n at k/(n+1), ordered so they do not cross. A line alone on its side runs straight to a facing side when the two meet inside the middle 80% of both: two lone ends meet nearest their middles, and a lone end moves to the other end's port when other lines share that one. A few rounds of rip-up and reroute follow, and then parallel segments are pulled apart. Where two lines still cross, one hops the other with a 4px arc, so a crossing never reads as a junction: the horizontal line, upwards, unless a bend or its arrowhead is too close; then the vertical one, towards the longer stretch of the line it crosses. A solid line hops a dashed one, whose dashes would break up a small arc, and lines of one bundle never hop each other.

Lines that share an end and say the same thing bundle: a connection with a list of sources or targets, or lines with the same label in the same style. A bundle meets its shared box at one point and routes as a tree: its longest line first, then each other line joins the lines already drawn. Its lines gather on one line across their way: the one through the unshared end nearest the shared box. Of two ways that cost the same, a line turns there, so lines from boxes side by side meet right beside them and run to the shared box as one. Joining costs what riding the rest of the tree to the shared box would, and a turn onto it costs a bend, so no line climbs far up the tree to come back down with it. The bundle draws one trunk and carries one label, and every arrowhead in it sits at least 36px past the trunk's last bend.

Labels are placed longest first, at candidate positions along their line. A candidate must avoid boxes, text, group borders, other labels and other lines.

## Stable layout and overrides

The source is the diagram; the SVG is compiled output, and its elements record where they landed. Every element with an id is wrapped in `<g data-id data-box="x,y,w,h">`, and every connection in `<g data-edge data-sides="out,in">`; corrections add `data-nudge`, `data-out` and `data-in`. Tools can find any element by its id.

When a diagram is rendered again, the CLI reads that layout back from the previous SVG, and every line that existed before keeps the sides it used, whether the author set them or the router chose them; only what changed moves. `--recompute` ignores the previous SVG.

Corrections live in the source: `nudge="dx,dy"` on an element moves it after layout, and `out` and `in` on a connection fix the sides it leaves and enters. Because they live in the source, an edit keeps them, and a render that finds one missing compared with the previous SVG reports it. `scripts/edit.mjs` patches moves and connections by key (a connection's `id`, else `from->to`, with `#2` for a repeat) and keeps the rest of the file as written.

## Terraform

`tf2graphally` drafts a diagram from the code; the agent renders it, looks, and adds what code cannot know, such as the users and the story.

<img alt="tf2graphally and the agent, as swimlanes" src="diagrams/terraform.svg#gh-light-mode-only"><img alt="tf2graphally and the agent, as swimlanes" src="diagrams/terraform-dark.svg#gh-dark-mode-only">

`scripts/tf2graphally.mjs` reads a Terraform root module and its local modules without running Terraform. It follows references through variables, locals and module outputs, and expands `for_each` over literal maps. It then writes a diagram file of what the configuration deploys:

- resource groups as `group` boxes;
- VNets holding subnets, and resources inside the subnet they are deployed into;
- App Service plans holding their apps;
- references as connections named by meaning: secrets, telemetry, private link, peering, routes.

Associations, role assignments, diagnostic settings and child resources fold into those connections and labels.

## Icons

Azure and AWS icons are not part of the skill. `scripts/fetch-icons.mjs` downloads them the first time a diagram is rendered, from their upstream sources:

- **Azure:** Microsoft's official icons as published in the draw.io repository, at the commit pinned in `assets/icon-sources/azure.txt`.
- **AWS:** the AWS Architecture Icons from the `aws-icons` package on the npm registry.

Each pack becomes one JSON file in `assets/icons/`, or in `~/.cache/graphally/icons` when the skill folder is read-only. Downloads use `curl` when it is available, so proxy settings apply, and Node's `fetch` otherwise. Without a network, diagrams still render, without vendor icons, and the output says how to fetch them.

Icon names are matched loosely, in both packs: `lambda`, `s3`, `app service` and `kv` all work. `icons=aws` on `<diagram>` makes AWS win names both vendors share, and `aws:` or `azure:` picks a pack for one icon. A small set of generic outline icons (people, devices, servers, documents) covers what has no vendor icon.

So only the agent's machine needs anything installed: every install route copies the same skill folder onto it, the icon packs arrive at its first render, and whoever reads a diagram installs nothing.

<img alt="Only the agent's machine needs anything installed: five routes copy the same skills/graphally folder onto it, and readers install nothing" src="diagrams/install.svg#gh-light-mode-only"><img alt="Only the agent's machine needs anything installed: five routes copy the same skills/graphally folder onto it, and readers install nothing" src="diagrams/install-dark.svg#gh-dark-mode-only">

## Theming and output

Colours are CSS custom properties in `assets/theme.css`, with a light and a dark set; a brand theme redefines the tokens and nothing else. Every figure paints its own background (the theme's `--bg`, or `background` on `<diagram>`), so it reads on a dark page as on a light one; with `background="none"` it takes the page's ground and needs the copy drawn for it. `render --themes` writes the dark copy beside the light one. On GitHub, two images whose addresses end in `#gh-light-mode-only` and `#gh-dark-mode-only` show the copy that matches the reader's GitHub theme; a `<picture>` element follows the reader's system theme, which can differ from GitHub's. A standalone SVG embeds its styles; an inlined one uses the page's tokens, and the viewer's take theirs from `.graphally-view`. Text stays text, and the SVG's `aria-label` describes the diagram in words.
