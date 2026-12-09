# Networks

A network figure shows where each part runs and which boundaries its traffic crosses, so each **zone** is a region of its own on the page: the internet (users, third-party services), the cloud estate (a region or subscription: its VNets, and the platform services outside them) and on-premises, each that the content has. Global services (Front Door, a CDN, public DNS) stand between the internet and the region, in no VNet. Inside the estate, each VNet is a zone of its own; its subnets divide it further.

Each **crossing** between zones is marked so the reader sees where it happens, how (the protocol or link: HTTPS, an IPsec VPN, ExpressRoute, Private Link, peering) and why (what it carries, and what checks it on the way). The part that guards a crossing (Front Door, an Application Gateway, a firewall, a VPN or ExpressRoute gateway) sits at the edge of the zone it guards, and a crossing with no guard shows that too. A mark on the zone's edge with a label, numbered steps explained beside the figure, a callout: the form is the figure's own choice. Zones and crossings are the trust boundaries of a threat model's data-flow diagram (Shostack, _Threat Modeling: Designing for Security_, 2014) and the zones of network security zoning, each crossed at a defined interface point (Communications Security Establishment, ITSG-22, 2007).

Each zone is a frame of utilities holding an `<h4>` title: a dashed blue frame for the cloud estate (`border-dashed border-woad`), a solid blue one on the VNet tint for each VNet (`border-woad bg-vnet`), a dashed blue one on white for each subnet, a dashed grey one for on-premises and third parties, and no frame for the internet, whose items are muted (`text-muted`). One rule in the `<style>` gives every zone its padding and title row. The zones sit on a grid; the example shows them working together, not a layout to copy.

```html
<diagram width=1240>
<p class="text-lg font-semibold">Ferry booking network</p>
<p class="mb-5 text-muted">Hub and spoke, North Europe</p>
<style>
  .map { grid-template-columns: auto 1fr auto; }
  .estate { grid-template-areas: "title title" "spoke hub" "paas ."; }
  .zone { display: flex; flex-direction: column; gap: 18px; padding: 10px 16px 16px; border-radius: 10px; }
  .zone > h4 { display: flex; align-items: center; gap: 6px; margin-bottom: -6px; font-weight: 600; }
  .zone > h4 icon { width: 18px; height: 18px; }
  .zone > h4 small { font-size: inherit; font-weight: 400; }
  .figure { width: 150px; align-self: center; }
  .ring { width: 10px; height: 10px; border: 2px solid var(--rust); border-radius: 50%; }
</style>
<div class="map grid items-start gap-x-12">
  <div class="zone p-0"><h4 class="text-xs text-muted">Internet</h4>
    <div class="figure text-muted" id=passengers><icon name=browser></icon>Passengers<small>web browser</small></div>
  </div>
  <div id=azure class="zone estate grid justify-between gap-x-16 gap-y-20 rounded-xl border-[1.4px] border-dashed border-woad"><h4 class="[grid-area:title] text-xs text-woad">Azure <small>North Europe</small></h4>
    <div class="zone gap-10 [grid-area:spoke] border-[1.4px] border-woad bg-vnet" id=spoke><h4 class="text-xs text-woad"><icon name=vnet></icon>vnet-booking <small>10.30.0.0/16</small></h4>
      <div class="zone border border-dashed border-woad bg-card"><h4 class="text-xs text-woad">snet-agw <small>10.30.0.0/24</small></h4>
        <div class=figure id=agw><icon name="app gateway"></icon>Application Gateway<small>WAF v2</small></div></div>
      <div class="zone border border-dashed border-woad bg-card"><h4 class="text-xs text-woad">snet-pe <small>10.30.2.0/24</small></h4>
        <div class=figure id=pe><icon name="private endpoint"></icon>Private endpoint<small>Azure SQL</small></div></div>
    </div>
    <div class="zone grid grid-cols-[repeat(2,auto)] gap-x-10 gap-y-[18px] self-start [grid-area:hub] border-[1.4px] border-woad bg-vnet" id=hub><h4 class="col-span-full text-xs text-woad"><icon name=vnet></icon>vnet-hub <small>10.1.0.0/16</small></h4>
      <div class="zone border border-dashed border-woad bg-card"><h4 class="text-xs text-woad">AzureFirewallSubnet <small>10.1.1.0/26</small></h4>
        <div class="figure font-semibold text-woad" id=fw><icon name=firewall></icon>Azure Firewall<small>all egress</small></div></div>
      <div class="zone border border-dashed border-woad bg-card"><h4 class="text-xs text-woad">GatewaySubnet <small>10.1.0.0/27</small></h4>
        <div class=figure id=gw><icon name="vpn gateway"></icon>VPN gateway<small>site-to-site</small></div></div>
    </div>
    <div class="figure justify-self-center [grid-area:paas]" id=sql><icon name=sql></icon>Azure SQL<small>sailings and bookings</small></div>
  </div>
  <div class="zone border border-dashed border-muted"><h4 class="text-xs text-muted">Port office <small>10.210.0.0/16</small></h4>
    <div class="figure text-muted" id=dc><icon name=building></icon>Check-in systems<small>harbour terminal</small></div>
  </div>
</div>
<div class="mt-6 flex gap-6 text-sm text-muted">
  <span class="flex items-center gap-2"><i class="h-2 w-8" id=k1></i>traffic</span>
  <span class="flex items-center gap-2"><i class="h-3.5 w-6 rounded border border-dashed border-muted"></i>outside our control</span>
  <span class="flex items-center gap-2"><i class=ring></i>a crossing between zones</span>
</div>
<script type="application/json">
[
  ["gw", "fw", "UDR 0.0.0.0/0"],
  { "from": "spoke", "to": "hub", "label": "peering", "tail": "arrow" }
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

- **Placing the VNets**: `grid-template-areas` in a `<style>` names the cells, and each zone takes one with `[grid-area:hub]`; where each goes is the design's choice.
- **Address ranges** go in the zone title's `<small>`: `<h4>snet-pe <small>10.30.2.0/24</small></h4>`. A title is a flex row, where `<br>` does nothing: two names in one title (a pair of subnets drawn as one) are two lines in `<h4 class="flex-col items-start">`, each `<span>snet-dbw-public <small>10.20.0.0/24</small></span>`.
- **A line to the internet or on-premises** ends on the item in it (its figure's id): the internet's zone has no frame, so a line to the zone stops in empty space.
- **A hub with several subnets** is a grid inside the VNet's zone: `class="zone grid grid-cols-[repeat(2,auto)] gap-x-36 gap-y-11 border-woad bg-vnet"` with `class=col-span-full` on its `<h4>`. Its columns are as wide as their subnets; `grid-cols-2` makes two equal columns that may be narrower than a subnet, which then sticks out of the VNet.
- **Peering** is a connection between the two VNets' zones (their ids) with a head at each end, `"tail": "arrow"`, or a light bar from one VNet's edge to the other's, drawn by the script as a filled path (`.style({ fill: 'color-mix(in srgb, var(--line) 22%, transparent)', width: 0 })`) and named along its side (`text(p, 'peering', { rotate: -90, anchor: 'middle', baseline: 'middle' })`). The traffic between the two VNets runs through the bar: a `via` point inside it puts a line there.
- **Marking a crossing**: a `via` point on the zone's edge fixes where the line crosses, and anything the script draws at that point sits on the line: a shape, an icon (`icon(p, 'front door')`, `icon(p, 'private link')`), a number in a disc explained in a list. A disc drawn first (`shape('circle', p, { size: 30, fill: 'var(--bg)' })`) hides the line under an icon. The label goes on the line's longest leg, clear of the mark.
- **Straight lines between stacked items**: items of one width, centred in their zones (`.figure { width: 150px; align-self: center; }`), share a centre, so a line between them runs straight.
- **Aligning a zone to the bottom of its row**: `self-end` on it, rather than a margin of a guessed size.
- **A shared service used by many zones** (DNS, Key Vault, monitoring) can be drawn once and marked with a `badge` in each user's title instead of a line from each: `<h4>vnet-hub<span class=badges><span class=badge><icon name="private dns"></icon></span></span></h4>`.

## What a reviewer checks in an Azure hub and spoke

A reviewer reads a hub-and-spoke figure for whether its routing and name resolution can be traced. Show each that applies, or say in the note that it is left out:

- **Peering** to each spoke, and gateway transit when spokes reach on-premises through the hub's gateway: _Allow gateway transit_ on the hub's side, _Use remote gateways_ on the spoke's.
- **Route tables**: the subnets whose table sends 0.0.0.0/0 to the firewall (with gateway route propagation off, or traffic to on-premises skips the firewall), and the GatewaySubnet's table sending each spoke's exact range to it. A badge on each such subnet, explained in the key.
- **Private endpoints** add a /32 route that bypasses a 0.0.0.0/0 route unless network policies are on for their subnet: say whether their traffic passes the firewall. A service has one private endpoint per VNet, so several clients in one VNet share one crossing.
- **DNS**: Private DNS zones (`privatelink.*`) linked to the hub, spokes and on-premises resolving through the DNS Private Resolver's inbound endpoint. Its inbound and outbound endpoints each take a delegated subnet of their own, /28 to /24.
- **Subnets with set names and sizes**: AzureFirewallSubnet and AzureBastionSubnet /26 or larger, GatewaySubnet /27 or larger. A Container Apps environment that takes route tables, private endpoints or Front Door Private Link is a workload profiles one, in a delegated subnet of /27 or more; a consumption-only one (/23) takes none of them. Every subnet has its range, or none does.
- **Event Grid** cannot deliver to a private endpoint: it delivers to a queue (Storage, Service Bus) with its managed identity and the function pulls over a private endpoint, or the function's public endpoint admits only the AzureEventGrid service tag. Draw the one used.

Sources: Microsoft Learn, _Deploy and configure Azure Firewall in a hybrid network_, _Azure Firewall scenarios to inspect traffic destined to a private endpoint_, _Azure DNS Private Resolver overview_, _Networking in Azure Container Apps environment_ and _Enable managed identities for Event Grid topics_.

## Pitfalls

- Any title (a zone's, a VNet's, a subnet's, a lane's) across a line's straight way makes the line go round it, and the render names it (`detour`). Below the items (`order: 9` on the `<h4>`) clears it for a line from above; at the far end (`justify-end`) clears it when the title is short; or widen the items so the line runs clear. A title taller than 48px (two lines with padding) or a centred one (`items-center` on the zone) blocks a line as one box: keep titles to two lines without vertical padding, or point the line at the zone instead of the item inside it.
- A zone's padding and gap move what it holds off the lines of the grid around it, so items in two zones that look lined up can miss by a few pixels (`off-centre`): give the zones the same padding, or put the items that a straight line joins in one grid.
