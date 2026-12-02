# Brief: release pipeline

A flowchart (no swimlanes) of how the orders service is released, for the team's
on-call guide.

A merge to main starts the pipeline. It builds the container image and runs the unit
tests; if they fail, the pipeline stops and notifies the author. Otherwise it pushes the
image to the registry and deploys it to the staging slot of the App Service. Smoke tests
run against staging: if they fail, staging is rolled back to the previous image and the
on-call engineer is paged. If they pass, the pipeline waits for a manual approval (at most
24 hours; without approval it expires and stops), then swaps the staging and production
slots and watches the error rate for 15 minutes. If the error rate rises above 2%, it
swaps back and pages on-call; otherwise the release is done.

The details:

- **The reader** is the on-call engineer: show which stops page them, and that by the time the
  page arrives the pipeline has already undone its change.
- **"If they fail"** means the unit tests. A failed build, push, deploy or swap is not part of
  this pipeline's description: leave those paths out.
- **The approval** expires after 24 hours and the pipeline stops; nobody is told, and the image
  stays in staging.
- **The error rate** is watched for 15 minutes after the swap; above 2% the slots are swapped
  back and on-call is paged.
- **Production** changes only at the swap: until then, production is untouched.
- The registry, the CI tool, the App Service's name, the approver's role and how people are
  notified or paged are not named: name none of them.

Deliverable: diagram.svg.
