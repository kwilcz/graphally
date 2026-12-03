# Networks

A network figure shows where each part runs and which boundaries its traffic crosses, so each
**zone** is a region of its own on the page: the internet (users, third-party services), the
cloud estate (a region or subscription: its VNets, and the platform services outside them) and
on-premises, each that the content has. Global services (Front Door, a CDN, public DNS) stand
between the internet and the region, in no VNet. Inside the estate, each VNet is a zone of its
own; its subnets divide it further.

Each **crossing** between zones is marked so the reader sees where it happens, how (the
protocol or link: HTTPS, an IPsec VPN, ExpressRoute, Private Link, peering) and why (what it
carries, and what checks it on the way). The part that guards a crossing (Front Door, an
Application Gateway, a firewall, a VPN or ExpressRoute gateway) sits at the edge of the zone it
guards, and a crossing with no guard shows that too. A mark on the zone's edge with a label,
numbered steps explained beside the figure, a callout: the form is the figure's own choice.
Zones and crossings are the trust boundaries of a threat model's data-flow diagram (Shostack,
*Threat Modeling: Designing for Security*, 2014) and the zones of network security zoning,
each crossed at a defined interface point (Communications Security Establishment, ITSG-22,
2007).

The blocks: `group region` for the cloud estate, `group external` for on-premises and third
parties, a `plain` group of `figure external` items for the internet, and `group vnet` and
`group subnet` inside the estate, placed on a grid. The example shows them working together,
not a layout to copy.

```html
<diagram width=1240 title="Ferry booking network" subtitle="Hub and spoke, North Europe">
<style>
  .map { grid-template-columns: auto 1fr auto; }
  .estate { grid-template-areas: "title title" "spoke hub" "paas ."; }
  .figure { width: 150px; align-self: center; }
  .ring { width: 10px; height: 10px; border: 2px solid var(--rust); border-radius: 50%; }
</style>
<div class="map grid items-start gap-x-12">
  <div class="group plain"><h4>Internet</h4>
    <div class="figure external" id=passengers><icon name=browser></icon>Passengers<small>web browser</small></div>
  </div>
  <div id=azure class="group region estate grid justify-between gap-x-16 gap-y-20"><h4 class="[grid-area:title]">Azure <small>North Europe</small></h4>
    <div class="group vnet gap-[40px] [grid-area:spoke]" id=spoke><h4><icon name=vnet></icon>vnet-booking <small>10.30.0.0/16</small></h4>
      <div class="group subnet"><h4>snet-agw <small>10.30.0.0/24</small></h4>
        <div class=figure id=agw><icon name="app gateway"></icon>Application Gateway<small>WAF v2</small></div></div>
      <div class="group subnet"><h4>snet-pe <small>10.30.2.0/24</small></h4>
        <div class=figure id=pe><icon name="private endpoint"></icon>Private endpoint<small>Azure SQL</small></div></div>
    </div>
    <div class="group vnet grid grid-cols-[repeat(2,auto)] gap-x-10 gap-y-[18px] self-start [grid-area:hub]" id=hub><h4 class=col-span-full><icon name=vnet></icon>vnet-hub <small>10.1.0.0/16</small></h4>
      <div class="group subnet"><h4>AzureFirewallSubnet <small>10.1.1.0/26</small></h4>
        <div class="figure accent" id=fw><icon name=firewall></icon>Azure Firewall<small>all egress</small></div></div>
      <div class="group subnet"><h4>GatewaySubnet <small>10.1.0.0/27</small></h4>
        <div class=figure id=gw><icon name="vpn gateway"></icon>VPN gateway<small>site-to-site</small></div></div>
    </div>
    <div class="figure justify-self-center [grid-area:paas]" id=sql><icon name=sql></icon>Azure SQL<small>sailings and bookings</small></div>
  </div>
  <div class="group external"><h4>Port office <small>10.210.0.0/16</small></h4>
    <div class="figure external" id=dc><icon name=building></icon>Check-in systems<small>harbour terminal</small></div>
  </div>
</div>
<div class="key flex-row gap-[24px] mt-6">
  <span><i class="swatch border-0 h-2" id=k1></i>traffic</span>
  <span><i class="swatch box"></i>outside our control</span>
  <span><i class=ring></i>a crossing between zones</span>
</div>
<script type="application/json">
[
  ["gw", "fw", "UDR 0.0.0.0/0"],
  { "from": "spoke", "to": "hub", "label": "peering", "both": true }

]
</script>
<script type="graphally">
arrow(el('k1').left, el('k1').right);
// Each crossing: a waypoint on the zone's edge, and a mark on it.
const crossings = [
  ['passengers', 'agw', pt(el('#azure').x, el('agw').center.y), 'HTTPS · bookings'],
  ['dc', 'gw', pt(el('#azure').right.x, el('gw').center.y), 'IPsec VPN · check-in data'],
  ['pe', 'sql', pt(el('pe').center.x, el('#spoke').bottom.y), 'private link · booking data'],
];
for (const [from, to, edge, label] of crossings) {
  connect(from, to, { via: [edge], label });
  shape('circle', edge, { size: 12, fill: 'var(--card)', stroke: 'var(--rust)', width: 2 });
}
</script>
</diagram>
```

## How to

- **Placing the VNets**: `grid-template-areas` in a `<style>` names the cells, and each group
  takes one with `[grid-area:hub]`; where each goes is the design's choice.
- **Address ranges** go in the group title's `<small>`: `<h4>snet-pe <small>10.30.2.0/24</small></h4>`.
  A title is a flex row, where `<br>` does nothing: two names in one title (a pair of subnets
  drawn as one) are two lines in `<h4 class="flex-col items-start">`, each
  `<span>snet-dbw-public <small>10.20.0.0/24</small></span>`.
- **A line to the internet or on-premises** ends on the item in it (its figure's id): a `plain`
  group has no frame, so a line to the group stops in empty space.
- **A hub with several subnets** is a grid inside the VNet group:
  `class="group vnet grid grid-cols-[repeat(2,auto)] gap-x-36 gap-y-11"` with `class=col-span-full`
  on its `<h4>`. Its columns are as wide as their subnets; `grid-cols-2` makes two equal columns
  that may be narrower than a subnet, which then sticks out of the VNet.
- **Peering** is a connection between the two VNet groups (their ids), `"both": true`, or a light
  bar from one VNet's edge to the other's, drawn by the script as a filled path
  (`.style({ fill: 'color-mix(in srgb, var(--line) 22%, transparent)', width: 0 })`) and named
  along its side (`text(p, 'peering', { rotate: -90 })`). The traffic between the two VNets runs
  through the bar: a `via` point inside it puts a line there.
- **Marking a crossing**: a `via` point on the zone's edge fixes where the line crosses, and
  anything the script draws at that point sits on the line: a shape, an icon (`icon(p, 'front
  door')`, `icon(p, 'private link')`), a number in a disc explained in a list. A disc drawn first
  (`shape('circle', p, { size: 30, fill: 'var(--bg)' })`) hides the line under an icon. The
  label goes on the line's longest leg, clear of the mark.
- **Straight lines between stacked items**: items of one width, centred in their groups
  (`.figure { width: 150px; align-self: center; }`), share a centre, so a line between them
  runs straight.
- **Aligning a group to the bottom of its row**: `self-end` on it, rather than a margin of a
  guessed size.
- **A shared service used by many groups** (DNS, Key Vault, monitoring) can be drawn once and
  marked with a `badge` in each user's title instead of a line from each:
  `<h4>vnet-hub<span class=badges><span class=badge><icon name="private dns"></icon></span></span></h4>`.

## What a reviewer checks in an Azure hub and spoke

A reviewer reads a hub-and-spoke figure for whether its routing and name resolution can be
traced. Show each that applies, or say in the note that it is left out:

- **Peering** to each spoke, and gateway transit when spokes reach on-premises through the
  hub's gateway: *Allow gateway transit* on the hub's side, *Use remote gateways* on the spoke's.
- **Route tables**: the subnets whose table sends 0.0.0.0/0 to the firewall (with gateway route
  propagation off, or traffic to on-premises skips the firewall), and the GatewaySubnet's table
  sending each spoke's exact range to it. A badge on each such subnet, explained in the key.
- **Private endpoints** add a /32 route that bypasses a 0.0.0.0/0 route unless network policies
  are on for their subnet: say whether their traffic passes the firewall. A service has one
  private endpoint per VNet, so several clients in one VNet share one crossing.
- **DNS**: Private DNS zones (`privatelink.*`) linked to the hub, spokes and on-premises
  resolving through the DNS Private Resolver's inbound endpoint. Its inbound and outbound
  endpoints each take a delegated subnet of their own, /28 to /24.
- **Subnets with set names and sizes**: AzureFirewallSubnet and AzureBastionSubnet /26 or larger,
  GatewaySubnet /27 or larger. A Container Apps environment that takes route tables, private
  endpoints or Front Door Private Link is a workload profiles one, in a delegated subnet of /27
  or more; a consumption-only one (/23) takes none of them. Every subnet has its range, or none
  does.
- **Event Grid** cannot deliver to a private endpoint: it delivers to a queue (Storage, Service
  Bus) with its managed identity and the function pulls over a private endpoint, or the
  function's public endpoint admits only the AzureEventGrid service tag. Draw the one used.

Sources: Microsoft Learn, *Deploy and configure Azure Firewall in a hybrid network*, *Azure
Firewall scenarios to inspect traffic destined to a private endpoint*, *Azure DNS Private
Resolver overview*, *Networking in Azure Container Apps environment* and *Enable managed
identities for Event Grid topics*.

## Pitfalls

- Any group's title (a zone's, a VNet's, a subnet's, a lane's) across a line's straight way
  makes the line go round it, and the render names it (`detour`). Below the items (`order: 9`
  on the `<h4>`) clears it for a line from above; at the far end (`justify-end`) clears it when
  the title is short; or widen the items so the line runs clear. A title taller than 48px (two
  lines with padding) or a centred one (`items-center` on the group) blocks a line as one box:
  keep titles to two lines without vertical padding, or point the line at the group instead of
  the item inside it.
- A group's padding and gap move what it holds off the lines of the grid around it, so items in
  two groups that look lined up can miss by a few pixels (`off-centre`): give the groups the same
  padding, or put the items that a straight line joins in one grid.
