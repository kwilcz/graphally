# Networks

VNets hold subnets, subnets hold what is deployed into them, and peering, VPN and private
links join them. The blocks for them are `group vnet` and `group subnet`; a grid map places
them. This page is a lookup for those techniques: the example shows the blocks working
together, not a layout to copy.

```html
<diagram width=1500 title="Retail network" subtitle="Hub and spoke, West Europe">
<style>
  .map { grid-template-areas: "inet key onprem" "spoke hub ." "paas paas paas"; }
  .figure { width: 150px; }
</style>
<div class="map grid justify-between items-start gap-x-24 gap-y-10">
  <div class="group plain [grid-area:inet]"><h4>Internet</h4>
    <div class="figure external" id=shopper><icon name=browser></icon>Customers<small>web browser</small></div>
  </div>
  <div class="key flex-col items-start gap-[10px] [grid-area:key]"><h4>Key</h4>
    <span><i class="swatch border-0 h-2" id=k1></i>traffic</span>
    <span><i class="swatch box"></i>outside our control</span>
  </div>
  <div class="group external justify-self-end [grid-area:onprem]"><h4>On-premises <small>10.200.0.0/16</small></h4>
    <div class="figure external" id=dc><icon name=building></icon>Datacenter<small>corporate network</small></div>
  </div>
  <div class="group vnet gap-[60px] [grid-area:spoke]" id=spoke><h4><icon name=vnet></icon>vnet-shop <small>10.10.0.0/16</small></h4>
    <div class="group subnet"><h4>snet-agw <small>10.10.0.0/24</small></h4>
      <div class=figure id=agw><icon name="app gateway"></icon>Application Gateway<small>WAF v2</small></div></div>
    <div class="group subnet"><h4>snet-pe <small>10.10.2.0/24</small></h4>
      <div class=figure id=pe><icon name="private endpoint"></icon>Private endpoint<small>Azure SQL</small></div></div>
  </div>
  <div class="group vnet [grid-area:hub]" id=hub><h4><icon name=vnet></icon>vnet-hub <small>10.0.0.0/16</small></h4>
    <div class="group subnet"><h4>AzureFirewallSubnet <small>10.0.1.0/26</small></h4>
      <div class="figure accent" id=fw><icon name=firewall></icon>Azure Firewall<small>all egress</small></div></div>
    <div class="group subnet"><h4>GatewaySubnet <small>10.0.0.0/27</small></h4>
      <div class=figure id=gw><icon name="vpn gateway"></icon>VPN gateway<small>site-to-site</small></div></div>
  </div>
  <div class="band justify-start gap-x-40 [grid-area:paas]"><h4>Azure PaaS</h4>
    <div class=figure id=sql><icon name=sql></icon>Azure SQL<small>orders</small></div>
  </div>
</div>
<script type="application/json">
[
  ["shopper", "agw", "HTTPS"],
  ["dc", "gw", "VPN"],
  ["gw", "fw", "UDR 0.0.0.0/0"],
  { "from": "spoke", "to": "hub", "label": "peering", "both": true },
  ["pe", "sql", "private link"]
]
</script>
<script type="graphally">arrow(el('k1').left, el('k1').right);</script>
</diagram>
```

## How to

- **Placing the VNets**: `grid-template-areas` in a `<style>` names the cells, and each group
  takes one with `[grid-area:hub]`; where each goes is the design's choice.
- **Address ranges** go in the group title's `<small>`: `<h4>snet-pe <small>10.10.2.0/24</small></h4>`.
  A title is a flex row, where `<br>` does nothing: two names in one title (a pair of subnets
  drawn as one) are two lines in `<h4 class="flex-col items-start">`, each
  `<span>snet-dbw-public <small>10.20.0.0/24</small></span>`.
- **A line to the internet or on-premises** ends on the item in it (its figure's id): a `plain`
  group has no frame, so a line to the group stops in empty space.
- **A hub with several subnets** is a grid inside the VNet group:
  `class="group vnet grid grid-cols-[repeat(2,auto)] gap-x-36 gap-y-11"` with `class=col-span-full`
  on its `<h4>`. Its columns are as wide as their subnets; `grid-cols-2` makes two equal columns
  that may be narrower than a subnet, which then sticks out of the VNet.
- **Peering** is a connection between the two VNet groups (their ids), `"both": true`.
- **Straight lines between stacked items**: items of one width (`.figure { width: 150px; }`)
  share a centre, so a line between them runs straight.
- **Aligning a group to the bottom of its row**: `self-end` on it, rather than a margin of a
  guessed size.
- **A shared service used by many groups** (DNS, Key Vault, monitoring) can be drawn once and
  marked with a `badge` in each user's title instead of a line from each:
  `<h4>vnet-hub<span class=badges><span class=badge><icon name="private dns"></icon></span></span></h4>`.
- **Outside your control** (internet users, on-premises, third parties): `figure external` and
  `group external` mark it.

## Pitfalls

- A subnet's, a VNet's or a lane's title in the way of a vertical line makes it jog: widen the
  items so the line runs clear of the title, or move the title. A title taller than 48px (two lines with padding)
  or a centred one (`items-center` on the group) blocks a line as one box: keep titles to two
  lines without vertical padding, at the start of the group, or point the line at the group
  instead of the item inside it.
