# Brief: expense claim approval at Northwind

Draw the expense claim process as a BPMN swimlane diagram for the finance operations team.

Participants (lanes): **Employee**, **Line manager**, **Finance**, and the **ERP system**.

1. The employee **submits an expense claim** with receipts.
2. The ERP system **validates the claim** automatically (policy limits, receipts attached).
3. If validation fails, the employee is asked to **correct the claim** and resubmits (back
   to step 1).
4. If it passes, the line manager **reviews the claim**. If the manager does not act within
   3 days, a **reminder** is sent (timer) and the review continues.
5. The manager **approves or rejects**. A rejection **notifies the employee** and the
   process ends (claim rejected).
6. Approved claims **over £1,000** need a **finance review**; claims up to £1,000 go straight
   to payment.
7. Finance **approves or rejects** (rejection notifies the employee, as above).
8. The ERP system **schedules the payment** in the next payment run, and the employee
   **receives a payment notification**. The process ends (claim paid).

The details:

- **One pool**: Northwind, with the four participants as its lanes, ordered by who acts first
  (Employee, ERP system, Line manager, Finance). BPMN draws message flows only between pools,
  so show each notification as a message end event (the reminder, the rejections and the
  payment notice) and say in the key who receives it. The request to correct a claim goes
  straight back to the employee's task.
- **The start**: the process starts when an expense is incurred.
- **The reminder**: one reminder, 3 days after the review starts, sent while the review carries
  on; draw it in the line manager's lane, beside the review.
- **The amount check** comes after the manager's approval, in the line manager's lane. A claim
  of exactly £1,000 goes straight to payment ("up to £1,000").
- **The ends**: a manager's rejection and a Finance rejection each end at their own "Claim
  rejected". A corrected claim is submitted and validated again, with no limit on attempts.
- Both reviews are named "Review claim"; their lanes tell them apart.
- **Leave out** a deadline on the Finance review, the payment run's timing, and the bank.

The deliverable is one SVG.
