# Sequence diagrams

Participants across the top, messages down the page in the order they happen. CSS cannot give each message a row of its own, so `sequence()`, called in a plain `<script>`, does that placing: it puts each participant in a column and each message in a row, and adds lifelines, activation bars, numbers and fragment boxes. The arrows are the drawing script's, one loop for all.

## UML: the rules

A sequence diagram keeps UML 2.5's notation, which its readers already know, and is designed inside it (Designed within UML, below):

- **Lifelines**: each participant a head box with its name (a person may be an actor), and a dashed line down from it; time runs downward.
- **Messages**: a synchronous call is a solid line with a filled head; an asynchronous message a solid line with an open head (`async`); a reply a dashed line with an open or a filled head (`reply`; UML 2.5.1, 17.4.4.1), one of the two throughout. A message is named by what it asks or carries ("reserve seat", "booking reference").
- **Activation bars** show while a participant is busy with a call.
- **Combined fragments** are frames with their operator in the corner tab (`alt`, `opt`, `loop`, `par`, `break`, `critical`) and each operand's guard in square brackets; `alt`'s operands are split by a dashed line.
- **Numbers** before the messages when the order is referred to elsewhere.

## Designed within UML

The line styles, heads, lifelines and fragments stay UML's; everything else is designed for the reader:

- **Owners.** Participants grouped by who runs them (our services, third parties, the person), each group a pale tint behind its columns and named over it. Where a trust boundary runs between groups, a line down the page marks it, with a small ring where a message crosses it.
- **The passage that makes the point** (the call that changes the state, the one that fails, the retry) in the strongest colour: its arrows, its labels and its activation bar; what waits or polls steps back to grey.
- **Chapters.** A long flow or a runbook names its step ranges in a column at the side ("1–4 Sign in"), so a reader finds the step a page refers to.
- **A note by the point**: one sentence beside the passage, saying why it matters.

```html
<diagram width=1100>
<p class="text-[15px] font-semibold">Sign-in</p>
<p class="mb-10 text-muted">Password, then a one-time code</p>
<div class=seq id=seq>
  <div id=browser data-who class="mx-5 flex items-center gap-2.5 rounded-md border border-ink bg-card px-3 py-2 font-medium"><icon name=browser class="w-6 h-6"></icon><span>User<small class="block text-sm font-normal text-muted">browser</small></span></div>
  <div id=app data-who class="mx-5 flex items-center gap-2.5 rounded-md border border-ink bg-card px-3 py-2 font-medium"><icon name="app service" class="w-6 h-6"></icon><span>Web app<small class="block text-sm font-normal text-muted">App Service</small></span></div>
  <div id=idp data-who class="mx-5 flex items-center gap-2.5 rounded-md border border-dashed border-muted bg-card px-3 py-2 font-medium"><icon name=shield class="w-6 h-6"></icon>Identity provider</div>
  <div id=sms data-who class="mx-5 flex items-center gap-2.5 rounded-md border border-dashed border-muted bg-card px-3 py-2 font-medium"><icon name=mail class="w-6 h-6"></icon>SMS gateway</div>
  <div data-who-group="idp sms" class="rounded-[10px] border border-dashed border-muted px-4 py-2.5"><h4 class="text-xs font-semibold text-muted">Third parties</h4></div>

  <p class=msg data-from=browser data-to=app>POST sign-in</p>
  <p class=msg data-from=app data-to=idp>verify password</p>
  <p class="msg reply" data-from=idp data-to=app>challenge</p>
  <div class=frag data-kind=alt data-guard="code required">
    <p class="msg async" data-from=idp data-to=sms>send code</p>
    <p class=msg data-from=browser data-to=app>enter code</p>
    <div class=else data-guard="trusted device"></div>
    <p class="msg reply" data-from=app data-to=browser>signed in</p>
  </div>
  <p class="msg async" data-from=idp data-to=app>sign-in event</p>
  <p class=msg data-from=app data-to=app>start session</p>
</div>
<script>sequence('#seq');</script>
<script type="graphally">
for (const message of all('.msg')) {
  const { from, to } = message.el.dataset;
  const fromX = el(from).center.x, toX = el(to).center.x;
  const y = message.bottom.y - 6;
  const style = {
    dashed: message.el.matches('.reply'),
    head: message.el.matches('.async') ? 'open' : 'arrow',
  };
  if (from === to) {
    // A message to itself: out to the right, down, and back.
    draw.moveTo(pt(fromX + 6, y - 16))
      .lineTo(pt(fromX + 40, y - 16))
      .lineTo(pt(fromX + 40, y))
      .lineTo(pt(fromX + 6, y))
      .style(style);
  } else {
    // Stop 6px short of each lifeline.
    const gap = toX > fromX ? 6 : -6;
    arrow(pt(fromX + gap, y), pt(toX - gap, y), style);
  }
}
</script>
</diagram>
```

## How to

- **Participants** are direct children of the container with `data-who`, in the order of their columns. Any block works; the usual card is a flex row with a border, `mx-5` keeping it inside its column, and a dashed border for a participant outside your control. The columns share the container's width equally and each head fills its own: for longer names widen the diagram (about 170px a participant holds an icon, a two-word name and a `<small>` line). A `width` on a head moves it off its lifeline; a narrower head takes `justify-self: center`.
- **Messages**: `<p class=msg data-from=client data-to=api>text</p>`. Add `reply` for a dashed return, `async` for an open arrowhead. A message to oneself loops on the right.
- **Fragments**: `<div class=frag data-kind=alt data-guard="condition">` around messages; `<div class=else data-guard="other">` divides its parts. Kinds: `alt`, `opt`, `loop`, `par`, `break`, `critical`. Fragments nest.
- **A group behind participants** (third parties, one system): `<div data-who-group="idp sms" class="rounded-[10px] border border-dashed border-muted px-4 py-2.5"><h4 class="text-xs font-semibold text-muted">Third parties</h4></div>`.
- **Activation bars** run from a call to the reply that answers it (or one row). Numbers come first in each message; `sequence('#seq', { number: false, activations: false })` leaves them out.
- **The arrows** are the loop in the example, copied as it is.
- **The point's messages** (the event that changes a state, the call that fails) take a class of their own, `msg hot`: the text in CSS (`.msg.hot { color: var(--rust) }`), the arrow in the loop (`color: message.el.matches('.hot') ? 'rust' : undefined` among the options), and a key under the diagram names it.

## Pitfalls

- A message to oneself on the last participant runs past the right edge: give the container room (`class="seq pr-40"`).
- Long message labels widen nothing; keep them to a few words.
