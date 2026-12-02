# Brief: serverless photo sharing on AWS

An architecture diagram for the team wiki of a photo-sharing app that runs on AWS in
eu-west-1.

Customers use a mobile app and a web app. Static content and the API are both served
through CloudFront, which has AWS WAF attached. Customers sign in with Amazon Cognito. The
REST API runs on API Gateway with Lambda functions behind it: an upload function writes
photos to an S3 bucket and their metadata to DynamoDB, and a feed function reads the
metadata. When a photo lands in S3, an event goes to an SQS queue; a thumbnail Lambda
reads the queue, writes thumbnails back to S3, and publishes a "photo ready" message to
SNS, which sends push notifications. Every function writes logs and metrics to
CloudWatch and reads secrets from Secrets Manager.

Show the request path, the asynchronous processing path, and the shared services.

The details:

- **Readers**: the team that builds and runs the app.
- **Customers**: the web app runs in the browser and calls CloudFront over HTTPS; the mobile
  app on the customer's phone receives the push notifications. Customers sign in with
  Cognito directly, not through CloudFront and WAF.
- **CloudFront** serves the static content and the API; where the static content comes from
  is not part of this figure. API Gateway sends requests to the feed and upload functions;
  which route goes to which function, and whether API Gateway checks Cognito tokens, are not
  part of it either.
- **One S3 bucket** holds the photos and the thumbnails. The S3 event fires for new photos
  only, not for thumbnails, so writing thumbnails does not start the processing again: say so
  in a note.
- **The push** goes from SNS to the mobile app; the Apple and Google services that deliver it
  are not shown.
- **Leave out** IAM roles and how photos are served to the people viewing the feed.

Deliverable: diagram.svg.
