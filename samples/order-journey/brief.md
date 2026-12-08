# Brief: make the orders diagram self-explanatory

Here's our orders diagram. Business people don't get it. Make it self-explanatory.

The diagram given was a topology: a shopper's browser, Azure Front Door with WAF, the Orders API on App Service, the Orders DB on Azure SQL ("writes"), a Service Bus orders topic ("order placed", dashed) and a worker on Azure Functions ("events", dashed).

It goes on the intranet page about the orders system, which readers open in a browser: animate it, so they can watch an order go through. The still must make sense on its own.

Deliverable: diagram.svg.
