# Processes: BPMN and flowcharts

BPMN is a notation with rules of its own. A reader who knows it reads the figure at once, so
keep its shapes and line styles exactly; colour, size and emphasis are the design's, as the
standard allows (Colour and size, below). A process is a grid: one column per
step, in the order the flow runs, and for BPMN one row per lane. A step's column says when it
happens, its lane who does it.

A flowchart is designed like any figure ([Flowcharts](#flowcharts)); its standard symbols
(ISO 5807) are drawn when the user asks for a standard or strict flowchart.

## BPMN: the rules

BPMN 2.0 (OMG; ISO/IEC 19510), with the labelling of Silver's *BPMN Method and Style*:

- **Shapes.** A start event is a thin circle, an intermediate event a double circle, an end
  event a thick one; a task is a rounded rectangle; a gateway a diamond with its marker (×
  exclusive, + parallel, ○ inclusive). Use the shapes `shape=` names; draw no others for these.
- **Pools and lanes.** A pool is one participant (an organisation, a system); its lanes are the
  roles inside it. The pool's name stands in a band at its left, read upward, and so does each
  lane's.
- **Sequence flows** (solid, a filled head) join the steps inside one pool: they may cross
  lanes, never a pool's border. **Message flows** (dashed, an open circle at the start, an open
  head) run only between pools.
- **Labels.** A task is a verb and an object, in sentence case ("Check completeness"). A
  gateway that splits asks a question ("Complete?"), and each flow out of it carries an answer
  ("yes", "no", "over 10,000 EUR"). Every path ends in an end event named for the state it ends
  in ("Claim paid", "Claim closed").
- **Waiting and time** are events: a timer on a task's border for a deadline, an event-based
  gateway when the process waits for the first of several events.
- **No performer the brief does not name.** A step the brief gives to no one (a reminder that
  "is sent", a request that "goes back") is an event (a throwing message event), not a task in
  a lane you chose.
- **Joins match splits**: paths that a parallel gateway split meet again at a parallel one. A
  gateway splits or merges, not both (Silver): a path that skips a check (a claim under the
  limit) runs past the check's gateway to the step after it, never into the gateway, which
  would put the question to it too.
- **Colour and size** carry the design's meaning, as BPMN 2.0.2 (7.5) allows: fills and lines
  "MAY be extended to use other … colors to suit the purpose of the modeler", and flow objects
  "MAY be of any size". What stays fixed: the shapes, the line styles of sequence flows, message
  flows and associations ("MUST NOT be modified or duplicated"), and the dark fill of a
  throwing event's marker. So colour a line by where it leads (to payment, to rejection) and
  its label and end event with it (`"labelColor": true`), tint the reader's own lane, enlarge
  the one gateway the figure is about; ring an end event in its outcome's colour and keep its
  marker dark with `--marker` (`format.md`, Shapes; `marker-light` reports one too light). A key
  names what each colour means.
- **The flow reads in one direction**, left to right by convention.
- **Long processes.** A process too long to read where it is shown keeps its main phases on one
  figure and folds the detail of a phase into a collapsed `subprocess` (its + marker), drawn in a
  figure of its own, when the reader needs both.

```html
<diagram width=1200 title="Support ticket process">
<style>
  .pool { display: flex; border: 1.5px solid var(--ink); }
  .pool > b, .lane > h4 { writing-mode: sideways-lr; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; }
  .pool > b { width: 30px; border-right: 1.5px solid var(--ink); }
  .lanes { flex: 1; display: grid; grid-template-columns: 30px repeat(6, auto); justify-content: space-between; column-gap: 24px; }
  .lane { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; padding: 36px 24px 36px 0; border-bottom: 1px solid var(--ink); }
  .lane:last-child { border-bottom: 0; }
  .lane > h4 { grid-column: 1; align-self: stretch; margin: -36px 0; border-right: 1px solid var(--ink); }
  [shape^=task] { width: 132px; min-height: 52px; position: relative; }
  .ev, .gw { position: relative; display: grid; justify-items: center; width: 96px; text-align: center; font-size: 12px; }
  .ev span { position: absolute; top: calc(100% + 4px); }
  .gw span { position: absolute; bottom: calc(100% + 4px); }
  .bank { margin-top: 56px; border: 1.5px solid var(--ink); padding: 12px; text-align: center; font-weight: 600; }
</style>
<div class=pool>
  <b>Contoso</b>
  <div class=lanes>
    <div class=lane><h4>Customer</h4>
      <div class="ev col-[2]"><i shape=start id=start></i><span>Problem noticed</span></div>
      <div shape=task class="col-[3]" id=submit>Raise ticket</div>
    </div>
    <div class=lane><h4>Support</h4>
      <div shape="task user" class="col-[4]" id=review>Triage ticket<i shape="event timer non-interrupting" class="absolute -bottom-[18px] right-[14px]" id=late></i></div>
      <div class="gw col-[5]"><i shape="gateway exclusive" id=approved></i><span>Known issue?</span></div>
      <div class="ev col-[6]"><i shape=end id=rejected></i><span>Workaround sent</span></div>
    </div>
    <div class=lane><h4>Engineering</h4>
      <div shape="task send" class="col-[4]" id=remind>Notify duty lead</div>
      <div class="ev col-[5]"><i shape=end id=reminded></i><span>Lead notified</span></div>
      <div shape="task service" class="col-[6]" id=pay>Open bug</div>
      <div class="ev col-[7]"><i shape=end id=paid></i><span>Bug opened</span></div>
    </div>
  </div>
</div>
<div class=bank id=bank>Vendor</div>
<script type="application/json">
[
  ["start", "submit"], ["submit", "review"], ["review", "approved"],
  { "from": "approved", "to": "rejected", "label": "yes" },
  { "from": "approved", "to": "pay", "label": "no", "out": "bottom", "in": "top" },
  { "from": "late", "to": "remind", "label": "4 hours", "out": "bottom", "in": "top" },
  ["remind", "reminded"], ["pay", "paid"],
  { "from": "pay", "to": "bank", "label": "bug report", "message": true }
]
</script>
</diagram>
```

## How to

- **Columns follow the flow.** `grid-template-columns: 30px repeat(N, auto)` with
  `justify-content: space-between`: the lane's name band, then one column per step. Each item
  takes its column with `col-[4]`; two items in one column happen at the same time.
- **A pool and its lanes.** The pool is a flex row: its name in a band at the left
  (`writing-mode: sideways-lr`, read upward), then the lanes, full-width subgrid rows with their
  names in the same kind of band. A lane with two paths gets two rows inside it: `row-[1]`,
  `row-[2]` on its items and `row-span-2` on its name, whose band otherwise covers the first row
  only. Another participant (a customer, a bank) is a pool of its own; when
  its inside does not matter, a bar with its name (a black-box pool), joined by message flows.
- **Events and gateways** carry a caption: a wrapper (`.ev`, `.gw`) holds the shape and a
  `<span>` hung outside the layout (`position: absolute`), below an event and above a gateway,
  so every shape centres on its row and the flows run straight.
- **A boundary event** is a child of its task, placed on the border:
  `<i shape="event timer" class="absolute -bottom-[18px] right-[14px]" id=late>` inside a
  task with `position: relative`. Lines may leave from it.
- **Branches** are connections with labels; give the branch that leaves downward
  `"out": "bottom"`.
- **A task's type** is a marker: `shape="task user"` (a person does it), `service` (a system
  does it), `send` and `receive` (a message), `manual`, `script`, `business-rule`. Mark the
  tasks whose type the reader needs; a plain `task` says nothing more. The marker takes the
  top-left corner and the task keeps 26px of `padding-left` for it; a `padding` rule of yours
  takes that back.
- **Events say what they wait for or send:** the trigger after the shape name
  (`event timer`, `end message`), `throw` for an intermediate event that sends
  (`event message throw`), and `non-interrupting` for a boundary event that lets its task
  carry on (`event timer non-interrupting`, dashed).
- **Activity variants** are markers and borders: `subprocess transaction` (double border),
  `subprocess ad-hoc` (~, steps in any order), `task compensation` (⏪, undoes another task).
  A call activity is a task with a thick border (`style="border-width: 3px"`), an event
  subprocess a subprocess with a dotted one (`style="border-style: dotted"`).
- **Notes and groupings** are artifacts. A text annotation is `<div shape=annotation id=n>…</div>`,
  joined to what it explains by a dotted line without a head:
  `{ "from": "n", "to": "review", "dotted": true, "arrow": false }` (with `out` and `in` when it
  would run along a flow). A note about a flow joins the flow itself: give the flow an `id` and
  join `"to": "line:<id>"`. A group,
  `<div shape=group>`, wraps related items in a dash-dot box; it changes no flow.
- **Data** a step reads or writes is `shape=data-object` (the folded page), joined by a dotted
  line with an open head: `{ "from": "form", "to": "review", "dotted": true, "head": "open" }`.
  Mark it `input` or `output` when the process takes it in or hands it out, `collection` when it
  is a list. A store that outlives the process is `shape=cylinder`.
- **Choose the gateway by what decides.** Data decides at `gateway exclusive` (one branch),
  `gateway inclusive` (one or more) or `gateway complex` (a rule the caption states). An
  event decides at `gateway event-based`: the process waits, and the first event to happen
  takes its branch, so each branch starts with a catching event (`event message`, `event
  timer`, `event signal`) or a receive task. `gateway parallel` splits or joins without a
  decision.
- **The default branch** of an exclusive or inclusive gateway, taken when no condition holds:
  `{ "from": "ok", "to": "retry", "label": "otherwise", "default": true }` (a slash at the
  source). A flow with a condition straight out of a task: `"conditional": true` (an open
  diamond at the source).
- **Message flows** between pools: `{ "from": "a", "to": "b", "message": true }` (dashed, an
  open circle at the source); never inside one pool, where a hand-off is a sequence flow. Flows
  into a black-box pool meet it straight above each step, as connections, with no script; their
  labels sit by the pool with `"near": "to"` on a flow into it and `"near": "from"` on one out of it.

## Waiting for a response

A call to another system waits for one of two events, then decides on the data: an
event-based gateway between the response and a timeout, then an exclusive gateway on the
status. Captions sit outside the layout (`position: absolute`), so every shape centres on
its row and the branches leave from any side.

```html
<diagram width=1000 title="Call the payment API" subtitle="Wait for the first event, then decide on the data">
<style>
  [shape=task] { width: 130px; min-height: 52px; font-weight: 500; }
  .ev, .gw { position: relative; display: grid; justify-items: center; width: 96px; text-align: center; font-size: 11.5px; }
  .ev span { position: absolute; top: calc(100% + 4px); }
  .gw span { position: absolute; bottom: calc(100% + 4px); }
</style>
<div class="grid grid-cols-[repeat(6,auto)] grid-rows-[auto_auto] items-center justify-between gap-y-10">
  <div shape=task class="col-[1] row-[1]" id=call>Call payment API</div>
  <div class="gw col-[2] row-[1]"><i shape="gateway event-based" id=wait></i><span>first to happen</span></div>
  <div class="ev col-[3] row-[1]"><i shape="event message" id=resp></i><span>response received</span></div>
  <div class="gw col-[4] row-[1]"><i shape="gateway exclusive" id=status></i><span>status?</span></div>
  <div shape=task class="col-[5] row-[1]" id=ok>Confirm order</div>
  <div shape=task class="col-[5] row-[2]" id=bad>Reject payment</div>
  <div class="ev col-[3] row-[2]"><i shape="event timer" id=timeout></i><span>30 s, no response</span></div>
  <div shape=task class="col-[4] row-[2]" id=retry>Retry later</div>
</div>
<script type="application/json">
[
  ["call", "wait"], ["wait", "resp"], ["resp", "status"],
  ["status", "ok", "200"],
  { "from": "status", "to": "bad", "label": "400", "out": "bottom" },
  { "from": "wait", "to": "timeout", "out": "bottom" },
  ["timeout", "retry"]
]
</script>
</diagram>
```

A 200 and a 400 are both a response: the same event, told apart by its data, so they
branch at the exclusive gateway, not the event-based one.

## Flowcharts

A flowchart is a designed figure (`design.md`): its form answers the question its reader brings
to it, such as which stops page the on-call engineer, or where an order can get stuck. What
holds in any flowchart:

- **The order reads at a glance**: one direction of travel, and a step is drawn where it
  happens in the flow.
- **Every way out of a check is clear**: the exits that leave the main line are labelled with
  their condition ("fail", "above 2%"); the one that carries on can be named once in the key.
- **Every path visibly ends**, and endings of one kind look alike: put them where the reader
  compares them, often one column.
- **Steps are imperatives, checks are questions**, as in the standard.
- **Colour, shape and position each mean one thing** the reader needs (a path that pages
  someone, a wait, how far a change has reached), and a `key` says what.
- **A second axis when the content has one**: a dimension every step sits on, such as the
  environment a release has reached or who holds the work, laid out as rows or bands, turns
  sequence into a picture of that dimension. The flow can move along it as it goes: rise as a
  change reaches further, fall back where it is undone, so the shape of the line tells the
  story. Curves from the drawing script (`format.md`) read better than right angles for a flow
  drawn across open space.

### ISO 5807, on request

When the user asks for a standard, strict or ISO flowchart, use the symbols of ISO 5807
(ANSI X3.5), without lanes unless the user asks for a cross-functional one, and without BPMN's
events and gateways:

- **Symbols.** `terminator` (a stadium) starts and ends the flow; `rect` is a step; `decision`
  (a diamond) a question; `io` (a parallelogram) data read or written; `predefined` (a rectangle
  with double sides) a process defined elsewhere; `document` a printed or generated document;
  `cylinder` stored data; `manual-input` as it says; `off-page` and a small `circle` connect
  to another page or another part. `delay` (a D shape) is not in ISO 5807 but is widely read
  as a wait: a time limit is a `delay` ("Wait up to 24 h for approval") and then a decision.
- **Flowlines** carry an arrowhead and run top to bottom or left to right; they join a symbol at
  one entry and avoid crossing.
- **A decision** has one entry and two or more exits, each labelled with its answer ("yes",
  "no", "above 2%").
- **Every path ends** at a terminator; a step is an imperative ("Read order lines"), a decision
  a question ("In stock?").
- **Colour**, when it is used, means one thing (a failure path) and a `key` says what
  (`format.md`).

```html
<diagram width=850 title="Order handling">
<style>
  .flow { display: grid; grid-template-columns: repeat(3, 240px); column-gap: 64px; row-gap: 36px; justify-items: center; align-items: center; font-size: 15px; }
  .flow > [shape] { width: 220px; min-height: 52px; text-align: center; }
  .flow > [shape=decision] { width: 200px; min-height: 96px; }
</style>
<div class=flow>
  <div shape=terminator class="col-[2]" id=start>Order received</div>
  <div shape=io class="col-[2]" id=read>Read order lines</div>
  <div shape=decision class="col-[2]" id=stock>In stock?</div>
  <div shape=rect class="col-[3] row-[3]" id=backorder>Back-order the items</div>
  <div shape=terminator class="col-[3] row-[4]" id=held>Order on hold</div>
  <div shape=predefined class="col-[2] row-[4]" id=pay>Take payment</div>
  <div shape=decision class="col-[2]" id=paid>Payment accepted?</div>
  <div shape=rect class="col-[1] row-[5]" id=cancel>Cancel the order</div>
  <div shape=document class="col-[2]" id=slip>Print packing slip</div>
  <div shape=terminator class="col-[2]" id=done>Order shipped</div>
  <div shape=terminator class="col-[1] row-[7]" id=cancelled>Order cancelled</div>
</div>
<script type="application/json">
[
  ["start", "read"], ["read", "stock"],
  { "from": "stock", "to": "pay", "label": "yes" },
  { "from": "stock", "to": "backorder", "label": "no" },
  ["pay", "paid"],
  { "from": "paid", "to": "slip", "label": "yes" },
  { "from": "paid", "to": "cancel", "label": "no" },
  ["slip", "done"], ["cancel", "cancelled"], ["backorder", "held"]
]
</script>
</diagram>
```

A step with an icon: `<div shape=rect><icon name=user></icon>Approve</div>`, the icon placed
absolutely in the corner and `padding-left` on the step.

## Pitfalls

- Captions under gateways block the bottom side: a branch that must leave downward gets
  its gateway's caption above.
- `justify-content: space-between` hands the spare width to the gaps, and a flow whose branches
  all leave one way sits wide and empty: give the columns a fixed `column-gap` and set `width`
  to what they need.
- If a line detours far round, it is usually avoiding a crossing: try another `in` side.
