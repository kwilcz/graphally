# Brief: landing zone network

Network diagram for our landing zone design document. A hub VNet (10.0.0.0/16) in West
Europe holds Azure Firewall, a VPN gateway to the Warsaw office (192.168.0.0/16) and Azure
Bastion. Two spoke VNets peer with the hub: production (10.1.0.0/16) with an app subnet and
a data subnet, and non-production (10.2.0.0/16) with the same layout. User-defined routes
send all egress from the spokes through the firewall. Private DNS zones for Azure SQL and
Key Vault are linked to the hub.

The details:

- **The point** for the design document: all spoke egress passes through the hub firewall.
- **The hub's subnets**: GatewaySubnet with the VPN gateway (site-to-site, both ways to the
  Warsaw office), AzureFirewallSubnet with Azure Firewall, and AzureBastionSubnet with Bastion
  for admin access.
- **Each spoke** has an app subnet for the app-tier workloads and a data subnet for the
  data-tier workloads. The subnets' address ranges are not decided yet: leave them out, and
  name no workloads.
- **The routes**: each spoke's default route (0.0.0.0/0) leads to the firewall, which sends the
  traffic on to the internet. Draw each spoke's peering and its route as separate paths, so
  the reader can tell the link from the traffic.
- **Private DNS zones**: privatelink.database.windows.net for Azure SQL and
  privatelink.vaultcore.azure.net for Key Vault, both linked to the hub VNet. The SQL and Key
  Vault resources themselves are not part of this figure.
- The Warsaw office is outside our control.

Deliverable: diagram.svg.
