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
- **Devices** publish telemetry over MQTT; their type, number and authentication are not part
  of this figure. IoT Core is the MQTT broker, and its IoT rule forwards to Kinesis; the
  Lambda reads the stream.
- **The buckets**: the raw bucket keeps the records as received, the curated bucket the
  validated, enriched ones; the Lambda writes both. Only the curated bucket is crawled and
  queried.
- **Glue** is the crawler and the Data Catalog: the crawler reads the curated bucket, and
  Athena queries the curated data with the catalog's tables.
- **Grafana** is Amazon Managed Grafana in eu-west-1.
- **Failed records**: the Lambda sends them to the SQS dead-letter queue, and the CloudWatch
  alarm watches a queue metric. Who the alarm notifies is not part of this figure.
- **Availability zones**: nothing is attached to a VPC. Every service here is regional and
  managed, and AWS spreads it over the region's zones itself, so draw no zone; say so in a
  note.

Deliverable: diagram.svg.
