# Brief: order platform on Azure

For our solution design document: the production architecture of our order platform on
Azure. Customers use a web app and a mobile app through Azure Front Door with WAF. The web
front end runs on App Service; the APIs run on AKS in a spoke VNet, behind an internal
Application Gateway. Orders go to Azure SQL (zone-redundant) and product data to Cosmos DB;
both are reached over private endpoints. The API publishes order events to Service Bus;
Azure Functions consume them to send emails through SendGrid and to sync orders to our on-
premises SAP ERP over ExpressRoute, through the hub VNet's Azure Firewall. Secrets are in
Key Vault, identities in Entra ID, and monitoring in Application Insights and Log Analytics.
Make the architecture diagram.

The details:

- **Readers**: the architects, security and operations people who review the design.
- **Front Door** is the Premium tier, global, with WAF. It sends web pages to App Service and
  the API calls of both apps to the internal Application Gateway, which it reaches over
  Private Link. App Service does not call the APIs itself.
- **The spoke VNet** has four subnets, named by role: App Gateway, AKS, Functions (the
  Functions' VNet integration) and private endpoints, which holds the endpoints for Azure SQL
  and Cosmos DB. The spoke is peered with the hub.
- **The hub VNet** holds Azure Firewall (AzureFirewallSubnet) and the ExpressRoute gateway
  (GatewaySubnet). The Functions' routes send on-premises traffic to the firewall, so the SAP
  sync passes it; their calls to SendGrid go straight out.
- **The Functions** are the order workers: they consume order events from Service Bus.
- **Shared services**: every workload uses Key Vault, Entra ID and Application Insights;
  Application Insights sends its data to Log Analytics.
- **Leave out** the region, address ranges, DNS, and how Service Bus and Key Vault are reached
  on the network: they are not decided yet.
- One figure, with the request path and the event path both in it.

Deliverable: diagram.svg.
