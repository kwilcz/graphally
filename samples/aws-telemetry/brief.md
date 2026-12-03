# Brief: telemetry ingestion on AWS

Architecture diagram for our telemetry ingestion platform on AWS, for the engineering wiki.
Devices send data over MQTT to AWS IoT Core; a rule forwards it to Kinesis Data Streams. A
Lambda function validates and enriches the records and writes them to S3 (a raw bucket and a
curated bucket) and to Timestream, which feeds live Grafana dashboards. Glue crawls the
curated bucket, Athena serves ad-hoc queries, and QuickSight reports on Athena. Everything
runs across two availability zones in eu-west-1. Records that fail validation go to an SQS
dead-letter queue with a CloudWatch alarm.

The details:

- **Readers**: the engineers who build and run the platform.
- **The point**: telemetry is validated once, then split three ways: live dashboards, the
  data lake and analytics, and the failure path.
- **Devices** are in the field, outside AWS, and publish telemetry over MQTT; their type,
  number and authentication are not part of this figure.
- **IoT Core** is the MQTT broker; its IoT rule forwards the records to Kinesis Data Streams.
- **Lambda** is one function that reads the stream. It validates and enriches each record:
  valid records go to Timestream and to both buckets, records that fail go to the SQS
  dead-letter queue.
- **The buckets**: the raw bucket keeps the records as received, the curated bucket the
  validated, enriched ones. Only the curated bucket is crawled and queried.
- **Glue**: its crawler reads the curated bucket and writes the table definitions to the Glue
  Data Catalog. It moves no data.
- **Athena** queries the curated bucket in place, using the catalog's tables; QuickSight
  reports on Athena.
- **Timestream** feeds the live dashboards in Amazon Managed Grafana, in eu-west-1.
- **Failed records**: the CloudWatch alarm watches a metric of the dead-letter queue. Who the
  alarm notifies is not part of this figure.
- **Availability zones**: nothing is attached to a VPC. Lambda and every other service here
  are regional: AWS runs them across the zones of eu-west-1 itself, so nothing is deployed
  per zone.

Deliverable: diagram.svg.
