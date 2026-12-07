# graphally

**AI-generated technical diagrams, rendered to SVG.**

An agent skill and the engine behind it. Your agent writes the diagram as a small web
page: HTML for the components and their nesting, CSS (mostly Tailwind-style utility
classes) for the layout, and a JSON list for the connections. graphally lays the page out
in a browser, routes the connections around the boxes, places the labels, applies the
theme, and writes an SVG and a PNG. Nobody writes a coordinate.

It draws architecture (with Azure and AWS icons), networks, hierarchies, BPMN processes,
flowcharts, sequence diagrams, Gantt plans and roadmaps, phase and role charts, figures
for proposals and solution designs, infographics and slides for business decks, and any
other figure a grid can hold, and drafts diagrams of Terraform repositories from the code.
A figure can wear your company's look: its licensed fonts and its own icon set.

<picture><source media="(prefers-color-scheme: dark)" srcset="samples/azure-platform/diagram-dark.png"><img alt="An Azure order platform: hub and spoke, private endpoints, the SAP sync through the hub firewall" src="samples/azure-platform/diagram.png"></picture>

Every figure above was drawn by an agent from a brief; the
[showcase](samples/README.md) has each one with its brief and the source the agent wrote.

| | |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="samples/cost-rise/diagram-dark.png"><img alt="Why the cloud bill grew: two bills hung from one slot, length to scale" src="samples/cost-rise/diagram.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="samples/data-lineage/diagram-dark.png"><img alt="Where customer data comes from: a metro map, one line per source system" src="samples/data-lineage/diagram.png"></picture> |
| **Why the cloud bill grew.** The bill printed twice, length to scale; the new paper is the three causes. | **Where customer data comes from.** A metro map, read back from "you are here". |
| <picture><source media="(prefers-color-scheme: dark)" srcset="samples/migration-waves/diagram-dark.png"><img alt="Three waves to Azure: a square per application, the core apps last" src="samples/migration-waves/diagram.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="samples/release-gates/diagram-dark.png"><img alt="How a change reaches production: four gates and one way back" src="samples/release-gates/diagram.png"></picture> |
| **Three waves to Azure.** A square per application on an 18-month axis; only the core apps are tied to the mainframe. | **How a change reaches production.** Four gates, one red way back, and the users who have the change. |
| <picture><source media="(prefers-color-scheme: dark)" srcset="samples/responsibility-split/diagram-dark.png"><img alt="Who is responsible for what: two fields that overlap" src="samples/responsibility-split/diagram.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="samples/data-lake/diagram-dark.png"><img alt="The same data-lineage brief, designed as four strands braided into one ribbon" src="samples/data-lake/diagram.png"></picture> |
| **Who is responsible for what.** Two fields that overlap; the shared areas and the joint board sit where they cross. | **The same brief, another design.** Four strands, straightened and braided into one ribbon. |
| <picture><source media="(prefers-color-scheme: dark)" srcset="samples/aws-telemetry/diagram-dark.png"><img alt="Telemetry ingestion on AWS: validated once, split three ways" src="samples/aws-telemetry/diagram.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="samples/landing-zone/diagram-dark.png"><img alt="Landing zone network: all spoke egress through the hub firewall" src="samples/landing-zone/diagram.png"></picture> |
| **Telemetry ingestion on AWS.** Validated once, then split three ways. | **Landing zone network.** Every spoke's egress through the hub firewall. |
| <picture><source media="(prefers-color-scheme: dark)" srcset="samples/claims-process/diagram-dark.png"><img alt="Insurance claim process in BPMN, the customer as a separate pool" src="samples/claims-process/diagram.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="samples/order-journey/diagram-dark.png"><img alt="An order is saved while the shopper waits; the follow-up happens behind the scenes" src="samples/order-journey/diagram.png"></picture> |
| **Insurance claim process.** BPMN; the four ways a claim ends are the only colour. | **The orders diagram, for business.** What the shopper waits for, and the notice that drops behind the scenes. |

Every diagram comes in a light and a dark theme from the same source: `render --themes`
writes both, a page shows the one that matches its reader, and a diagram opened in a
browser follows the system setting.

| Light | Dark |
|---|---|
| <img alt="Why the cloud bill grew, light theme" src="samples/cost-rise/diagram.png"> | <img alt="Why the cloud bill grew, dark theme" src="samples/cost-rise/diagram-dark.png"> |

## Install for your agent

The skill is self-contained: one folder with its instructions, scripts and assets. It
needs **Node.js 18 or later** and **Chrome, Chromium or Edge** on the machine where the
agent runs. There is no `npm install` and nothing to clone. The first render downloads
the icon packs (Azure, AWS and Phosphor's line icons) into the skill, which takes a few
seconds once, and a diagram that names a Google font downloads it on first use.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/install-dark.svg"><img alt="Only the agent's machine needs anything installed: five routes copy the same skills/graphally folder onto it, and readers install nothing" src="docs/diagrams/install.svg"></picture>

**Claude Code**

```text
/plugin install graphally --marketplace kwilcz/graphally
```

On versions of Claude Code without the one-step form, run
`/plugin marketplace add kwilcz/graphally` and then `/plugin install graphally@graphally`.

**GitHub CLI** (2.90 or later), for Claude Code, GitHub Copilot, Cursor, Codex, Gemini CLI
and the other agents it supports:

```sh
gh skill install kwilcz/graphally --all --scope user
```

**GitHub Copilot CLI**

```sh
copilot plugin marketplace add kwilcz/graphally
copilot plugin install graphally@graphally
```

The plugin also brings the [graphally canvas](com.github.copilot/extensions/graphally-canvas) to the
GitHub Copilot app: a diagram in the side panel that you and the agent edit together, by dragging
boxes where its layout allows rather than by coordinates.

**skills CLI**

```sh
npx skills add kwilcz/graphally --skill '*' -g
```

**Claude.ai and Claude Desktop**: download `graphally-skill.zip` from the
[latest release](https://github.com/kwilcz/graphally/releases/latest) and upload it under
Settings → Capabilities → Skills.

If no browser is found, the skill says so; `npx playwright install chromium` installs
one, or set `CHROMIUM_PATH` to an existing browser. Without internet access, diagrams
render without vendor icons until `node skills/graphally/scripts/fetch-icons.mjs` is run
once online.

## Use

Ask your agent for a diagram as you would ask a colleague: "draw the architecture of
this service", "diagram the Terraform in ./infra", "a sequence diagram of the checkout".

Or name the kind yourself. Beside the `graphally` skill, which holds the engine and draws
anything, come entry skills that the agent can also pick on its own: `diagram` (any figure,
its form chosen for the point), `infographic` (slides, one-pagers, fact sheets),
`architecture-diagram`, `flowchart`, `bpmn`, `sequence-diagram`, `roadmap`, `org-chart` and
`terraform-diagram`. In Claude Code, GitHub Copilot and VS Code they run as
`/graphally:infographic` and so on; in Codex as `$infographic`. Each sends the agent to
graphally with the right reference, so installing `graphally` alone still draws everything.
The agent writes the source, renders it, fixes anything reported, and looks at a preview
once.

Every diagram source is also a page: open the `.html` file in a browser (a double-click
will do) and it draws itself. The render adds a three-line header that loads graphally's
viewer from [jsDelivr](https://www.jsdelivr.com), so a colleague without the skill can
read the diagram, edit its text and reload. GitHub shows `.html` files as source, so the
rendered `.svg` stays the file to embed in a README. To work offline or behind a strict
firewall, commit [`skills/graphally/viewer/graphally.min.js`](skills/graphally/viewer/graphally.min.js)
next to the diagrams and point the header's `src` at it; `graphallyOptions` (see the top of
[`viewer.js`](skills/graphally/scripts/lib/viewer.js)) points the icons and the typeface at a
mirror.

Your company's look travels with the diagrams. Keep a brand folder beside them: the font files
your licence covers, named in each diagram with CSS's own `@font-face`, and your icon set as a
folder of SVG files or a sprite, named with `icon-sets="acme: ../brand/icons"` and drawn as
`<icon name="acme:shield">`. The render measures the text in your font and puts it in the SVG
(or leaves it out, with `embed-fonts="no"`, where the licence forbids embedding); one-colour
icons take the colour the CSS gives them. The skill's
[fonts](skills/graphally/references/fonts.md) and [icons](skills/graphally/references/icons.md)
references have the details.

Each diagram gets a look of its own: the agent has artistic freedom, and designs every figure for
its content and its reader, with no house style to repeat. When a set of diagrams must look alike
(one document, a series, your company's style), the style can be shared or enforced: keep it in one
file in the diagrams' folder, a `<style>` with your palette as CSS custom properties, your fonts and
the classes the diagrams share, and include it in each diagram with
`<include src="house-style.html"></include>`. Or ask the agent to follow an existing diagram's style.

To put diagrams in a page of your own (a site, a wiki, a report), load the viewer once and
write any number of `<diagram>` elements where they should appear. Each one is isolated:
its `<style>`, scripts, connections and ids belong to it alone, and your page's CSS does not
reach it, so ten diagrams can each have a `.card` and an `id=api` of their own. Your page
restyles them only through the theme's tokens, set on the box each is drawn in:
`.graphally-view { --woad: #e30613; }`.

The source looks like this:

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

The page uses whatever CSS lays it out best: utility classes with Tailwind's names
(`grid grid-cols-3 gap-x-20`), building blocks that look like graphally (`node`, `group`,
`band`, `key`), shapes (`shape="cylinder"`, `shape="gateway exclusive"`), and two helpers for
what CSS cannot do, dates to grid columns and messages to rows. A short drawing script adds
marks that have no box, such as a gate on a boundary. The whole format is in
[`skills/graphally/references/format.md`](skills/graphally/references/format.md), with a page
per kind of diagram beside it.

**Source and output.** The `.html` source is the diagram; the SVG next to it is compiled
output. Edit the source and render again: the render reads the previous SVG's layout, so
what you did not change stays where it was. Corrections made by hand live in the
source (`nudge="0,24"` on an element, `"out": "bottom"` on a connection), so they survive
later edits, and a render that loses one says so. To commit the SVGs for your docs but keep
them out of pull-request diffs, mark them as generated in `.gitattributes`:

```text
*.svg linguist-generated=true
```

Colours are CSS tokens in `skills/graphally/assets/theme.css`, with a light and a dark
set, so a brand theme only redefines them (in a page, on `.graphally-view`).

## Use the engine directly

The engine is also the npm package `graphally`, for tools, pipelines and CI without an
agent: a command, and a Node API (`import { render } from 'graphally'`).

```sh
npx graphally render diagram.html --png
```

From a clone, the skill's scripts do the same and more:

```sh
node skills/graphally/scripts/graphally.mjs render diagram.html --png    # SVG and a half-size preview PNG
node skills/graphally/scripts/graphally.mjs render diagram.html --png2x  # a sharp PNG to publish
node skills/graphally/scripts/graphally.mjs render diagram.html --themes  # also diagram-dark.svg, the dark theme
node skills/graphally/scripts/graphally.mjs render diagram.html --recompute  # lay out afresh, ignoring the previous SVG
node skills/graphally/scripts/graphally.mjs render a.html b.html c.html  # several files in one browser, in parallel
node skills/graphally/scripts/edit.mjs diagram.html --move db 0,20 --connect api cache "reads"  # patch moves and connections
node skills/graphally/scripts/tf2graphally.mjs ./infra --out diagram.html  # a Terraform configuration, drafted
node skills/graphally/scripts/fetch-icons.mjs                            # download or refresh the icon packs
```

## Samples

[The showcase](samples/README.md) has every sample, in your theme, with the brief the agent
was given and the source it wrote.

- **Basic**, the everyday technical diagrams: [architecture](samples/README.md#architecture),
  [AWS](samples/README.md#aws), [network](samples/README.md#network),
  [Terraform repository](samples/README.md#terraform-repository),
  [BPMN process](samples/README.md#process-bpmn), [flowchart](samples/README.md#flowchart),
  [sequence](samples/README.md#sequence), [hierarchy](samples/README.md#hierarchy),
  [icon diagram](samples/README.md#icon-diagram).
- **Advanced**, figures that go past boxes and lines, most of them for proposals and
  solution designs: [Gantt plan](samples/README.md#plan-gantt),
  [phase and role chart](samples/README.md#phase-and-role-chart),
  [governance pyramid](samples/README.md#governance-pyramid),
  [scope target](samples/README.md#scope-target),
  [solution stack](samples/README.md#solution-stack).
- **Designed for the point**, from briefs that name no kind of diagram:
  [why the cloud bill grew](samples/README.md#why-the-cloud-bill-grew),
  [where customer data comes from](samples/README.md#where-customer-data-comes-from) and
  [the same brief, another design](samples/README.md#the-same-brief-another-design),
  [three waves to Azure](samples/README.md#three-waves-to-azure),
  [how a change reaches production](samples/README.md#how-a-change-reaches-production),
  [who is responsible for what](samples/README.md#who-is-responsible-for-what),
  [the orders diagram, for business](samples/README.md#the-orders-diagram-for-business),
  [a card that tilts as it's dragged](samples/README.md#a-card-that-tilts-as-its-dragged),
  [agents on your backlog](samples/README.md#agents-on-your-backlog);
  and, in depth, [an Azure platform](samples/README.md#order-platform-on-azure),
  [AWS telemetry ingestion](samples/README.md#telemetry-ingestion-on-aws),
  [a landing zone network](samples/README.md#landing-zone-network),
  [a BPMN claim process](samples/README.md#insurance-claim-process) and
  [a retail platform landing zone](samples/README.md#retail-platform-landing-zone).

## Releases

Every pull request merged into `main` that changes what a release ships (the skill folders, the
Copilot extension, the manifests or the licence) is a release, and its label chooses which:
`build` (the default, also with no label), `minor` or `major`. A merge of samples, docs or
tools alone releases nothing, unless it carries one of those labels. At the merge, the release
workflow works out the next version from the last tag, commits it to `main`, tags it and
publishes the release with the skill attached; on the pull request, its summary says which
version the merge will make, or that it makes none. The version lives in `SKILL.md`, the three plugin manifests and the skill folder's
`package.json`: `node tools/version.mjs` prints it, and `--check` checks that they agree.
Diagrams load the viewer of their major version (`…/graphally@3/…`), which follows its
latest release.

The skill folder is also the npm package `graphally`, with nothing copied: the `graphally`
command (`scripts/graphally.mjs`), the Node API (`import { render } from 'graphally'`, the
same render the command runs), the browser engine (`graphally/engine`), source edits
(`graphally/edits`) and the viewer (`graphally/viewer`). Agents keep using the skill's own
copy, which works without a network. Each release stages the package on npm at the same
version, through trusted publishing (no token is kept) while the repository variable
`NPM_PUBLISH` is `true`; it goes live when a maintainer approves it with 2FA on npmjs.com
(Staged Packages) or with `npm stage approve`.

## Repository

| Path | Contains |
|---|---|
| [`skills/graphally/`](skills/graphally) | the skill, which is also the npm package: `SKILL.md`, `references/`, `scripts/` (the engine, the CLI and its Node API), `viewer/`, `assets/` (theme, icons), `package.json` |
| [`plugin.json`](plugin.json) | the [Agent Plugins](https://agent-plugins.org/specification) 1.0.0 manifest, for clients that read the open format; they find the skill in `skills/` |
| [`.claude-plugin/`](.claude-plugin) | the Claude Code plugin and marketplace manifests |
| [`com.github.copilot/extensions/graphally-canvas/`](com.github.copilot/extensions/graphally-canvas) | the canvas for the GitHub Copilot app, which Copilot loads from the plugin |
| [`samples/`](samples) | briefs and the diagrams drawn from them; [the showcase](samples/README.md) |
| [`docs/design.md`](docs/design.md) | how graphally works, illustrated with diagrams it drew ([sources](docs/diagrams)) |
| [`tools/`](tools) | maintenance scripts, such as rebuilding the icon pack |

## Licence

graphally is licensed under the [Apache License, Version 2.0](LICENSE): you may use,
copy, modify and redistribute it, commercially included, provided you keep the copyright
and licence notices ([NOTICE](NOTICE)). The diagrams you make with it are yours.

Cloud icons are not part of graphally and not covered by this licence. The skill
downloads Microsoft's Azure icons from the draw.io project and the AWS Architecture Icons
from the npm registry; they remain subject to Microsoft's and Amazon's terms. Phosphor's
line icons (MIT licence) come from the npm registry, and Google fonts from Fontsource,
under their open licences. Your own fonts and icons stay under the terms you have them on.
