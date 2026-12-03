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

Show messages between participants as message flows. The deliverable is one SVG.

The details:

- **The readers** are Northwind's finance operations team.
- **All four participants work inside Northwind.**
- **The start**: the process starts when an expense is incurred.
- **Corrections**: the request to correct a claim goes back to the employee, who corrects it
  and submits it again; it is validated again, with no limit on attempts.
- **The reminder**: one reminder goes to the line manager, 3 days after the review starts;
  the review carries on.
- **The amount check** comes after the manager's approval. A claim of exactly £1,000 goes
  straight to payment ("up to £1,000").
- **The ends**: a manager's rejection and a Finance rejection each end the process with the
  claim rejected, and the employee is notified. A scheduled payment ends it with the claim
  paid, and the employee receives the payment notification.
- **Not part of this process's description**: a deadline on the Finance review, the payment
  run's timing, and the bank.
