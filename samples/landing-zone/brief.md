# Brief: landing zone network

Network diagram for our landing zone design document. A hub VNet (10.0.0.0/16) in West
Europe holds Azure Firewall, a VPN gateway to the Warsaw office (192.168.0.0/16) and Azure
Bastion. Two spoke VNets peer with the hub: production (10.1.0.0/16) with an app subnet and
a data subnet, and non-production (10.2.0.0/16) with the same layout. User-defined routes
send all egress from the spokes through the firewall. Private DNS zones for Azure SQL and
Key Vault are linked to the hub.

The details:

- **Readers**: the people who review and build the landing zone.
- **The point**: every packet that leaves a spoke passes the hub firewall, whether it goes
  to the internet, to the Warsaw office or to the other spoke.
- **Region**: both spokes are in West Europe, with the hub.
- **The hub's subnets** have Azure's set names: GatewaySubnet holds the VPN gateway,
  AzureFirewallSubnet holds Azure Firewall, AzureBastionSubnet holds Azure Bastion.
- **The spokes**: each has an app subnet for its app tier and a data subnet for its data
  tier; the workloads are not named. No subnet range is decided yet. The two spokes are not
  peered with each other.
- **The VPN** is a site-to-site IPsec VPN to the Warsaw office, whose network is outside our
  control. The peerings allow gateway transit: the spokes use the hub's VPN gateway.
- **Routes out of the spokes**: every spoke subnet has a route table that sends 0.0.0.0/0 to
  the firewall's private IP, with gateway route propagation off. So traffic to the internet,
  to the Warsaw office and to the other spoke all goes to the firewall; the firewall sends
  internet traffic out through its public IP.
- **Routes in from the office**: the GatewaySubnet's route table sends 10.1.0.0/16 and
  10.2.0.0/16 to the firewall, so traffic from Warsaw to the spokes passes it too.
- **Private DNS zones**: privatelink.database.windows.net for Azure SQL and
  privatelink.vaultcore.azure.net for Key Vault, both linked to the hub VNet. The zones are
  global resources.
- **The internet** stands for any public address.
- **Not part of this figure**: the SQL and Key Vault resources and their private endpoints,
  how the spokes resolve the private DNS zones, and the connections Bastion opens to the
  spoke VMs.

Deliverable: diagram.svg.
