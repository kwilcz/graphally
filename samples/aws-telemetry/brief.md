# Brief: telemetry ingestion on AWS

Architecture diagram for our telemetry ingestion platform on AWS, for the engineering wiki.
Devices send data over MQTT to AWS IoT Core; a rule forwards it to Kinesis Data Streams. A
Lambda function validates and enriches the records and writes them to S3 (a raw bucket and a
curated bucket) and to Timestream, which feeds live Grafana dashboards. Glue crawls the
curated bucket, Athena serves ad-hoc queries, and QuickSight reports on Athena. Everything
runs across two availability zones in eu-west-1. Records that fail validation go to an SQS
dead-letter queue with a CloudWatch alarm.

The details:

- **The point** for wiki readers: telemetry is validated once, then split three ways, into
  live dashboards, the data lake and analytics, and the failure path. Show the three as
  lanes of their own.
- **Devices** are in the field, outside AWS; they are the telemetry sources.
- **IoT Core** is the MQTT broker, and its rule forwards the records to Kinesis Data Streams.
- **Lambda** validates and enriches the records from the stream. Valid records go to
  Timestream and to both S3 buckets (raw and curated); records that fail go to the SQS
  dead-letter queue, whose metric raises the CloudWatch alarm.
- **Timestream** feeds the live dashboards in Amazon Managed Grafana.
- **Glue's crawler** registers the curated bucket's tables; Athena queries them in place, and
  QuickSight reports on Athena.
- **Availability zones**: Lambda runs in both eu-west-1a and eu-west-1b. Every other service
  here is regional and managed, so AWS spreads it across the zones and there is nothing
  per-zone to deploy: draw the two zones around Lambda only, and say why in a note.

Deliverable: diagram.svg.
