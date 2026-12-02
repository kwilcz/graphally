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

- **Customers**: the web app runs in the browser and the mobile app on the device; both
  call Front Door over HTTPS.
- **Front Door** sends the web app's traffic to the App Service web front end, which is its
  own web tier outside the spoke, and the API calls to the internal Application Gateway.
- **The spoke VNet** has four subnets, named by role: App Gateway, AKS, Functions (their VNet
  integration) and private endpoints, which holds the endpoints for Azure SQL and Cosmos DB.
  The APIs read and write orders through the first and products through the second. The
  spoke is peered with the hub.
- **Service Bus** sits outside the VNets: the APIs publish "order placed" events, and the
  Functions consume them.
- **The Functions** send emails straight to SendGrid. The SAP sync is the one path through the
  hub: from the Functions to Azure Firewall (AzureFirewallSubnet), then the ExpressRoute
  gateway (GatewaySubnet), then over ExpressRoute to SAP. Show it in a colour of its own.
- **Shared platform services** (Entra ID, Key Vault, Application Insights, Log Analytics) are
  drawn once; the web tier and the spoke use Entra ID, Key Vault and Application Insights.
- SendGrid and SAP are outside our platform.
- **Leave out** the region, address ranges, DNS, and how Service Bus and Key Vault are reached
  on the network.

Deliverable: diagram.svg.
