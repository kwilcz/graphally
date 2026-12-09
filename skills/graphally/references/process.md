# Processes: BPMN and flowcharts

BPMN is a notation with rules of its own. A reader who knows it reads the figure at once, so keep its shapes and line styles exactly; colour, size and emphasis are the design's, as the standard allows (Colour and size, below). A process is a grid: one column per step, in the order the flow runs, and for BPMN one row per lane. A step's column says when it happens, its lane who does it.

This page is for a process the user asks to see in BPMN or as a standard flowchart. A flow, a path or a workflow to explain, with no notation asked for, is designed like any figure (`design.md`).

## Flowcharts: ISO 5807

A standard flowchart is drawn only when the user asks for one. Its symbols carry the meaning:

| Symbol             | `shape=`       | Stands for                               |
| ------------------ | -------------- | ---------------------------------------- |
| terminal           | `terminator`   | the start and the end of every path      |
| process            | `rect`         | a step, written as an imperative         |
| decision           | `decision`     | a question; each exit carries its answer |
| data               | `io`           | data read or written                     |
| predefined process | `predefined`   | a process defined elsewhere              |
| document           | `document`     | a document a person reads                |
| stored data        | `cylinder`     | data kept in a store                     |
| manual input       | `manual-input` | data entered by hand                     |
| delay              | `delay`        | a wait                                   |
| off-page connector | `off-page`     | the flow continuing on another page      |

Flowlines with arrowheads run top to bottom or left to right, without lanes unless asked for, and without BPMN's events.

## BPMN: the rules

BPMN 2.0 (OMG; ISO/IEC 19510), with the labelling of Silver's _BPMN Method and Style_:

- **Shapes.** A start event is a thin circle, an intermediate event a double circle, an end event a thick one; a task is a rounded rectangle; a gateway a diamond with its marker (× exclusive, + parallel, ○ inclusive). Use the shapes `shape=` names; draw no others for these.
- **Pools and lanes.** A pool is one participant (an organisation, a system); its lanes are the roles inside it. The pool's name stands in a band at its left, read upward, and so does each lane's.
- **Sequence flows** (solid, a filled head) join the steps inside one pool: they may cross lanes, never a pool's border. **Message flows** (dashed, an open circle at the start, an open head) run only between pools.
- **Labels.** A task is a verb and an object, in sentence case ("Check completeness"). A gateway that splits asks a question ("Complete?"), and each flow out of it carries an answer ("yes", "no", "over 10,000 EUR"). Every path ends in an end event named for the state it ends in ("Order shipped", "Ticket closed").
- **Waiting and time** are events: a timer on a task's border for a deadline, an event-based gateway when the process waits for the first of several events.
- **No performer the brief does not name.** A step the brief gives to no one (a notice that "is sent", a file that "is archived") is an event (a throwing message event), not a task in a lane you chose.
- **Joins match splits**: paths that a parallel gateway split meet again at a parallel one. A gateway splits or merges, not both (Silver): a path that skips a check (an order under the limit) runs past the check's gateway to the step after it, never into the gateway, which would put the question to it too.
- **Colour and size** carry the design's meaning, as BPMN 2.0.2 (7.5) allows: fills and lines "MAY be extended to use other … colors to suit the purpose of the modeler", and flow objects "MAY be of any size". What stays fixed: the shapes, the line styles of sequence flows, message flows and associations ("MUST NOT be modified or duplicated"), and the dark fill of a throwing event's marker. So colour a line by where it leads (to approval, to rejection) and its label and end event with it (`"labelColor": true`), tint the reader's own lane, enlarge the one gateway the figure is about; ring an end event in its outcome's colour and keep its marker dark with `--marker` (Shapes and markers, below). A key names what each colour means.
- **The flow reads in one direction**, left to right by convention.
- **Long processes.** A process too long to read where it is shown keeps its main phases on one figure and folds the detail of a phase into a collapsed `subprocess` (its + marker), drawn in a figure of its own, when the reader needs both.

```html
<diagram width=1200>
<p class="mb-5 text-lg font-semibold">Support ticket process</p>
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

## Shapes and markers

The BPMN shapes are `task`, `subprocess`, `start` (an event that starts the process), `event` (an intermediate one), `end`, `gateway`, `annotation`, `group` and `data-object`. The words after a shape's name choose its marker: `gateway exclusive`, `end message`, `task user`.

| Shape | Words | Draws |
| --- | --- | --- |
| `gateway` | `exclusive`, `parallel`, `inclusive`, `complex` | ×, +, ○, ✱ |
| `gateway` | `event-based` | a pentagon in a double circle; `event-based start` when it starts the process, `event-based parallel` for the parallel variant |
| `start`, `event`, `end` | `message`, `timer`, `signal`, `error`, `escalation`, `conditional`, `link`, `compensation`, `cancel`, `multiple`, `parallel-multiple` | the trigger's marker |
| `end` | `terminate` | the terminate marker |
| `event` | `throw` | a filled marker: the event sends. Without it an intermediate event catches, with an open marker; every end event throws |
| `start`, `event` | `non-interrupting` | dashed rings: a boundary event that lets its task carry on |
| `task` | `user`, `service`, `send`, `receive`, `manual`, `script`, `business-rule` | the task's type in its top-left corner: a person does it, a system does it, it sends or receives a message, by hand, a script, a rule |
| `task`, `subprocess` | `loop` | the loop marker |
| `task` | `multi`, `sequential` | instances in parallel (three upright bars), or one after another (three flat bars) |
| `task`, `subprocess` | `ad-hoc`, `compensation` | ~ (steps in any order) or ⏪ (undoes another task), at the bottom |
| `subprocess` | `transaction` | a double border |
| `data-object` | `input`, `output`, `collection` | an open or a filled arrow in the corner, three bars below |

Events are 36px across, with a 3px outline on `end`, and gateways 44px. `width` and `height` change them, and a larger gateway or event draws its marker heavier in proportion; in a task smaller than 52px (a symbol in a key), the type's marker shrinks with it.

A marker takes the outline's colour unless `--marker` gives it one: `.rejected [shape^=end] { border-color: var(--rust); --marker: var(--ink) }` rings an end event in red around a black envelope. A throwing event's marker must stay dark (BPMN 2.0.2, 7.5): `marker-light` reports one with less than 4.5:1 contrast against the event's fill.

The flows are connection options: `"message": true` (dashed, an open circle at the source, an open arrowhead), `"default": true` (a slash at the source) and `"conditional": true` (an open diamond at the source).

## How to

- **Columns follow the flow.** `grid-template-columns: 30px repeat(N, auto)` with `justify-content: space-between`: the lane's name band, then one column per step. Each item takes its column with `col-[4]`; two items in one column happen at the same time.
- **A pool and its lanes.** The pool is a flex row: its name in a band at the left (`writing-mode: sideways-lr`, read upward), then the lanes, full-width subgrid rows with their names in the same kind of band. A lane with two paths gets two rows inside it: `row-[1]`, `row-[2]` on its items and `row-span-2` on its name, whose band otherwise covers the first row only. Another participant (a customer, a bank) is a pool of its own; when its inside does not matter, a bar with its name (a black-box pool), joined by message flows.
- **Events and gateways** carry a caption: a wrapper (`.ev`, `.gw`) holds the shape and a `<span>` hung outside the layout (`position: absolute`), below an event and above a gateway, so every shape centres on its row and the flows run straight.
- **A boundary event** is a child of its task, placed on the border: `<i shape="event timer" class="absolute -bottom-[18px] right-[14px]" id=late>` inside a task with `position: relative`. Lines may leave from it.
- **Branches** are connections with labels; give the branch that leaves downward `"out": "bottom"`.
- **A task's type** (`task user`, `task service`…) is worth its marker only where the reader needs it; a plain `task` says nothing more. The marker takes the top-left corner and the task keeps 26px of `padding-left` for it; a `padding` rule of yours takes that back.
- **Events say what they wait for or send:** the trigger after the shape name (`event timer`, `end message`), `throw` for an intermediate event that sends (`event message throw`), and `non-interrupting` for a boundary event that lets its task carry on (`event timer non-interrupting`, dashed).
- **Activity variants** are markers and borders (Shapes and markers). A call activity is a task with a thick border (`style="border-width: 3px"`), an event subprocess a subprocess with a dotted one (`style="border-style: dotted"`).
- **Notes and groupings** are artifacts. A text annotation is `<div shape=annotation id=n>…</div>`, joined to what it explains by a dotted line without a head: `{ "from": "n", "to": "review", "dotted": true, "head": "none" }` (with `out` and `in` when it would run along a flow). A note about a flow joins the flow itself: give the flow an `id` and join `"to": "line:<id>"`. A group, `<div shape=group>`, wraps related items in a dash-dot box; it changes no flow.
- **Data** a step reads or writes is `shape=data-object` (the folded page), joined by a dotted line with an open head: `{ "from": "form", "to": "review", "dotted": true, "head": "open" }`. Mark it `input` or `output` when the process takes it in or hands it out, `collection` when it is a list. A store that outlives the process is `shape=cylinder`.
- **Choose the gateway by what decides.** Data decides at `gateway exclusive` (one branch), `gateway inclusive` (one or more) or `gateway complex` (a rule the caption states). An event decides at `gateway event-based`: the process waits, and the first event to happen takes its branch, so each branch starts with a catching event (`event message`, `event timer`, `event signal`) or a receive task. `gateway parallel` splits or joins without a decision.
- **The default branch** of an exclusive or inclusive gateway, taken when no condition holds: `{ "from": "ok", "to": "retry", "label": "otherwise", "default": true }` (a slash at the source). A flow with a condition straight out of a task: `"conditional": true` (an open diamond at the source).
- **Message flows** between pools: `{ "from": "a", "to": "b", "message": true }` (dashed, an open circle at the source); never inside one pool, where a hand-off is a sequence flow. Flows into a black-box pool meet it straight above each step, as connections, with no script; their labels sit by the pool with `"near": "to"` on a flow into it and `"near": "from"` on one out of it.

## Waiting for a response

A call to another system waits for one of two events, then decides on the data: an event-based gateway between the response and a timeout, then an exclusive gateway on the status. Captions sit outside the layout (`position: absolute`), so every shape centres on its row and the branches leave from any side.

```html
<diagram width=1000>
<p class="text-lg font-semibold">Book the courier</p>
<p class="mb-5 text-muted">Wait for the first event, then decide on the data</p>
<style>
  [shape=task] { width: 130px; min-height: 52px; font-weight: 500; }
  .ev, .gw { position: relative; display: grid; justify-items: center; width: 96px; text-align: center; font-size: 11.5px; }
  .ev span { position: absolute; top: calc(100% + 4px); }
  .gw span { position: absolute; bottom: calc(100% + 4px); }
</style>
<div class="grid grid-cols-[repeat(6,auto)] grid-rows-[auto_auto] items-center justify-between gap-y-10">
  <div shape=task class="col-[1] row-[1]" id=call>Request pickup</div>
  <div class="gw col-[2] row-[1]"><i shape="gateway event-based" id=wait></i><span>first to happen</span></div>
  <div class="ev col-[3] row-[1]"><i shape="event message" id=resp></i><span>response received</span></div>
  <div class="gw col-[4] row-[1]"><i shape="gateway exclusive" id=status></i><span>status?</span></div>
  <div shape=task class="col-[5] row-[1]" id=ok>Print label</div>
  <div shape=task class="col-[5] row-[2]" id=bad>Try another courier</div>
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

A 200 and a 400 are both a response: the same event, told apart by its data, so they branch at the exclusive gateway, not the event-based one.

## Pitfalls

- Captions under gateways block the bottom side: a branch that must leave downward gets its gateway's caption above.
- `justify-content: space-between` hands the spare width to the gaps, and a flow whose branches all leave one way sits wide and empty: give the columns a fixed `column-gap` and set `width` to what they need.
- If a line detours far round, it is usually avoiding a crossing: try another `in` side.
