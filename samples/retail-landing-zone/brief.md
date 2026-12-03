# Brief: retail order platform in an Azure landing zone

One architecture figure for our solution design, which an architect can review end to end:
the workloads, the network they run in, and every boundary their traffic crosses. West
Europe, one region, hub and spoke.

- **Online landing zone** (vnet-shop, 10.10.0.0/16). Customers and marketplace partners come
  in through Front Door (Premium, WAF) over Private Link. A Container Apps environment runs
  the storefront, catalog, cart and orders services; partners use API Management. A function
  resizes product images when Storage raises an Event Grid event.
- **Data and messaging**, all over private endpoints: Cosmos DB for the catalog, Redis for
  carts, Azure SQL for orders, Service Bus for order events.
- **Corp landing zone** (vnet-corp, 10.20.0.0/16). A staff portal, in its own environment and
  subnet, maintains the catalog. Payments, inventory and notifications subscribe to order
  events.
- **Connectivity hub** (vnet-hub, 10.0.0.0/16). Azure Firewall inspects all egress, including
  calls to the card provider and SendGrid; ExpressRoute to the head office (SAP ERP); a DNS
  Private Resolver with the private DNS zones; Bastion.
- **Shared services**: Entra ID, Azure Monitor, Key Vault, the container registry.

Show the peering, the routes through the firewall, DNS, and each crossing between zones.

Deliverable: diagram.svg.
