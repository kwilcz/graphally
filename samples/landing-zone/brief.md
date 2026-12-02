# Brief: landing zone network

Network diagram for our landing zone design document. A hub VNet (10.0.0.0/16) in West
Europe holds Azure Firewall, a VPN gateway to the Warsaw office (192.168.0.0/16) and Azure
Bastion. Two spoke VNets peer with the hub: production (10.1.0.0/16) with an app subnet and
a data subnet, and non-production (10.2.0.0/16) with the same layout. User-defined routes
send all egress from the spokes through the firewall. Private DNS zones for Azure SQL and
Key Vault are linked to the hub.

The details:

- **Readers**: the people who review and build the landing zone.
- **Region**: the spokes are in West Europe too. The private DNS zones are global; draw them
  inside the region only for the layout. Their names are privatelink.database.windows.net and
  privatelink.vaultcore.azure.net.
- **Names**: the VNets are the hub, the production spoke and the non-production spoke; each
  spoke has an app subnet and a data subnet. The hub's subnets have Azure's set names. No
  subnet range is decided yet: show none.
- **The VPN** is a site-to-site IPsec VPN.
- **Routes**: all four spoke subnets have the route table with 0.0.0.0/0 → firewall, with
  gateway route propagation off, so traffic to the Warsaw office passes the firewall too. The
  spokes are not peered with each other, so production to non-production passes it as well:
  say so beside the spokes.
- **The internet** stands for any public address.
- **Leave out**, and list in a note: the workloads and private endpoints in the spokes,
  gateway transit and the GatewaySubnet's route table for traffic from Warsaw, how the spokes
  resolve the private DNS zones, and Bastion's admin paths.

Deliverable: diagram.svg.
