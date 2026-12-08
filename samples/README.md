# Showcase

Every figure here was drawn by an agent from a brief. Each folder holds the brief, the source the agent wrote (`diagram.html`, which also opens in a browser), and the result in both themes: `diagram.svg` and `diagram-dark.svg`, with PNGs. The pictures on this page are the SVGs, so the animated samples move, and they follow your theme.

**Basic** samples are the everyday technical diagrams: architecture, networks, processes, sequences, hierarchies. Each is designed within its kind: what the reader must see first decides the layout, and colour carries meaning.

**Advanced** samples go past boxes and lines. They turn dates into grid columns, cut shapes in CSS, place items by angle, or draw geometry around the layout. Most were made for proposals, statements of work and solution designs.

**Designed for the point** samples began as briefs that name no kind of diagram. The agent wrote down the point and who reads it, weighed three visual metaphors, kept one, and chose what each visual variable carries. The technical ones are drawn in depth, from the brief an engineer would write.

Most sources open with their design as a comment: the point and its reader, the forms weighed and the one kept, what the numbers and colours carry, and how it is built.

| Basic |  | Advanced |  |
| --- | --- | --- | --- |
| [Architecture](#architecture) | requests across, events below | [Plan (Gantt)](#plan-gantt) | go-live rests on one cluster |
| [AWS](#aws) | a request lane and a queue lane | [Phase and role chart](#phase-and-role-chart) | teams as lines through four phases |
| [Network](#network) | hub, spokes, private endpoints | [Governance pyramid](#governance-pyramid) | split down the middle, meetings as clasps |
| [Terraform repository](#terraform-repository) | drafted from the code | [Scope target](#scope-target) | the fixed-price line as one ring |
| [Process (BPMN)](#process-bpmn) | expense approval in four lanes | [Solution stack](#solution-stack) | five plates, one core through all |
| [Flowchart](#flowchart) | release pipeline, height as exposure |  |  |
| [Sequence](#sequence) | only the webhook marks it paid |  |  |
| [Hierarchy](#hierarchy) | a strand per subscription |  |  |
| [Icon diagram](#icon-diagram) | one line through the wall, outward |  |  |

| Designed for the point |  | Technical, in depth |  |
| --- | --- | --- | --- |
| [Why the cloud bill grew](#why-the-cloud-bill-grew) | two bills hung from one slot | [Order platform on Azure](#order-platform-on-azure) | hub and spoke, private endpoints |
| [Where customer data comes from](#where-customer-data-comes-from) | a metro map from "you are here" | [Telemetry ingestion on AWS](#telemetry-ingestion-on-aws) | validated once, split three ways |
| [The same brief, another design](#the-same-brief-another-design) | four strands braided into one ribbon | [Landing zone network](#landing-zone-network) | all egress through the firewall |
| [Three waves to Azure](#three-waves-to-azure) | a square per app, the core apps last | [Insurance claim process](#insurance-claim-process) | BPMN, the customer as its own pool |
| [How a change reaches production](#how-a-change-reaches-production) | four gates, one way back | [Retail platform landing zone](#retail-platform-landing-zone) | every flow and boundary in one figure |
| [Who is responsible for what](#who-is-responsible-for-what) | two fields, one shared board |  |  |
| [The orders diagram, for business](#the-orders-diagram-for-business) | a notice drops behind the scenes |  |  |
| [A card that tilts as it's dragged](#a-card-that-tilts-as-its-dragged) | key poses over the spring's trace |  |  |
| [Agents on your backlog](#agents-on-your-backlog) | one way into production |  |  |

## Basic

### Architecture

<img alt="Field-service platform on Azure: requests run across, events drop below" src="architecture/diagram.svg#gh-light-mode-only"><img alt="Field-service platform on Azure: requests run across, events drop below" src="architecture/diagram-dark.svg#gh-dark-mode-only">

The subscription is one tinted territory. A request runs straight across its middle row in solid blue; the events Service Bus carries drop below it in dashed purple, to be handled later. Shared services (Key Vault, Container Registry, monitoring) are badges on what uses them, and a key names the four kinds of line. **Technique:** one outer grid that every row shares through `subgrid`, so the request path runs straight; connections coloured by kind; badges for the shared services. [Brief](architecture/brief.md) · [source](architecture/diagram.html) · [PNG](architecture/diagram.png)

### AWS

<img alt="Serverless photo sharing on AWS: the request path, and what a queue runs afterwards" src="aws/diagram.svg#gh-light-mode-only"><img alt="Serverless photo sharing on AWS: the request path, and what a queue runs afterwards" src="aws/diagram-dark.svg#gh-dark-mode-only">

A loop. The customer's request runs left to right along a blue lane until it ends in storage; once a photo lands in S3, the asynchronous work turns back along a purple lane through the queue and returns to the customer as a push. One frame holds every Lambda function, and one line ties it to the services they all share. **Technique:** one grid shared through `subgrid` (the region, the functions frame, the shared band); lane tints painted behind the region's rows; connections coloured by path. [Brief](aws/brief.md) · [source](aws/diagram.html) · [PNG](aws/diagram.png)

### Network

<img alt="Hub-and-spoke network: three doors in and out of Azure" src="network/diagram.svg#gh-light-mode-only"><img alt="Hub-and-spoke network: three doors in and out of Azure" src="network/diagram-dark.svg#gh-dark-mode-only">

The hub between its two spokes, each peering a grey bar that the firewall-bound traffic runs through, and the three ways in and out of Azure numbered on its boundary. Route tables are badges on the subnets that carry them, the four address spaces sit on one scale, and a note lists what the brief leaves open. [Brief](network/brief.md) · [source](network/diagram.html) · [PNG](network/diagram.png)

### Terraform repository

<img alt="Diagram of a Terraform repository" src="terraform/diagram.svg#gh-light-mode-only"><img alt="Diagram of a Terraform repository" src="terraform/diagram-dark.svg#gh-dark-mode-only">

`tf2graphally` read the configuration in [`repo/`](terraform/repo) and wrote [`draft.html`](terraform/draft.html) ([rendered](terraform/draft.svg)), without the agent reading the HCL. The agent then added what Terraform cannot know, the users and the VPN from head office, and rearranged the services. [Brief](terraform/brief.md) · [source](terraform/diagram.html) · [PNG](terraform/diagram.png)

### Process (BPMN)

<img alt="Expense claim approval in BPMN: Finance reviews only approved claims over £1,000" src="process/diagram.svg#gh-light-mode-only"><img alt="Expense claim approval in BPMN: Finance reviews only approved claims over £1,000" src="process/diagram-dark.svg#gh-dark-mode-only">

Real BPMN, designed within the notation: one pool, four lanes, typed tasks and a non-interrupting timer, with colour and size used as BPMN 2.0.2 section 7.5 allows. The £1,000 check is the one large gateway; green leads only to payment, red only to rejection, blue into Finance, the readers' own lane. Each notice is a throwing message event, its envelope dark inside a ring of its outcome's colour, since the four lanes share one pool. **Technique:** `shape=` events, gateways and typed tasks in a lane grid; connection colours by outcome with `labelColor`; `--marker` keeps the envelopes dark. [Brief](process/brief.md) · [source](process/diagram.html) · [PNG](process/diagram.png)

### Flowchart

<img alt="Release pipeline: when the pipeline pages you, it has already undone its change" src="flowchart/diagram.svg#gh-light-mode-only"><img alt="Release pipeline: when the pipeline pages you, it has already undone its change" src="flowchart/diagram-dark.svg#gh-dark-mode-only">

Height is how far the new image has reached: not deployed, the staging slot, production. The release climbs at the deploy and at the swap; each failure that pages on-call drops back a level before it reaches the bell, so the undo visibly comes first. Stops that page nobody are short grey spurs, and production stays empty until the swap. A flowchart is designed like any figure; the ISO 5807 symbols are drawn when a brief asks for them. **Technique:** the levels as page rows, the line and its drops as curves from the drawing script, IBM Plex through `fonts=`. [Brief](flowchart/brief.md) · [source](flowchart/diagram.html) · [PNG](flowchart/diagram.png)

### Sequence

<img alt="Checkout sequence: only Stripe's webhook marks the order paid" src="sequence/diagram.svg#gh-light-mode-only"><img alt="Checkout sequence: only Stripe's webhook marks the order paid" src="sequence/diagram-dark.svg#gh-dark-mode-only">

UML 2.5, designed within the notation. Columns tinted by owner (the shopper, third parties, our Azure services) with the trust boundary as a line, a ring where each message crosses it. The webhook that marks the order paid is the one red passage, with a note beside it; polling is grey. A rail of chapters names the step ranges the runbook refers to. **Technique:** `sequence()` for rows and fragments; owner tints and the boundary from the drawing script; labels placed at the sender. [Brief](sequence/brief.md) · [source](sequence/diagram.html) · [PNG](sequence/diagram.png)

### Hierarchy

<img alt="Fabrikam: ten subscriptions, one root" src="hierarchy/diagram.svg#gh-light-mode-only"><img alt="Fabrikam: ten subscriptions, one root" src="hierarchy/diagram-dark.svg#gh-dark-mode-only">

Each subscription is one strand, traced from the tenant root to its leaf; a bundle is as thick as the subscriptions under its group, and each strand keeps its branch's colour. Decommissioned is a dashed thread ending in an empty slot. The four levels the brief asks for are columns with counts. **Technique:** level bands as grid columns; the strands as curves from the drawing script, offset within each bundle. [Brief](hierarchy/brief.md) · [source](hierarchy/diagram.html) · [PNG](hierarchy/diagram.png)

### Icon diagram

<img alt="Entra application proxy: one connection crosses the firewall, outward" src="icons/diagram.svg#gh-light-mode-only"><img alt="Entra application proxy: one connection crosses the firewall, outward" src="icons/diagram-dark.svg#gh-dark-mode-only">

Remote users reach on-premises apps through Azure, along numbered steps read left to right. The on-premises network is walled with bricks, and the only line through the wall is the connector's, blue, its arrow pointing out: the on-premises side only calls out. Icons stand without frames, in the manner of Microsoft's own documentation. **Technique:** figures with 64px icons, joined icon to icon; the on-premises group is a `subgrid`, so the path runs straight; the wall and the step numbers come from the drawing script. [Brief](icons/brief.md) · [source](icons/diagram.html) · [PNG](icons/diagram.png)

## Advanced

### Plan (Gantt)

<img alt="Go-live on 25 May rests on the AKS cluster" src="plan/diagram.svg#gh-light-mode-only"><img alt="Go-live on 25 May rests on the AKS cluster" src="plan/diagram-dark.svg#gh-dark-mode-only">

The title states the finding: go-live on 25 May rests on the AKS cluster. The chain through the cluster is one red path from the hub to go-live, today's line cuts the cluster's bar, and a bracket from today to go-live counts the 12 weeks, with the two spare weeks left as an empty gap. Every bar is on one day scale. **Technique:** `schedule()` and `timeline()` turn dates into grid columns, so each bar's left edge is its start date; `depend()` draws each dependency clear of the bars ([`plan.md`](../skills/graphally/references/plan.md)); today's line, the bracket and the spare weeks come from the drawing script. [Brief](plan/brief.md) · [source](plan/diagram.html) · [PNG](plan/diagram.png)

### Phase and role chart

<img alt="The platform is built once; the services then move in waves, each tested by Security" src="phases/diagram.svg#gh-light-mode-only"><img alt="The platform is built once; the services then move in waves, each tested by Security" src="phases/diagram-dark.svg#gh-dark-mode-only">

Each team is a line through the four phases, as on a transit map. In Migrate, the application teams' line waves, dipping to Security's line for a test at every wave and looping back in red where a wave is fixed and tested again: the one place two lines meet over and over. Milestones are rules on the phase boundaries. The brief gives no dates, so the columns are not drawn to time, and a note says so. **Technique:** one grid (a label column and four phase columns) for the heads and lanes; the lines are `track()` and `line()` calls in the drawing script; Barlow Condensed through `fonts=` ([`charts.md`](../skills/graphally/references/charts.md)). [Brief](phases/brief.md) · [source](phases/diagram.html) · [PNG](phases/diagram.png)

### Governance pyramid

<img alt="Each level meets its counterpart, and an issue rises a level within two working days" src="governance/diagram.svg#gh-light-mode-only"><img alt="Each level meets its counterpart, and an issue rises a level within two working days" src="governance/diagram-dark.svg#gh-dark-mode-only">

The governance pyramid split down the middle: Northwind's half on the left, Contoso's on the right, each standing meeting a clasp across the seam. Inside each clasp, a mark per meeting in one 13-week quarter puts the four cadences on one scale. The seam is a two-way spine: issues rise in rust, two working days a level, and decisions come down in ink. **Technique:** flex rows centred on the seam; a before-script cuts each tier's two halves from one slope with `clip-path`; the clasps sit on the seam; ticks and arrows come from the drawing script ([`documents.md`](../skills/graphally/references/documents.md)). [Brief](governance/brief.md) · [source](governance/diagram.html) · [PNG](governance/diagram.png)

### Scope target

<img alt="Eight capabilities inside the fixed price, live in nine months; four options wait for a second phase" src="scope/diagram.svg#gh-light-mode-only"><img alt="Eight capabilities inside the fixed price, live in nine months; four options wait for a second phase" src="scope/diagram-dark.svg#gh-dark-mode-only">

Certainty as rings around the platform, with the four areas as quarters: the eight committed capabilities on a solid blue disc at the centre, one phase-2 option per area in a pale amber ring with a dashed edge, the exclusions struck through outside. The boundary itself is drawn: one heavy ring through all four areas at the same place, labelled with the fixed price and the nine months, so the reader finds it first. The counts stand beside the target as large numerals in their ring's colour. **Technique:** three centred circles in one square; a before-script places each item by angle and distance; the spokes and the ring are drawn by the drawing script, the ring with `draw.arc` ([`documents.md`](../skills/graphally/references/documents.md)). [Brief](scope/brief.md) · [source](scope/diagram.html) · [PNG](scope/diagram.png)

### Solution stack

<img alt="Five layers on Azure, from the landing zone up to what customers use, run and protected from day one" src="stack/diagram.svg#gh-light-mode-only"><img alt="Five layers on Azure, from the landing zone up to what customers use, run and protected from day one" src="stack/diagram-dark.svg#gh-dark-mode-only">

Five isometric plates, from the landing zone at the bottom to what customers use at the top, each carrying its services' icons on its top face, with a leader to the layer's name and its Azure products. One teal core rises from the landing zone through every plate: the running and protecting that the brief asks for from day one, in every layer. Customers stand above the top plate, and the integration layer reaches out to the policy and payment systems, outside what is being built. **Technique:** a grid row per layer with an empty cell as each plate's anchor; the drawing script draws the plates and the core bottom-up and sets the icons on the top faces ([`documents.md`](../skills/graphally/references/documents.md)). [Brief](stack/brief.md) · [source](stack/diagram.html) · [PNG](stack/diagram.png)

## Designed for the point

### Why the cloud bill grew

<img alt="The cloud bill grew by 24k a month, and 14k of it came with new customers" src="cost-rise/diagram.svg#gh-light-mode-only"><img alt="The cloud bill grew by 24k a month, and 14k of it came with new customers" src="cost-rise/diagram-dark.svg#gh-dark-mode-only">

The bill, printed twice and hung from one slot, its length to scale. The bill from the start of the year ends at 60k; today's runs on to 84k, and the extra paper is the three causes in order of size: the compute that came with new customers (14k), a log rule (6k), and a forgotten test environment (4k) at the torn-off end. A dashed line marks where the old bill ended, and a bracket gives the rise: +24k, or 40%. **Technique:** a 1600 × 900 slide in two grid columns; each piece of paper is `calc(value * var(--k))` tall, its torn edge cut with `clip-path`; the dashed line and the bracket come from the drawing script. [Brief](cost-rise/brief.md) · [source](cost-rise/diagram.html) · [PNG](cost-rise/diagram.png)

### Where customer data comes from

<img alt="The customer data on your dashboards starts in four systems" src="data-lineage/diagram.svg#gh-light-mode-only"><img alt="The customer data on your dashboards starts in four systems" src="data-lineage/diagram-dark.svg#gh-dark-mode-only">

A metro map. Each of the four source systems is a coloured line; the four run side by side through three stops in the lakehouse and end at two termini, with "you are here" on marketing's dashboards. The reader follows a line back from where they stand, and the parallel lines show that every system's data is cleaned the same way. **Technique:** one grid places the termini and the stops; the drawing script draws each line as a polyline at 45 degrees, offset so the four run parallel, then the stops on top. [Brief](data-lineage/brief.md) · [source](data-lineage/diagram.html) · [PNG](data-lineage/diagram.png)

### The same brief, another design

<img alt="Every number on your dashboards starts in one of four systems" src="data-lake/diagram.svg#gh-light-mode-only"><img alt="Every number on your dashboards starts in one of four systems" src="data-lake/diagram-dark.svg#gh-dark-mode-only">

The brief above, designed again. Four coloured strands arrive ragged, are straightened by cleaning, and are bundled into one striped ribbon in the business-ready stage, so the ribbon that reaches the dashboards still shows its four colours. A red pin marks marketing's dashboards: you are here. **Technique:** one grid shared by the sources, stages and uses; the lakehouse is a tinted box behind the stage columns; the strands are curves the drawing script runs from the boxes' points. [Brief](data-lake/brief.md) · [source](data-lake/diagram.html) · [PNG](data-lake/diagram.png)

### Three waves to Azure

<img alt="Each wave moves fewer apps at higher stakes, the 10 core apps last" src="migration-waves/diagram.svg#gh-light-mode-only"><img alt="Each wave moves fewer apps at higher stakes, the 10 core apps last" src="migration-waves/diagram-dark.svg#gh-dark-mode-only">

A timeline across the boundary between the data centre and Azure, 18 months to scale. Each application is a square piled in its wave's months, so the piles shrink (70, 40, 10) while their colour heats up. The 10 core squares are the only thing tied back to the mainframe, which is switched off at month 18. **Technique:** a before-script makes one square per application; the waves span columns of an 18-month grid; the ties to the mainframe come from the drawing script. [Brief](migration-waves/brief.md) · [source](migration-waves/diagram.html) · [PNG](migration-waves/diagram.png)

### How a change reaches production

<img alt="Your change passes four gates before everyone gets it, and a failure at any of them sends it back to you" src="release-gates/diagram.svg#gh-light-mode-only"><img alt="Your change passes four gates before everyone gets it, and a failure at any of them sends it back to you" src="release-gates/diagram-dark.svg#gh-dark-mode-only">

A track through four gates, in order, with one red way back running under it: a failure at any gate drops onto it and returns to you. Before production nobody has the change; once it crosses into the pale production field, the track opens into the users who have it, a 5% sleeve at the canary, then a solid block for everyone. A strip below gives each step's duration to scale. **Technique:** a six-column grid (zone heads, labels, marks on the track, the lane back); a pale field behind the production columns; the track, the sleeve and the way back are `line()` calls in the drawing script; the time strip is proportional columns. [Brief](release-gates/brief.md) · [source](release-gates/diagram.html) · [PNG](release-gates/diagram.png)

### Who is responsible for what

<img alt="The provider runs operations, the client keeps the business, and both share security and change" src="responsibility-split/diagram.svg#gh-light-mode-only"><img alt="The provider runs operations, the client keeps the business, and both share security and change" src="responsibility-split/diagram-dark.svg#gh-dark-mode-only">

Two fields that overlap, the provider's in blue and the client's in red, each area in the field of the party that answers for it. Where they cross, the colours mix into purple; the two shared areas, security and change management, sit there, and the joint change board, the only body both parties sit on, is the strongest mark on the page. **Technique:** a three-column grid; the two fields span columns 1–2 and 2–3, tinted with `color-mix(… transparent)`, so the overlap mixes by itself. [Brief](responsibility-split/brief.md) · [source](responsibility-split/diagram.html) · [PNG](responsibility-split/diagram.png)

### The orders diagram, for business

<img alt="An order is saved while the shopper waits; the follow-up happens behind the scenes" src="order-journey/diagram.svg#gh-light-mode-only"><img alt="An order is saved while the shopper waits; the follow-up happens behind the scenes" src="order-journey/diagram-dark.svg#gh-dark-mode-only">

An engineer's topology of six systems, redrawn for business readers. The order's journey runs left to right along the top, above a line marked "the shopper waits for everything above". At the Orders service a notice drops through that line into the shaded back room, where the follow-up carries on and nobody waits. In a browser, the [SVG](order-journey/diagram.svg) plays it: the order travels, then the notice falls through. **Technique:** a grid of five rows (captions, upper stops, the line, lower stops, captions); the back room is a band painted behind; the journey is two `line()` calls through the stops; `animate()` moves one order token and one notice token. [Brief](order-journey/brief.md) · [source](order-journey/diagram.html) · [PNG](order-journey/diagram.png)

### A card that tilts as it's dragged

<img alt="A quick drag leans the card fully in 0.12 s; it swings almost a third past its aim, and is still 0.35 s after you stop" src="drag-tilt/diagram.svg#gh-light-mode-only"><img alt="A quick drag leans the card fully in 0.12 s; it swings almost a third past its aim, and is still 0.35 s after you stop" src="drag-tilt/diagram-dark.svg#gh-dark-mode-only">

A drag interaction for the designers who review it, from the spring model engineering shipped. Key poses, the card at its true angle at each moment that matters, stand over a trace of its angle chasing a moving aim, on one time axis with the pointer's speed; the swings past the aim are the only red. The header holds the card at true size, leaning 3.4 degrees against an upright ghost. In a browser, the [SVG](drag-tilt/diagram.svg) replays the drag, with a playhead and a dot crossing the trace. **Technique:** a before-script runs the spring and places the poses, rules, ticks and callouts by time and angle; the drawing script draws the traces and the swings; `animate()` moves the card, the playhead and the dot. [Brief](drag-tilt/brief.md) · [source](drag-tilt/diagram.html) · [PNG](drag-tilt/diagram.png)

### Agents on your backlog

<img alt="Routine tickets reach production in 9 hours, and a Contoso engineer approves every change" src="agent-pitch/diagram.svg#gh-light-mode-only"><img alt="Routine tickets reach production in 9 hours, and a Contoso engineer approves every change" src="agent-pitch/diagram-dark.svg#gh-dark-mode-only">

A slide for a proposal. Tickets from three sources join one rail through Contoso's own sandbox and staging, which stops at production: the only way through is a Contoso engineer, the amber disc and the largest mark on the slide. The outcomes sit below on shared scales, 9 hours against 6 days on one time scale, and 70% and 100% on one bar length. **Technique:** one grid shared by the route and the outcomes; the fields are grid areas; the rail is a page element behind the stops; the ticket shapes are cut with `clip-path`. [Brief](agent-pitch/brief.md) · [source](agent-pitch/diagram.html) · [PNG](agent-pitch/diagram.png)

### Technical, in depth

The same skill on the everyday technical diagrams, from briefs an engineer would write.

#### Order platform on Azure

<img alt="Order platform: production architecture" src="azure-platform/diagram.svg#gh-light-mode-only"><img alt="Order platform: production architecture" src="azure-platform/diagram-dark.svg#gh-dark-mode-only">

The order's path in two colours: blue while the customer waits, purple once the order is an event on Service Bus. AKS sits behind an internal Application Gateway that Front Door reaches over Private Link, SQL and Cosmos DB behind private endpoints, and the SAP sync drops from the Functions through the peering bar and the hub firewall, out over ExpressRoute. Shared services appear once, as a band and as badges on what uses them. **Technique:** `vnet` and `subnet` groups of borderless `figure`s, a disc on each crossing of the region's edge, badges on the items that use the shared services, connections as data ([`network.md`](../skills/graphally/references/network.md)). [Brief](azure-platform/brief.md) · [source](azure-platform/diagram.html) · [PNG](azure-platform/diagram.png)

#### Telemetry ingestion on AWS

<img alt="Telemetry is validated once, then split three ways" src="aws-telemetry/diagram.svg#gh-light-mode-only"><img alt="Telemetry is validated once, then split three ways" src="aws-telemetry/diagram-dark.svg#gh-dark-mode-only">

Every record passes one Lambda check, drawn as a slab standing across three tinted lanes: live dashboards, the data lake and analytics, and the failure path. Solid lines move records; dashed ones carry only table definitions or a metric. No zone is drawn: a note says every service here is regional and runs across both zones itself. **Technique:** `icons=aws`, the region and the lanes as boxes behind the items of one grid, and the gate spanning the lane rows so its lines leave straight. [Brief](aws-telemetry/brief.md) · [source](aws-telemetry/diagram.html) · [PNG](aws-telemetry/diagram.png)

#### Landing zone network

<img alt="Every packet leaving a spoke passes the hub firewall" src="landing-zone/diagram.svg#gh-light-mode-only"><img alt="Every packet leaving a spoke passes the hub firewall" src="landing-zone/diagram-dark.svg#gh-dark-mode-only">

Every packet leaving a spoke passes the hub firewall. Lines are coloured by where the traffic goes, and each route table is written in the subnet it applies to. Peering is a grey band with the traffic running through it; the gap between the spokes is marked as not peered, so spoke-to-spoke traffic climbs to the firewall and back. Rings mark where lines leave Azure. **Technique:** `vnet` and `subnet` groups with route-table badges; the spokes' lines through the peering bands are paths from the drawing script, the rest routed. [Brief](landing-zone/brief.md) · [source](landing-zone/diagram.html) · [PNG](landing-zone/diagram.png)

#### Retail platform landing zone

<img alt="Retail order platform: online and corp landing zones, hub and spoke" src="retail-landing-zone/diagram.svg#gh-light-mode-only"><img alt="Retail order platform: online and corp landing zones, hub and spoke" src="retail-landing-zone/diagram-dark.svg#gh-dark-mode-only">

The whole platform in one figure, as the brief asked. Both spokes sit above the hub, so each peering is a short bar that its traffic runs through: DNS into the resolver, egress into the firewall. Each crossing between zones is a disc on the edge it crosses, every subnet has its range, the subnets whose routes lead to the firewall carry a signpost, and a note says what the figure assumes. **Technique:** one grid that every zone shares through `subgrid`; network names as tabs on their borders; crossings as `via` points with a disc drawn on each; the peering bars and the Service Bus fan drawn by the script. [Brief](retail-landing-zone/brief.md) · [source](retail-landing-zone/diagram.html) · [PNG](retail-landing-zone/diagram.png)

#### Insurance claim process

<img alt="Insurance claims: who decides, and the four ways a claim ends" src="claims-process/diagram.svg#gh-light-mode-only"><img alt="Insurance claims: who decides, and the four ways a claim ends" src="claims-process/diagram-dark.svg#gh-dark-mode-only">

A BPMN pool with a lane per role: who down the rows, when along the columns. The customer is a separate pool, so every message across the company boundary is a dashed message flow. The normal path steps down from intake to finance and each exception branches off it: a 14-day timer on missing documents, the 10,000 EUR gateway before the team lead. The four ends (paid, rejected, closed for missing documents, handed to the SIU) are the only coloured marks. **Technique:** nested subgrids (pool, lanes, lane rows); BPMN `shape=` events, tasks and gateways; a timer boundary event; ports in the customer pool so message flows drop straight ([`process.md`](../skills/graphally/references/process.md)). [Brief](claims-process/brief.md) · [source](claims-process/diagram.html) · [PNG](claims-process/diagram.png)
