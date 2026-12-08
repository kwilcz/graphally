# graphally

**Technical diagrams that your agent writes as a web page, rendered to SVG.**

graphally is an agent skill and the engine behind it. The agent writes a diagram as a small page: HTML for the parts and their nesting, CSS for the layout, a JSON list for the connections. graphally lays the page out in a browser, routes the connections around the boxes, places the labels and writes an SVG and a PNG, in a light and a dark theme. Nobody writes a coordinate.

<img alt="An Azure order platform: hub and spoke, private endpoints, the SAP sync through the hub firewall" src="samples/azure-platform/diagram.png#gh-light-mode-only"><img alt="An Azure order platform: hub and spoke, private endpoints, the SAP sync through the hub firewall" src="samples/azure-platform/diagram-dark.png#gh-dark-mode-only">

## What it draws

Diagram tools you may know run a separate layout engine for each kind of diagram. In graphally every kind is a web page, so one layout engine, the browser's, places them all: HTML and CSS lay out six kinds directly, and for plans and sequence diagrams a helper first turns dates and messages into grid columns and rows.

<img alt="Eight kinds of diagram, one layout engine: architecture, networks, hierarchies, BPMN processes, flowcharts and charts of your own are placed by HTML and CSS; plans and sequence diagrams go through a helper first; all come out as SVG" src="docs/diagrams/layouts.svg#gh-light-mode-only"><img alt="Eight kinds of diagram, one layout engine: architecture, networks, hierarchies, BPMN processes, flowcharts and charts of your own are placed by HTML and CSS; plans and sequence diagrams go through a helper first; all come out as SVG" src="docs/diagrams/layouts-dark.svg#gh-dark-mode-only">

Beyond these come infographics and slides, diagrams drafted from Terraform code, and figures designed around a single point. A figure can wear your company's look: its licensed fonts and its own icon set.

## From source to figure

This is a whole diagram, and below it is what graphally draws from it:

```html
<diagram width=1000 background=none>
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

<img alt="The source above, drawn: Front Door, the Orders API and the Orders DB in three groups, joined by lines labelled HTTPS and writes" src="docs/diagrams/example.svg#gh-light-mode-only"><img alt="The source above, drawn: Front Door, the Orders API and the Orders DB in three groups, joined by lines labelled HTTPS and writes" src="docs/diagrams/example-dark.svg#gh-dark-mode-only">

The browser places every box; graphally draws the lines, the icons and the theme. The page can use any CSS that lays it out best: utility classes with Tailwind's names, graphally's building blocks (`node`, `group`, `band`), shapes such as cylinders and BPMN gateways, and a short drawing script for marks that have no box. The whole format is in [`references/format.md`](skills/graphally/references/format.md), and [How graphally works](docs/design.md) follows a render through the browser.

## Examples

Every figure here was drawn by an agent from a brief, and shows in your GitHub theme. The [showcase](samples/README.md) has each one with its brief and the source the agent wrote.

|  |  |
| --- | --- |
| <img alt="Why the cloud bill grew: two bills hung from one slot, length to scale" src="samples/cost-rise/diagram.png#gh-light-mode-only"><img alt="Why the cloud bill grew: two bills hung from one slot, length to scale" src="samples/cost-rise/diagram-dark.png#gh-dark-mode-only"> | <img alt="Where customer data comes from: a metro map, one line per source system" src="samples/data-lineage/diagram.png#gh-light-mode-only"><img alt="Where customer data comes from: a metro map, one line per source system" src="samples/data-lineage/diagram-dark.png#gh-dark-mode-only"> |
| **Why the cloud bill grew.** The bill printed twice, length to scale; the new paper is the three causes. | **Where customer data comes from.** A metro map, read back from "you are here". |
| <img alt="Three waves to Azure: a square per application, the core apps last" src="samples/migration-waves/diagram.png#gh-light-mode-only"><img alt="Three waves to Azure: a square per application, the core apps last" src="samples/migration-waves/diagram-dark.png#gh-dark-mode-only"> | <img alt="How a change reaches production: four gates and one way back" src="samples/release-gates/diagram.png#gh-light-mode-only"><img alt="How a change reaches production: four gates and one way back" src="samples/release-gates/diagram-dark.png#gh-dark-mode-only"> |
| **Three waves to Azure.** A square per application on an 18-month axis; only the core apps are tied to the mainframe. | **How a change reaches production.** Four gates, one red way back, and the users who have the change. |
| <img alt="Who is responsible for what: two fields that overlap" src="samples/responsibility-split/diagram.png#gh-light-mode-only"><img alt="Who is responsible for what: two fields that overlap" src="samples/responsibility-split/diagram-dark.png#gh-dark-mode-only"> | <img alt="The same data-lineage brief, designed as four strands braided into one ribbon" src="samples/data-lake/diagram.png#gh-light-mode-only"><img alt="The same data-lineage brief, designed as four strands braided into one ribbon" src="samples/data-lake/diagram-dark.png#gh-dark-mode-only"> |
| **Who is responsible for what.** Two fields that overlap; the shared areas and the joint board sit where they cross. | **The same brief, another design.** Four strands, straightened and braided into one ribbon. |
| <img alt="Telemetry ingestion on AWS: validated once, split three ways" src="samples/aws-telemetry/diagram.png#gh-light-mode-only"><img alt="Telemetry ingestion on AWS: validated once, split three ways" src="samples/aws-telemetry/diagram-dark.png#gh-dark-mode-only"> | <img alt="Landing zone network: all spoke egress through the hub firewall" src="samples/landing-zone/diagram.png#gh-light-mode-only"><img alt="Landing zone network: all spoke egress through the hub firewall" src="samples/landing-zone/diagram-dark.png#gh-dark-mode-only"> |
| **Telemetry ingestion on AWS.** Validated once, then split three ways. | **Landing zone network.** Every spoke's egress through the hub firewall. |
| <img alt="Insurance claim process in BPMN, the customer as a separate pool" src="samples/claims-process/diagram.png#gh-light-mode-only"><img alt="Insurance claim process in BPMN, the customer as a separate pool" src="samples/claims-process/diagram-dark.png#gh-dark-mode-only"> | <img alt="An order is saved while the shopper waits; the follow-up happens behind the scenes" src="samples/order-journey/diagram.png#gh-light-mode-only"><img alt="An order is saved while the shopper waits; the follow-up happens behind the scenes" src="samples/order-journey/diagram-dark.png#gh-dark-mode-only"> |
| **Insurance claim process.** BPMN; the four ways a claim ends are the only colour. | **The orders diagram, for business.** What the shopper waits for, and the notice that drops behind the scenes. |

## Install for your agent

Only the agent's machine needs anything installed: every route below copies the same `skills/graphally` folder onto it, and whoever reads the diagrams installs nothing.

<img alt="Only the agent's machine needs anything installed: five routes copy the same skills/graphally folder onto it, and readers install nothing" src="docs/diagrams/install.svg#gh-light-mode-only"><img alt="Only the agent's machine needs anything installed: five routes copy the same skills/graphally folder onto it, and readers install nothing" src="docs/diagrams/install-dark.svg#gh-dark-mode-only">

The skill needs **Node.js 18 or later** and **Chrome, Chromium or Edge** on the machine where the agent runs. There is nothing to clone and no `npm install`.

**Claude Code**

```text
/plugin install graphally --marketplace kwilcz/graphally
```

<details><summary><b>GitHub CLI</b>, for GitHub Copilot, Cursor, Codex, Gemini CLI and other agents</summary>

Version 2.90 or later:

```sh
gh skill install kwilcz/graphally --all --scope user
```

</details>

<details><summary><b>GitHub Copilot CLI</b>, with the canvas for the Copilot app</summary>

```sh
copilot plugin marketplace add kwilcz/graphally
copilot plugin install graphally@graphally
```

The plugin also brings the [graphally canvas](com.github.copilot/extensions/graphally-canvas) to the GitHub Copilot app: a diagram in the side panel that you and the agent edit together.

</details>

<details><summary><b>skills CLI</b></summary>

```sh
npx skills add kwilcz/graphally --skill '*' -g
```

</details>

<details><summary><b>Claude.ai and Claude Desktop</b></summary>

Download `graphally-skill.zip` from the [latest release](https://github.com/kwilcz/graphally/releases/latest) and upload it under Settings → Capabilities → Skills.

</details>

<details><summary><b>Claude Code without the one-step install</b></summary>

```text
/plugin marketplace add kwilcz/graphally
/plugin install graphally@graphally
```

</details>

No browser found, or no internet access? See [troubleshooting](docs/guide.md#troubleshooting).

## Use

Ask your agent as you would ask a colleague: "draw the architecture of this service", "diagram the Terraform in ./infra", "a sequence diagram of the checkout". The agent writes the source, renders it, fixes what the render reports and looks at a preview.

Or name the kind yourself. Each entry skill sends the agent to graphally with the right reference, so installing `graphally` alone still draws everything. They run as `/graphally:flowchart` in Claude Code, GitHub Copilot and VS Code, and as `$flowchart` in Codex.

| Skill                  | Draws                                                             |
| ---------------------- | ----------------------------------------------------------------- |
| `graphally`            | anything; the engine every other skill hands over to              |
| `diagram`              | any figure, its form chosen for the point it makes                |
| `infographic`          | slides, one-pagers, fact sheets, numbers drawn to scale           |
| `architecture-diagram` | services, networks and trust boundaries, with Azure and AWS icons |
| `flowchart`            | steps, decisions, loops and end states                            |
| `bpmn`                 | pools, lanes, tasks, events and gateways                          |
| `sequence-diagram`     | participants and their messages in time                           |
| `roadmap`              | phases, milestones and Gantt plans on a time axis                 |
| `org-chart`            | reporting lines, teams and any other tree                         |
| `terraform-diagram`    | a Terraform repository, drafted from the code                     |

The `.html` source is the diagram, and it opens in any browser: a colleague without the skill can read it, edit its text and reload. The `.svg` is the file to embed. [Working with diagrams](docs/guide.md) covers what to commit, diagrams in your own pages, your company's look and the command line.

## Documentation

- [Working with diagrams](docs/guide.md): source and output, your own pages, your company's look, the command line, troubleshooting.
- [How graphally works](docs/design.md): the pipeline, layout, routing, stable layout and theming, each drawn by graphally.
- [The format](skills/graphally/references/format.md), with a reference per kind of diagram.
- [The showcase](samples/README.md): every sample with its brief and its source.
- [Contributing](docs/CONTRIBUTING.md): the repository, its checks and how releases work.

## Licence

graphally is licensed under the [Apache License, Version 2.0](LICENSE): you may use, copy, modify and redistribute it, commercially included, provided you keep the copyright and licence notices ([NOTICE](NOTICE)). The diagrams you make with it are yours.

Cloud icons are not part of graphally and not covered by this licence. The skill downloads Microsoft's Azure icons from the draw.io project and the AWS Architecture Icons from the npm registry; they remain subject to Microsoft's and Amazon's terms. Phosphor's line icons (MIT licence) come from the npm registry, and Google fonts from Fontsource, under their open licences. Your own fonts and icons stay under the terms you have them on.
