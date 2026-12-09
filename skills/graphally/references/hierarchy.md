# Hierarchies

Management groups, org charts, module trees. A hierarchy figure shows what sits under what, and it is designed like any figure (`design.md`): its title states the point ("every team reports through one of three heads"; "two modules hold most of the code"), and its form shows what a reader asks of this tree.

## What a hierarchy shows

- **The levels, named.** Each level the brief asks for is a band or a column with its name and a written count ("Departments · 4"), so a reader knows where an item belongs.
- **How much sits under each node**, when that is part of the point: the links into a node as thick as the items below it, or one strand per leaf gathered at each node, so the branching is seen before it is counted.
- **Branches told apart.** Each top-level branch a colour of its own, carried down through its links and nodes to its leaves; the root stays neutral.
- **What is missing.** An empty branch (a group with nothing under it) shown as empty: a dashed link to an empty slot, not left out.
- **Direction by the labels.** Top-down suits short names and few leaves; left to right suits long names and many leaves, each leaf on its own line. Links between free-standing nodes read well curved (`design.md`, Lines follow the form).

## The grid underneath

One column per leaf and one row per level; a parent spans the columns of its children, so it sits centred over them without any arithmetic. A connection from a parent to a list of children draws one bus. The example shows the technique, not a look: the figure above is designed on it.

```html
<diagram width=1000>
<p class="text-lg font-semibold">Engineering</p>
<p class="mb-5 text-muted">Who reports to whom</p>
<style>
  .lab { grid-column: 1; justify-self: start; align-self: start; padding: 12px; font-size: 11.5px; font-weight: 600; color: var(--muted); }
  .subs { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 18px 0; }
</style>
<div class="grid grid-cols-[150px_repeat(5,1fr)] grid-rows-[110px_110px_auto] place-items-center">
  <div class="row-[1] col-span-full self-stretch justify-self-stretch my-1 rounded-lg bg-wash"></div>
  <div class="row-[2] col-span-full self-stretch justify-self-stretch my-1 rounded-lg bg-wash"></div>
  <div class="row-[3] col-span-full self-stretch justify-self-stretch my-1 rounded-lg bg-wash"></div>
  <div class="lab row-[1]">Head</div>
  <div class="lab row-[2]">Departments</div>
  <div class="lab row-[3]">Teams</div>

  <div class="figure row-[1] col-[2/-1]" id=head><icon name=user></icon>Head of engineering</div>
  <div class="figure row-[2] col-[2/4]" id=platform><icon name=user></icon>Platform</div>
  <div class="figure row-[2] col-[4/6]" id=product><icon name=user></icon>Product</div>
  <div class="figure row-[2] col-[6]" id=data><icon name=user></icon>Data</div>

  <div class="subs row-[3] col-[2] self-start"><div class=figure id=t1><icon name=user></icon>Networking</div></div>
  <div class="subs row-[3] col-[3] self-start"><div class=figure id=t2><icon name=user></icon>Identity</div></div>
  <div class="subs row-[3] col-[4] self-start"><div class=figure id=t3><icon name=user></icon>Checkout</div><div class=figure id=t4><icon name=user></icon>Search</div></div>
  <div class="subs row-[3] col-[5] self-start"><div class=figure id=t5><icon name=user></icon>Mobile</div></div>
  <div class="subs row-[3] col-[6] self-start"><div class=figure id=t6><icon name=user></icon>Analytics</div></div>
</div>
<script type="application/json">
[
  { "from": "head", "to": ["platform", "product", "data"], "out": "bottom", "in": "top" },
  { "from": "platform", "to": ["t1", "t2"], "out": "bottom", "in": "top" },
  { "from": "product", "to": ["t3", "t5"], "out": "bottom", "in": "top" },
  { "from": "data", "to": "t6", "out": "bottom", "in": "top" }
]
</script>
</diagram>
```

## How to

- **Columns are leaves.** Count the leaves; `grid-cols-[150px_repeat(N,1fr)]` gives a label column and one column per leaf. A parent spans its children: `col-[2/4]` covers columns 2 and 3.
- **Rows are levels**, with a fixed height each (`grid-rows-[110px_110px_auto]`); level bands are full-width cells with a background, laid in the same rows, and labels sit in the first column.
- **Buses**: one connection with a list of children, `{ "from": "lead", "to": ["a", "b", "c"], "out": "bottom", "in": "top" }`, draws one trunk down and a branch to each.
- **A column of children** (several teams under one department) is a flex column in one cell (`.subs`), and the connection `"in": "left"` draws a comb into their left sides.
- **`figure`** is an icon over its name: the usual box for a tree. `node` works for org charts with a role line in `<small>`.

## Pitfalls

- A parent that spans the wrong columns sits off-centre: make its span exactly its children's columns.
- Do not nudge boxes to centre them; fix the span.
