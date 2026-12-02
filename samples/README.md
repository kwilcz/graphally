# Showcase

Every figure here was drawn by an agent from a brief. Each folder holds the brief, the
source the agent wrote (`diagram.html`, which also opens in a browser), and the result in
both themes: `diagram.svg` and `diagram-dark.svg`, with PNGs. The pictures on this page
are the SVGs, so the animated samples move, and they follow your theme.

**Basic** samples are the everyday technical diagrams. Each one follows a recipe from the
skill's references: building blocks in a grid, and a JSON list of connections.

**Advanced** samples go past boxes and lines. They turn dates into grid columns, cut
shapes in CSS, place items by angle, or draw geometry around the layout. Most were made
for proposals, statements of work and solution designs.

**Designed for the point** samples began as briefs that name no kind of diagram. The agent
wrote down the point and who reads it, weighed three visual metaphors, kept one, and chose
what each visual variable carries; that design is a comment at the top of each source. The
technical ones are drawn in depth, from the brief an engineer would write.

| Basic | | Advanced | |
|---|---|---|---|
| [Architecture](#architecture) | Azure field-service platform | [Plan (Gantt)](#plan-gantt) | six-month migration plan |
| [AWS](#aws) | serverless photo sharing | [Phase and role chart](#phase-and-role-chart) | who does what in a move to AKS |
| [Network](#network) | hub, spokes, private endpoints | [Governance pyramid](#governance-pyramid) | who meets whom, and how often |
| [Terraform repository](#terraform-repository) | drafted from the code | [Scope target](#scope-target) | in scope, options, out of scope |
| [Process (BPMN)](#process-bpmn) | expense approval in four lanes | [Solution stack](#solution-stack) | the platform as layers |
| [Flowchart](#flowchart) | release pipeline, height as exposure | | |
| [Sequence](#sequence) | only the webhook marks it paid | | |
| [Hierarchy](#hierarchy) | a strand per subscription | | |
| [Icon diagram](#icon-diagram) | Entra application proxy | | |

| Designed for the point | | Technical, in depth | |
|---|---|---|---|
| [Why the cloud bill grew](#why-the-cloud-bill-grew) | the rise, magnified to scale | [Order platform on Azure](#order-platform-on-azure) | hub and spoke, private endpoints |
| [Where customer data comes from](#where-customer-data-comes-from) | records tidied stage by stage | [Telemetry ingestion on AWS](#telemetry-ingestion-on-aws) | validated once, split three ways |
| [The same brief, another design](#the-same-brief-another-design) | a lake that clears | [Landing zone network](#landing-zone-network) | all egress through the firewall |
| [Three waves to Azure](#three-waves-to-azure) | width for months, height for risk | [Insurance claim process](#insurance-claim-process) | BPMN, four ways a claim ends |
| [How a change reaches production](#how-a-change-reaches-production) | waits to scale, users as dots | [Retail platform landing zone](#retail-platform-landing-zone) | every flow and boundary in one figure |
| [Who is responsible for what](#who-is-responsible-for-what) | two territories that overlap | | |
| [The orders diagram, for business](#the-orders-diagram-for-business) | a wall where the order is saved | | |
| [A card that tilts as it's dragged](#a-card-that-tilts-as-its-dragged) | the motion, played over its trace | | |

## Basic

### Architecture

<picture><source media="(prefers-color-scheme: dark)" srcset="architecture/diagram-dark.svg"><img alt="Azure field-service platform" src="architecture/diagram.svg"></picture>

Tiers as columns, a platform band, async traffic dashed, external systems dashed. Shared
services (Key Vault, App Insights, the registry) appear as badges in the headers of the
tiers that use them, instead of wires.
[Brief](architecture/brief.md) · [source](architecture/diagram.html) · [PNG](architecture/diagram.png)

### AWS

<picture><source media="(prefers-color-scheme: dark)" srcset="aws/diagram-dark.svg"><img alt="Serverless photo sharing on AWS" src="aws/diagram.svg"></picture>

The same kind of diagram with the AWS pack: CloudFront and WAF at the edge, Lambda
functions behind API Gateway, and the asynchronous path from S3 through SQS and SNS
drawn dashed. CloudWatch and Secrets Manager are badges on the two function groups.
[Brief](aws/brief.md) · [source](aws/diagram.html) · [PNG](aws/diagram.png)

### Network

<picture><source media="(prefers-color-scheme: dark)" srcset="network/diagram-dark.svg"><img alt="Hub-and-spoke network: three doors in and out of Azure" src="network/diagram.svg"></picture>

The hub between its two spokes, each peering a grey bar that the firewall-bound traffic
runs through, and the three ways in and out of Azure numbered on its boundary. Route tables
are badges on the subnets that carry them, the four address spaces sit on one scale, and a
note lists what the brief leaves open.
[Brief](network/brief.md) · [source](network/diagram.html) · [PNG](network/diagram.png)

### Terraform repository

<picture><source media="(prefers-color-scheme: dark)" srcset="terraform/diagram-dark.svg"><img alt="Diagram of a Terraform repository" src="terraform/diagram.svg"></picture>

`tf2graphally` read the configuration in [`repo/`](terraform/repo) and wrote
[`draft.html`](terraform/draft.html) ([rendered](terraform/draft.svg)), without the agent
reading the HCL. The agent then added what Terraform cannot know, the users and the VPN
from head office, and rearranged the services.
[Brief](terraform/brief.md) · [source](terraform/diagram.html) · [PNG](terraform/diagram.png)

### Process (BPMN)

<picture><source media="(prefers-color-scheme: dark)" srcset="process/diagram-dark.svg"><img alt="Expense claim approval in BPMN: Finance reviews only approved claims over £1,000" src="process/diagram.svg"></picture>

Real BPMN, designed within the notation: one pool, four lanes, typed tasks and a
non-interrupting timer, with colour and size used as BPMN 2.0.2 section 7.5 allows. The
£1,000 check is the one large gateway; green leads only to payment, red only to rejection,
blue into Finance, the readers' own lane. Each notice is a throwing message event, its
envelope dark inside a ring of its outcome's colour, since the four lanes share one pool.
**Technique:** `shape=` events, gateways and typed tasks in a lane grid; connection colours
by outcome with `labelColor`; `--marker` keeps the envelopes dark.
[Brief](process/brief.md) · [source](process/diagram.html) · [PNG](process/diagram.png)

### Flowchart

<picture><source media="(prefers-color-scheme: dark)" srcset="flowchart/diagram-dark.svg"><img alt="Release pipeline: when the pipeline pages you, it has already undone its change" src="flowchart/diagram.svg"></picture>

Height is how far the new image has reached: not deployed, the staging slot, production.
The release climbs at the deploy and at the swap; each failure that pages on-call drops
back a level before it reaches the bell, so the undo visibly comes first. Stops that page
nobody are short grey spurs, and production stays empty until the swap. A flowchart is
designed like any figure; the ISO 5807 symbols are drawn when a brief asks for them.
**Technique:** the levels as page rows, the line and its drops as curves from the drawing
script, IBM Plex through `fonts=`.
[Brief](flowchart/brief.md) · [source](flowchart/diagram.html) · [PNG](flowchart/diagram.png)

### Sequence

<picture><source media="(prefers-color-scheme: dark)" srcset="sequence/diagram-dark.svg"><img alt="Checkout sequence: only Stripe's webhook marks the order paid" src="sequence/diagram.svg"></picture>

UML 2.5, designed within the notation. Columns tinted by owner (the shopper, third parties,
our Azure services) with the trust boundary as a line, a ring where each message crosses it.
The webhook that marks the order paid is the one red passage, with a note beside it; polling
is grey. A rail of chapters names the step ranges the runbook refers to.
**Technique:** `sequence()` for rows and fragments; owner tints and the boundary from the
drawing script; labels placed at the sender.
[Brief](sequence/brief.md) · [source](sequence/diagram.html) · [PNG](sequence/diagram.png)

### Hierarchy

<picture><source media="(prefers-color-scheme: dark)" srcset="hierarchy/diagram-dark.svg"><img alt="Fabrikam: ten subscriptions, one root" src="hierarchy/diagram.svg"></picture>

Each subscription is one strand, traced from the tenant root to its leaf; a bundle is as thick
as the subscriptions under its group, and each strand keeps its branch's colour.
Decommissioned is a dashed thread ending in an empty slot. The four levels the brief asks for
are columns with counts.
**Technique:** level bands as grid columns; the strands as curves from the drawing script,
offset within each bundle.
[Brief](hierarchy/brief.md) · [source](hierarchy/diagram.html) · [PNG](hierarchy/diagram.png)

### Icon diagram

<picture><source media="(prefers-color-scheme: dark)" srcset="icons/diagram-dark.svg"><img alt="Entra application proxy" src="icons/diagram.svg"></picture>

Figures: an icon over its name, in plain groups.
[Brief](icons/brief.md) · [source](icons/diagram.html) · [PNG](icons/diagram.png)

## Advanced

### Plan (Gantt)

<picture><source media="(prefers-color-scheme: dark)" srcset="plan/diagram-dark.svg"><img alt="Migration plan" src="plan/diagram.svg"></picture>

A task table beside the chart, a critical path, a blocked approval holding back the
pilot, parallel work, and only the dependencies that tell the story.
**Technique:** `schedule()` and `timeline()` turn dates into grid columns, so each bar's
left edge is its start date; `depend()` draws each dependency clear of the bars
([`plan.md`](../skills/graphally/references/plan.md)).
[Brief](plan/brief.md) · [source](plan/diagram.html) · [PNG](plan/diagram.png)

### Phase and role chart

<picture><source media="(prefers-color-scheme: dark)" srcset="phases/diagram-dark.svg"><img alt="Who does what in the move to AKS" src="phases/diagram.svg"></picture>

Four phases as chevrons, three teams as bands of cards, milestones on the boundaries
between phases, hand-offs between the teams, and a repeat badge on the wave that loops.
**Technique:** the bands line up with the phases through `subgrid`; the script finds each
boundary between two elements and puts a milestone on it
([`charts.md`](../skills/graphally/references/charts.md)).
[Brief](phases/brief.md) · [source](phases/diagram.html) · [PNG](phases/diagram.png)

### Governance pyramid

<picture><source media="(prefers-color-scheme: dark)" srcset="governance/diagram-dark.svg"><img alt="How the client and the partner work together" src="governance/diagram.svg"></picture>

The client's levels on the left, the partner's on the right, and on the spine between
them the forum where each level meets its counterpart, with how often it meets.
Escalations climb one slope; decisions come down the other.
**Technique:** each tier is a box in a grid cell, cut by `clip-path: polygon()` so its
slope continues the tier above; only the arrows come from the script
([`documents.md`](../skills/graphally/references/documents.md)).
[Brief](governance/brief.md) · [source](governance/diagram.html) · [PNG](governance/diagram.png)

### Scope target

<picture><source media="(prefers-color-scheme: dark)" srcset="scope/diagram-dark.svg"><img alt="What the proposal covers" src="scope/diagram.svg"></picture>

Certainty as rings: in scope at the centre, phase-2 options around it, out of scope
struck through on the outside. Four areas split by spokes, a ruler naming the rings, and
the headline numbers in the corners.
**Technique:** the rings are `semicircle` shapes stacked in one corner; a five-line
before-script places each item by its angle and distance from the centre
([`documents.md`](../skills/graphally/references/documents.md)).
[Brief](scope/brief.md) · [source](scope/diagram.html) · [PNG](scope/diagram.png)

### Solution stack

<picture><source media="(prefers-color-scheme: dark)" srcset="stack/diagram-dark.svg"><img alt="The solution, layer by layer" src="stack/diagram.svg"></picture>

The platform as five layers, from the landing zone up to what customers use, each with
the services it is built from, and the work that runs across every layer beside them.
**Technique:** the grid puts an empty cell beside each layer's card; the script draws an
isometric slab around each cell, bottom first, in shades mixed from the theme tokens
([`documents.md`](../skills/graphally/references/documents.md)).
[Brief](stack/brief.md) · [source](stack/diagram.html) · [PNG](stack/diagram.png)

## Designed for the point

### Why the cloud bill grew

<picture><source media="(prefers-color-scheme: dark)" srcset="cost-rise/diagram-dark.svg"><img alt="Most of the 24k rise is compute that grew with new customers" src="cost-rise/diagram.svg"></picture>

The whole 84k bill as one bar, to scale. The 24k rise fans out into three cards that keep
its proportions, so compute's share shows before a number is read. Hue says what drives
each cost (blue follows customers, warm follows what we keep); the idle test environment
is dashed.
**Technique:** the fan is three `clip-path: polygon()` ribbons between the bar and the
cards; the brackets come from the drawing script.
[Brief](cost-rise/brief.md) · [source](cost-rise/diagram.html) · [PNG](cost-rise/diagram.png)

### Where customer data comes from

<picture><source media="(prefers-color-scheme: dark)" srcset="data-lineage/diagram-dark.svg"><img alt="Your dashboards run on customer data that was cleaned three times" src="data-lineage/diagram.svg"></picture>

Four systems, three cleaning stages, two uses, and inside each stage the same records as
dots coloured by their system: scattered, with duplicates, in raw; sorted in cleaned;
joined into one row per customer in business-ready.
**Technique:** a seeded generator places the dots with `shape('circle', …)` in the drawing
script, so a re-render leaves them where they were; the flows are a JSON list.
[Brief](data-lineage/brief.md) · [source](data-lineage/diagram.html) · [PNG](data-lineage/diagram.png)

### The same brief, another design

<picture><source media="(prefers-color-scheme: dark)" srcset="data-lake/diagram-dark.svg"><img alt="Your dashboards start in four systems and pass three stages" src="data-lake/diagram.svg"></picture>

The brief above, designed again: the lakehouse as water that clears from murky to blue,
the silt thinning from zone to zone, the dashboards marketing uses at the clear end. One
agent wrote the design down; another built the figure from that note alone.
**Technique:** three `clip-path` zones share their seam heights to make one body of water;
the specks come from a seeded drawing script that keeps them out of the text.
[Brief](data-lake/brief.md) · [source](data-lake/diagram.html) · [PNG](data-lake/diagram.png)

### Three waves to Azure

<picture><source media="(prefers-color-scheme: dark)" srcset="migration-waves/diagram-dark.svg"><img alt="Easiest first, mainframe last: 120 applications in three waves" src="migration-waves/diagram.svg"></picture>

Each wave is as wide as its months and as tall as its risk, with one square per
application, so 70, 40 and 10 compare at a glance. The mainframe runs above all three
waves and is switched off at month 18; the landing zone built in wave 1 carries the rest.
**Technique:** a before-script makes one square per application from a `data-n` count;
the waves span columns of an 18-month grid.
[Brief](migration-waves/brief.md) · [source](migration-waves/diagram.html) · [PNG](migration-waves/diagram.png)

### How a change reaches production

<picture><source media="(prefers-color-scheme: dark)" srcset="release-gates/diagram-dark.svg"><img alt="Four checkpoints stand between your code and every customer" src="release-gates/diagram.svg"></picture>

Four checkpoints on one road. Each wait is drawn to scale under its step, and twenty dots
per step show the share of users who have the change: none, none, none, one, all. A
single red rail carries every failure back to the developer.
**Technique:** a before-script fills each meter of dots; the road is a `clip-path` arrow;
the rail and its drops come from the drawing script.
[Brief](release-gates/brief.md) · [source](release-gates/diagram.html) · [PNG](release-gates/diagram.png)

### Who is responsible for what

<picture><source media="(prefers-color-scheme: dark)" srcset="responsibility-split/diagram-dark.svg"><img alt="The provider runs the service, the client owns the business" src="responsibility-split/diagram.svg"></picture>

Two territories that overlap. The shared duties sit in the overlap, each card half
provider blue and half client amber, and the weekly board is a round table with a seat
for each side.
**Technique:** the zones span overlapping grid columns; each shared card is two halves,
one cut by `clip-path`; the two-tone rim is two `draw.arc` calls.
[Brief](responsibility-split/brief.md) · [source](responsibility-split/diagram.html) · [PNG](responsibility-split/diagram.png)

### The orders diagram, for business

<picture><source media="(prefers-color-scheme: dark)" srcset="order-journey/diagram-dark.svg"><img alt="An order is saved first; the rest follows in the background" src="order-journey/diagram.svg"></picture>

An engineer's topology of six systems, redrawn for business readers: four steps while
the customer waits, a wall with an "Order saved" seal, then two steps in the background,
numbered and in plain words, with the Azure names in small type.
**Technique:** two zones in one grid row; the wall and the tick come from the drawing
script; the connections are data. In a browser, the [SVG](order-journey/diagram.svg) moves:
the steps appear in order (`data-step`) and the order flows along the lines (`"flow": true`).
[Brief](order-journey/brief.md) · [source](order-journey/diagram.html) · [PNG](order-journey/diagram.png)

### A card that tilts as it's dragged

<picture><source media="(prefers-color-scheme: dark)" srcset="drag-tilt/diagram-dark.svg"><img alt="A dragged card tilts with the pointer's speed, on a spring: the card, and its angle against time" src="drag-tilt/diagram.svg"></picture>

A drag interaction explained to designers: the card on a stage, and its angle against time
below, from the spring model engineering built. In a browser, the
[SVG](drag-tilt/diagram.svg) plays it: the card is dragged and turns on the spring while a
playhead and a dot cross its trace, in step. The still, and the PNG, are the whole story:
the card at rest, the full trace, and the three moments named.
**Technique:** the stage in HTML, the cursor cut with `clip-path`; the drawing script runs
the spring model, draws the trace and finds the moments; `animate()` moves the card, the
cursor, the playhead and the dot on one loop, from the same simulation.
[Brief](drag-tilt/brief.md) · [source](drag-tilt/diagram.html) · [PNG](drag-tilt/diagram.png)

### Technical, in depth

The same skill on the everyday technical diagrams, from briefs an engineer would write.

#### Order platform on Azure

<picture><source media="(prefers-color-scheme: dark)" srcset="azure-platform/diagram-dark.svg"><img alt="Order platform: production architecture" src="azure-platform/diagram.svg"></picture>

The order's path in two colours: blue while the customer waits, purple once the order is
an event on Service Bus. AKS sits behind an internal Application Gateway that Front Door
reaches over Private Link, SQL and Cosmos DB behind private endpoints, and the SAP sync
drops from the Functions through the peering bar and the hub firewall, out over
ExpressRoute. Shared services appear once, as a band and as badges on what uses them.
**Technique:** `vnet` and `subnet` groups of borderless `figure`s, a disc on each crossing of
the region's edge, badges on the items that use the shared services, connections as data
([`network.md`](../skills/graphally/references/network.md)).
[Brief](azure-platform/brief.md) · [source](azure-platform/diagram.html) · [PNG](azure-platform/diagram.png)

#### Telemetry ingestion on AWS

<picture><source media="(prefers-color-scheme: dark)" srcset="aws-telemetry/diagram-dark.svg"><img alt="Telemetry is validated once, then split three ways" src="aws-telemetry/diagram.svg"></picture>

Every record passes one Lambda check, drawn as a slab standing across three tinted lanes:
live dashboards, the data lake and analytics, and the failure path. Solid lines move
records; dashed ones carry only table definitions or a metric. No zone is drawn: a note
says every service here is regional and runs across both zones itself.
**Technique:** `icons=aws`, the region and the lanes as boxes behind the items of one grid,
and the gate spanning the lane rows so its lines leave straight.
[Brief](aws-telemetry/brief.md) · [source](aws-telemetry/diagram.html) · [PNG](aws-telemetry/diagram.png)

#### Landing zone network

<picture><source media="(prefers-color-scheme: dark)" srcset="landing-zone/diagram-dark.svg"><img alt="Every packet leaving a spoke passes the hub firewall" src="landing-zone/diagram.svg"></picture>

Every packet leaving a spoke passes the hub firewall. Lines are coloured by where the
traffic goes, and each route table is written in the subnet it applies to. Peering is a
grey band with the traffic running through it; the gap between the spokes is marked as not
peered, so spoke-to-spoke traffic climbs to the firewall and back. Rings mark where lines
leave Azure.
**Technique:** `vnet` and `subnet` groups with route-table badges; the spokes' lines
through the peering bands are paths from the drawing script, the rest routed.
[Brief](landing-zone/brief.md) · [source](landing-zone/diagram.html) · [PNG](landing-zone/diagram.png)

#### Retail platform landing zone

<picture><source media="(prefers-color-scheme: dark)" srcset="retail-landing-zone/diagram-dark.svg"><img alt="Retail order platform: online and corp landing zones, hub and spoke" src="retail-landing-zone/diagram.svg"></picture>

The whole platform in one figure, as the brief asked. Both spokes sit above the hub, so each
peering is a short bar that its traffic runs through: DNS into the resolver, egress into the
firewall. Each crossing between zones is a disc on the edge it crosses, every subnet has its
range, the subnets whose routes lead to the firewall carry a signpost, and a note says what
the figure assumes.
**Technique:** one grid that every zone shares through `subgrid`; network names as tabs on
their borders; crossings as `via` points with a disc drawn on each; the peering bars and the
Service Bus fan drawn by the script.
[Brief](retail-landing-zone/brief.md) · [source](retail-landing-zone/diagram.html) · [PNG](retail-landing-zone/diagram.png)

#### Insurance claim process

<picture><source media="(prefers-color-scheme: dark)" srcset="claims-process/diagram-dark.svg"><img alt="Insurance claims: who decides, and the four ways a claim ends" src="claims-process/diagram.svg"></picture>

Seven lanes, a 14-day timer on the customer's task, the 10,000 EUR gateway before the
team lead, and the four ways a claim ends, which are the only coloured marks.
**Technique:** BPMN `shape=` events, tasks and gateways in a grid of lanes, connections as
data ([`process.md`](../skills/graphally/references/process.md)).
[Brief](claims-process/brief.md) · [source](claims-process/diagram.html) · [PNG](claims-process/diagram.png)
