// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Connection sides and overrides: a side asked for is kept, a blocked or unknown one is
// reported, and an override whose attribute was removed is reported as dropped.
import path from 'node:path';
import {
  check,
  checkReported,
  checkSucceeded,
  folder,
  pageDiagram,
  readSnapshot,
  render,
  tail,
  twoGroups,
  write,
} from './helpers.mjs';

const NUDGE = ' nudge="0,24"';

export async function sides() {
  const dir = folder('sides');
  const out = path.join(dir, 'out');
  // a2 is the lower box of its stack, so its bottom side is free.
  const source = twoGroups({ line: '{ "from": "a2", "to": "b1", "out": "bottom", "in": "bottom" }' });
  checkSucceeded(await render(write(dir, source), out));
  const edge = readSnapshot(path.join(out, 'diagram.svg')).edges?.['a2->b1'];
  check(edge && edge.out === 'bottom' && edge.in === 'bottom', `connection a2->b1 is ${JSON.stringify(edge)}`);
}

export async function badSides() {
  const dir = folder('bad-sides');
  const out = path.join(dir, 'out');
  // a1's bottom is blocked by a2 right under it; "diagonal" is no side.
  const tight = twoGroups({ line: '{ "from": "a1", "to": "b1", "out": "bottom" }' }).replace(
    'class=group id=ga',
    'class="group gap-0" id=ga',
  );
  const blocked = await render(write(dir, tight), out);
  // It names what blocks the side, how far it stands and the room a line needs, and two fixes.
  checkReported(
    blocked,
    /override-ignored: id=a1->b1 attr=out why=side blocked by=a2 gap=0px needs=12px .*move a2 12px further off.*remove "out": "bottom"/,
    'override-ignored for a1->b1 out, naming a2, its gap and the room needed',
  );
  // A timer's caption 4px from its right side: the text is named, with the room to give it.
  const caption = pageDiagram(
    '<style>.r { display: flex; gap: 160px; align-items: center } .ev { position: relative } ' +
      '.cap { position: absolute; left: calc(100% + 4px); top: calc(50% - 15px); line-height: 15px; white-space: nowrap }' +
      '</style><div class=r><div class=ev><i shape="start timer" id=a></i><span class=cap>14<br>days</span></div>' +
      '<div class=card id=b>B</div></div>',
    "connect('a', 'b', { out: 'right' })",
  );
  checkReported(
    await render(write(dir, caption), out),
    /override-ignored: id=a->b attr=out why=side blocked by=text "14" gap=4px needs=10px .*move the text 6px further off or to another side of a/,
    'override-ignored naming the caption beside the side',
  );
  const unknown = await render(write(dir, twoGroups({ line: '{ "from": "a1", "to": "b1", "out": "diagonal" }' })), out);
  checkReported(unknown, /diagonal/, 'a problem naming "diagonal"');
}

export async function dropped() {
  const dir = folder('dropped');
  const out = path.join(dir, 'out');
  const file = write(dir, twoGroups({ attr: NUDGE }));
  checkSucceeded(await render(file, out));
  write(dir, twoGroups());
  const result = await render(file, out);
  checkSucceeded(result);
  check(
    result.text.includes('override dropped: nudge on b1 (attribute removed)'),
    `no "override dropped: nudge on b1 (attribute removed)" line: ${tail(result.text)}`,
  );
  const fresh = await render(file, out, ['--recompute']);
  checkSucceeded(fresh);
  check(!fresh.text.includes('override dropped'), 'a --recompute render still reports a dropped override');
}
