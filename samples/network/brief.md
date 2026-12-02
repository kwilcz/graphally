# Brief: Fabrikam Retail network topology

Draw the Azure network of Fabrikam Retail for the platform team. They need to see address
spaces, where traffic enters and leaves, and how the spokes reach shared services.

- **On-premises**: the Fabrikam datacenter (10.200.0.0/16) connects to Azure over
  **ExpressRoute**.
- **Hub VNet** `vnet-hub-weu` (10.0.0.0/16):
  - `GatewaySubnet` (10.0.0.0/27) with the **ExpressRoute gateway**.
  - `AzureFirewallSubnet` (10.0.1.0/26) with **Azure Firewall**. All spoke traffic to the
    internet and to on-premises goes through it (UDR 0.0.0.0/0 → firewall).
  - `AzureBastionSubnet` (10.0.2.0/26) with **Bastion**.
  - `snet-dns` (10.0.3.0/28) with the **DNS Private Resolver**.
- **Spoke** `vnet-ecommerce-prod` (10.10.0.0/16):
  - `snet-agw` (10.10.0.0/24) with **Application Gateway WAF v2**, which receives customer
    traffic from the internet.
  - `snet-app` (10.10.1.0/24): the **App Service** web app's VNet integration.
  - `snet-pe` (10.10.2.0/24): **private endpoints** for **Azure SQL** and **Storage**.
- **Spoke** `vnet-analytics-prod` (10.20.0.0/16):
  - `snet-dbw-public` and `snet-dbw-private` (10.20.0.0/24, 10.20.1.0/24) for
    **Azure Databricks**.
  - `snet-pe` (10.20.2.0/24) with a **private endpoint** to **Data Lake Storage**.
- Both spokes are **peered** with the hub. **Private DNS zones** are linked to the hub.
- Customers reach the shop over HTTPS through the Application Gateway.

The details:

- **Region**: everything is in West Europe.
- **Routes**: the route table with 0.0.0.0/0 → firewall is on `snet-app` and on the two
  Databricks subnets, with gateway route propagation off, so traffic to the datacenter
  (10.200.0.0/16) passes the firewall too. `snet-agw` keeps its internet route, because the
  Application Gateway answers customers directly; `snet-pe` has no route table. The
  GatewaySubnet route table for the datacenter's replies is not configured yet: say so in a
  note.
- **The three ways in and out of Azure**: customers in over HTTPS to the Application Gateway;
  spoke traffic out to the internet through the firewall; the datacenter both ways over
  ExpressRoute, through the firewall.
- **DNS**: `snet-dns` holds the resolver's inbound endpoint, and both spokes use it as their DNS
  server. Forwarding to the datacenter's DNS is not set up (it would need an outbound endpoint
  in a second subnet): say so in a note. The private DNS zones are the `privatelink.*` zones of
  the private endpoints.
- **Bastion** is for admin RDP and SSH over the peering; no VMs are listed.
- How the Application Gateway reaches the web app (access restrictions or a private endpoint)
  is not decided: say so in a note.
- The team reads the address plan at a glance: the four address spaces on one scale.

The deliverable is one SVG.
