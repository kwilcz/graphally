# Brief: diagram of a Terraform repository

The platform team wants one diagram of what the Terraform configuration in
[`repo/`](repo) deploys, for onboarding documentation. Readers are engineers new to the
team.

Show:
- the network: VNets, subnets with their address ranges, peering, the VPN gateway;
- where each workload resource runs (which subnet or resource group);
- how the resources connect: ingress, registry pulls, identities and their roles, private
  endpoints, diagnostics;
- the users of the platform: dispatchers reach the logistics API through the Application
  Gateway from the internet, and the head office connects over the site-to-site VPN.
  Terraform does not contain these; add them.

Title: "Fabrikam logistics platform". Subtitle: "Azure, North Europe, production".

The details:

- **What the configuration holds, and what it lacks.** Draw what it deploys, and list in a
  note what it does not hold:
  - The peering exists on the spoke's side only (`logistics-to-hub`); there is no hub side and
    no gateway transit. Draw it as one line, labelled spoke side only.
  - There is no VPN connection or local network gateway, and the Application Gateway has no
    public IP, listener or rule: the head office's and the dispatchers' lines follow this
    brief, the dispatchers' over HTTPS.
  - Nothing connects AKS to PostgreSQL: draw the database unconnected. The Service Bus private
    endpoint connects to Service Bus; there are no private DNS zones, NSGs or route tables.
  - AcrPull is granted to the cluster's kubelet identity, which AKS creates for itself: draw
    it as AKS → registry and say so in the note. Key Vault Secrets User and Service Bus Data
    Owner are on the cluster's managed identity.
  - Only AKS sends diagnostics to Log Analytics.
- **Added from this brief**: the dispatchers on the internet and the head office on-premises,
  and their lines, styled as added rather than deployed.

Deliverable: diagram.svg.
