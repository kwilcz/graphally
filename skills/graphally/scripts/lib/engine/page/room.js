// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The room a figure needs and its source did not give: a page as wide as its content, and a gap
// as wide as the label of the line that runs through it. Each is a change to the page's own
// layout (its width, a container's gap), after which the page is laid out again, a bounded number
// of times; what was changed is reported as a note, which does not fail the render. Where the
// layout cannot give the room (content that reaches past the page at any width, boxes placed with
// position: absolute, a gap that moves nothing), the page is left as written and the problem
// stays; so it does where the wider gap would put boxes out of line or out of the boxes that hold
// them; and where it would make the figure wider by widening every gap of a container at once (as
// CSS does) for the one a line needs, it is reported (gap-kept). A figure that needs no room is
// laid out once, as written.
import { nameOf, rowOf, rowWords } from '../checks/boxes.js';
import { S } from '../style.js';

const PAGE_PASSES = 4;
const GAP_PASSES = 4;
// A label keeps 3px off a box (labels.js); with 8px on each side it reads as the line's own.
const LABEL_CLEAR = 16;
// Beside an upright run a label needs a run 16px longer than itself (labels.js).
const UPRIGHT_CLEAR = 18;
// A line straight across a gap starts and ends at ports an end length (14px, route/costs.js) out
// from each box: in a gap narrower than two of them it runs round one of the boxes instead.
export const STRAIGHT_ROOM = 28;
// Straight across a gap narrower than this, an arrowhead (9px) leaves the line too short a shaft.
const ARROW_LEAST = 16;

// The page's width, its margin included: the figure's.
const widthOf = (root) => parseFloat(root.style.width);

// How far the content reaches past the page's right edge.
const overhangOf = (root, size) => size.width - widthOf(root);

// Lays the page out, wider while its content is wider than it, by a pixel or more (the figure's
// size is whole pixels): once for content of a fixed width; content that moves with the page
// (centred, or hung from its right edge) keeps a share of its overhang at each width, and gets
// the sum of that series. Content that overhangs as far at any width (a negative margin, a width
// over 100%) is left on the page as written.
function layOutWide(root, layOut) {
  const written = root.style.width;
  let page = layOut(),
    over = overhangOf(root, page.size),
    last = 0;
  for (let pass = 0; over > 0 && pass < PAGE_PASSES; pass++) {
    const share = last ? over / last : 0;
    if (share >= 0.9) break;
    root.style.width = `${widthOf(root) + Math.ceil(over / (1 - share))}px`;
    last = over;
    page = layOut();
    over = overhangOf(root, page.size);
  }
  if (over <= 0 || root.style.width === written) return page;
  root.style.width = written;
  return layOut();
}

const styleOf = (element) => getComputedStyle(element);
const isPlaced = (element) => /^(absolute|fixed)$/.test(styleOf(element).position);
const AXES = { x: ['x', 'w', 'column-gap'], y: ['y', 'h', 'row-gap'] };

// An element and its ancestors up to the page, nearest first.
function chainOf(element, root) {
  const chain = [];
  for (let each = element; each && each !== root; each = each.parentElement) chain.push(each);
  return chain;
}

// The container that lays two elements out apart, and its child that holds each: the nearest box
// that holds both, when it is a flex or grid container (through display: contents wrappers) and
// nothing from either up to it is placed with position: absolute.
function sharedContainer(from, to, root) {
  const above = chainOf(from, root),
    below = chainOf(to, root);
  let container = below.find((each) => each !== to && each !== from && above.includes(each));
  while (container && styleOf(container).display === 'contents') container = container.parentElement;
  if (!container || container === root || !/flex|grid/.test(styleOf(container).display)) return null;
  const under = (chain) => chain.slice(0, chain.indexOf(container));
  const children = [under(above).at(-1), under(below).at(-1)];
  if (children[0] === children[1] || [...under(above), ...under(below)].some(isPlaced)) return null;
  return { container, children };
}

// Whether a container has a gap that opens along an axis: a grid's column or row gap; a flex
// container's along its direction, and across it between wrapped lines.
function opensAlong(container, axis) {
  const style = styleOf(container);
  if (style.display.includes('grid')) return true;
  return style.flexDirection.startsWith('row') === (axis === 'x') || style.flexWrap !== 'nowrap';
}

// A gap as the container uses it: its own, or, left normal, none; a subgrid's is its parent's.
function usedGap(container, property) {
  const style = styleOf(container),
    value = style.getPropertyValue(property);
  if (value !== 'normal') return value;
  const tracks = property === 'column-gap' ? style.gridTemplateColumns : style.gridTemplateRows;
  const inherits = style.display.includes('grid') && tracks.startsWith('subgrid') && container.parentElement;
  return inherits ? usedGap(container.parentElement, property) : '0px';
}

// From where the first of two boxes ends to where the second begins, along an axis.
function between(a, b, axis) {
  const [start, size] = AXES[axis];
  return Math.max(b[start] - a[start] - a[size], a[start] - b[start] - b[size]);
}

// The axes two boxes lie apart along: across first, where a label has its best place (over a
// level run).
const axesApart = (a, b) => ['x', 'y'].filter((axis) => between(a, b, axis) > 0);

// The room between a line's two boxes along an axis, which their container's gap opens: between
// each box with the painted boxes around it below the container (a label keeps off their edges).
function roomBetween(figure, { from, to, container, axis }) {
  const [start, size] = AXES[axis];
  const painted = (each) => figure.boxes.some((entry) => entry.element === each && entry.painted && !entry.plain);
  const spanOf = (element) => {
    const chain = chainOf(element, figure.root),
      around = chain.slice(1, chain.indexOf(container)).filter(painted);
    const boxes = [element, ...around].map(figure.boxOf);
    const begin = Math.min(...boxes.map((box) => box[start])),
      end = Math.max(...boxes.map((box) => box[start] + box[size]));
    return { [start]: begin, [size]: end - begin };
  };
  return between(spanOf(from), spanOf(to), axis);
}

// How far apart the container lays out its two children that hold the line's boxes, when no
// other child lies between them: more than its gap where it spreads its spare room (space-between,
// tracks wider than their boxes). Null when another child is in between.
function spreadBetween(figure, { children, container, axis }) {
  const [first, second] = children.map(figure.boxOf),
    apart = between(first, second, axis);
  const others = [...container.children].filter((each) => !children.includes(each) && !isPlaced(each));
  const inBetween = (box) =>
    box.w > 0 && box.h > 0 && between(first, box, axis) < apart && between(box, second, axis) < apart;
  return others.map(figure.boxOf).some(inBetween) ? null : apart;
}

// The containers in line with one along an axis: its siblings laid out the same way with the same
// gap, whose children begin where its own do (two groups side by side, their rows level). Its gap
// widened alone would move its children out of line with theirs, so theirs widens with it.
function inLineWith(figure, container, axis) {
  const [start, , property] = AXES[axis],
    gap = usedGap(container, property);
  const startsOf = (each) => {
    const boxes = [...each.children].filter((child) => !isPlaced(child)).map(figure.boxOf),
      starts = boxes.filter((box) => box.w > 0 && box.h > 0).map((box) => box[start]);
    return starts.sort((a, b) => a - b).filter((at, index, all) => !index || at - all[index - 1] >= 1);
  };
  const own = startsOf(container);
  const inLine = (other) => {
    const theirs = startsOf(other),
      shared = Math.min(own.length, theirs.length);
    return shared > 1 && own.slice(0, shared).every((at, index) => Math.abs(at - theirs[index]) < 1);
  };
  const alike = (other) =>
    /flex|grid/.test(styleOf(other).display) && opensAlong(other, axis) && usedGap(other, property) === gap;
  return [...container.parentElement.children].filter((other) => other !== container && alike(other) && inLine(other));
}

// A container's gap along one axis, with the gaps of the containers in line with it: as the page
// had them, and widened pass by pass for the labels that lack room there.
class Gap {
  constructor(figure, container, axis) {
    this.container = container;
    this.property = AXES[axis][2];
    this.all = [container, ...inLineWith(figure, container, axis)];
    this.written = this.inline();
    this.was = usedGap(container, this.property);
    this.labels = new Map();
    this.wants = [];
    this.last = null;
    this.forced = false;
    this.stuck = false;
  }

  // The gap in each container's own style attribute, with its priority.
  inline() {
    const { property } = this;
    return this.all.map(({ style }) => [style.getPropertyValue(property), style.getPropertyPriority(property)]);
  }

  restore(values) {
    this.all.forEach((each, index) => each.style.setProperty(this.property, ...values[index]));
  }

  now() {
    return usedGap(this.container, this.property);
  }

  // How many gaps the container has along its axis, all of which a wider gap widens: between its
  // grid tracks, its flex items along its direction, else one.
  count() {
    const style = styleOf(this.container),
      across = this.property === 'column-gap';
    if (style.display.includes('grid')) {
      const tracks = (across ? style.gridTemplateColumns : style.gridTemplateRows)
        .split(/\s+/)
        .filter((track) => /^[\d.]+px$/.test(track));
      return Math.max(1, tracks.length - 1);
    }
    if (style.flexDirection.startsWith('row') !== across) return 1;
    const items = [...this.container.children].filter((each) => !isPlaced(each) && styleOf(each).display !== 'none');
    return Math.max(1, items.length - 1);
  }

  // By how much to widen for what the labels lack. As asked the first time; then as the layout
  // answered: where it gave a share of what was asked, more by that ratio; where it gave nothing
  // (the container spreads its room itself), once more, from how far apart it holds the boxes.
  stepFor(figure, want) {
    if (!this.last) return want.lacks;
    if (this.last.gain >= 1) return Math.ceil(want.lacks * Math.min(this.last.by / this.last.gain, 4));
    const spread = this.forced ? null : spreadBetween(figure, want),
      gap = this.now();
    this.forced = true;
    return spread !== null && /^[\d.]+px$/.test(gap) ? Math.ceil(spread - parseFloat(gap) + want.lacks) : null;
  }

  // Widens the gap for the labels that want it; false when it cannot be widened further.
  widen(figure, wants) {
    const by = this.stepFor(
      figure,
      wants.reduce((most, want) => (want.lacks > most.lacks ? want : most)),
    );
    if (by === null) this.stuck = true;
    if (by === null) return false;
    this.pushed = null;
    this.before = this.inline();
    this.wants = wants;
    this.by = by;
    for (const each of this.all) {
      each.style.setProperty(this.property, `calc(${usedGap(each, this.property)} + ${by}px)`, 'important');
    }
    this.after = this.inline();
    for (const want of wants) this.labels.set(want.key, want.label);
    return true;
  }

  // After the page is laid out again: whether the boxes moved apart. A change the layout did not
  // follow (the tracks or the boxes took it) is put back.
  followed(figure) {
    const gain = Math.max(...this.wants.map((want) => roomBetween(figure, want) - want.room));
    this.last = { by: this.by, gain };
    if (gain >= 1) return true;
    this.restore(this.before);
    if (this.forced) this.stuck = true;
    return false;
  }

  // The last widening put back, for good: the layout it gave is not kept.
  refuse() {
    this.restore(this.before);
    this.stuck = true;
  }
}

// The two elements of a routed line, when it runs from one box to another as the router chose
// (a line through via points, or one joined to another line, runs where its author put it).
function boxesOf(figure, route) {
  const call = figure.edges[Number(String(route.edge.id).slice(1))];
  return call && call.from && call.to && !call.via?.length && !route.legs ? call : null;
}

// The sides of a line the author fixed to other sides than the two that face each other.
const FACING = { x: [0, 2], y: [1, 3] };
function turnedAway(route, axis, fromFirst) {
  const fixed = route.edge.override || {},
    [first, second] = fromFirst ? FACING[axis] : [...FACING[axis]].reverse();
  return (fixed.out != null && fixed.out !== first) || (fixed.in != null && fixed.in !== second);
}

// A line between two boxes that face each other across a gap too narrow for it (STRAIGHT_ROOM),
// so it runs round one of them, or straight with too short a shaft for its arrowhead: the axis
// they face along and the room between them; else null.
export function crampedOf(figure, route) {
  const ends = boxesOf(figure, route),
    marked = route.edge.ends && (route.edge.ends.head !== 'none' || route.edge.ends.tail !== 'none');
  if (!ends || (route.points.length <= 2 && !marked)) return null;
  const a = figure.boxOf(ends.from),
    b = figure.boxOf(ends.to);
  const middle = (box, axis) => box[AXES[axis][0]] + box[AXES[axis][1]] / 2;
  const axis = Math.abs(middle(a, 'x') - middle(b, 'x')) >= Math.abs(middle(a, 'y') - middle(b, 'y')) ? 'x' : 'y',
    across = axis === 'x' ? 'y' : 'x';
  const shared = -between(a, b, across),
    room = between(a, b, axis);
  const least = route.points.length <= 2 ? ARROW_LEAST : STRAIGHT_ROOM;
  if (shared < 16 || room >= least || turnedAway(route, axis, middle(a, axis) < middle(b, axis))) return null;
  return { from: ends.from, to: ends.to, axis, room };
}

// What a cramped line wants widened: the gap between its two boxes, to STRAIGHT_ROOM. Null where
// no gap is there to widen.
function crampedWant(figure, route, gapOf) {
  const cramped = crampedOf(figure, route),
    shared = cramped && sharedContainer(cramped.from, cramped.to, figure.root);
  if (!shared || !opensAlong(shared.container, cramped.axis)) return null;
  const gap = gapOf(figure, shared.container, cramped.axis);
  if (gap.stuck) return null;
  const want = { ...cramped, ...shared, key: route.edge.key, label: `line ${route.edge.key}` };
  const room = roomBetween(figure, want);
  return { ...want, gap, room, lacks: Math.ceil(STRAIGHT_ROOM - room) };
}

// What a crowded label wants widened: the gap of the container its line's two boxes share, along
// the axis they lie apart on, by what the room between them lacks for the label; half a label
// more where the room looks enough (another label or line takes part of it). Null where no gap
// is there to widen.
function wantOf(figure, route, gapOf) {
  const ends = boxesOf(figure, route),
    shared = ends && sharedContainer(ends.from, ends.to, figure.root);
  if (!shared) return null;
  const { container } = shared;
  const axis = axesApart(figure.boxOf(ends.from), figure.boxOf(ends.to)).find(
    (each) => opensAlong(container, each) && !gapOf(figure, container, each).stuck,
  );
  if (!axis) return null;
  const want = { from: ends.from, to: ends.to, ...shared, axis, key: route.edge.key, label: route.edge.label };
  const room = roomBetween(figure, want),
    needs = axis === 'x' ? Math.ceil(route.label.w) + LABEL_CLEAR : Math.ceil(route.label.h) + UPRIGHT_CLEAR;
  const lacks = needs - room >= 1 ? Math.ceil(needs - room) : Math.ceil(needs / 2);
  return { ...want, gap: gapOf(figure, container, axis), room, lacks };
}

const crowdedOf = (routes) => routes.filter((route) => route.labelCrowded && route.label);

// The lines that want room: a crowded label, a line that runs round for want of a gap.
const wantersOf = (figure, routes) =>
  routes.filter((route) => (route.labelCrowded && route.label) || crampedOf(figure, route));

// The gaps the crowded labels and cramped lines want, each widened once: the gaps that changed.
function widenGaps(figure, routes, gapOf) {
  const crowded = crowdedOf(routes);
  // A line whose label wants room is widened for the label, which wants more.
  const wants = [
    ...crowded.map((route) => wantOf(figure, route, gapOf)),
    ...routes.filter((route) => !crowded.includes(route)).map((route) => crampedWant(figure, route, gapOf)),
  ].filter(Boolean);
  const wanted = (gap) => wants.filter((want) => want.gap === gap);
  return [...new Set(wants.map((want) => want.gap))].filter((gap) => gap.widen(figure, wanted(gap)));
}

// One note per widened gap: what it was, what it is now, and the labels it was widened for.
function gapNote(gap) {
  const now = gap.now(),
    to = /^[\d.]+px$/.test(now) ? `${Math.round(parseFloat(now))}px` : now,
    named = [...new Set(gap.labels.values())],
    lines = named.filter((label) => label.startsWith('line ')).map((label) => label.slice(5)),
    labels = named.filter((label) => !label.startsWith('line ')).map((label) => `"${label}"`);
  const what = `${gap.property.replace('-', ' ')} of ${nameOf(gap.container)}`,
    beside = gap.all.length - 1,
    also = beside ? ` (and of ${beside} in line with it)` : '';
  // Every gap of the container widens: what they add in all.
  const count = gap.count(),
    added = Math.round((parseFloat(now) - (parseFloat(gap.was) || 0)) * count),
    total = count > 1 && added > 0 ? ` (${count} gaps, ${added}px in all)` : '';
  // Across, what the row now takes, part by part.
  const row = gap.property === 'column-gap' ? rowOf(gap.container) : null,
    takes = row?.parts ? `; it now takes ${Math.round(row.needs + row.edges)}px (${rowWords(row)})` : '';
  return {
    rule: 'gap-widened',
    warn: true,
    gap: what,
    from: gap.was,
    to,
    note: `${what}${also} widened from ${gap.was} to ${to}${total}, for ${[
      ...(labels.length ? [`the label${labels.length > 1 ? 's' : ''} ${labels.join(', ')}`] : []),
      ...(lines.length ? [`a straight line ${lines.join(', ')}`] : []),
    ].join(' and ')}${takes}`,
  };
}

// A gap left as written because widening it, and with it every gap of its container, would make
// the figure wider: what it would add, and what to do instead.
function keptNote(gap) {
  const { by, count, over } = gap.pushed,
    what = `${gap.property.replace('-', ' ')} of ${nameOf(gap.container)}`,
    named = [...new Set(gap.labels.values())].map((label) =>
      label.startsWith('line ') ? `the line ${label.slice(5)}` : `the label "${label}"`,
    );
  return {
    rule: 'gap-kept',
    warn: true,
    gap: what,
    hint:
      `left as written: room for ${named.join(' and ')} would widen each of its ${count} gaps by ${by}px (${by * count}px in all) and push the figure ${Math.ceil(over)}px wider; ` +
      'make room in that one place (a margin on one of its boxes, a column of its own) or narrow what stands beside it',
  };
}

// What makes the page wider than written, read at the written width: the element that reaches
// furthest past its right edge (the outermost of those that reach as far), and of the rows that
// hold it (a grid's columns, a flex row's items), the one that overflows its own width the most,
// with its parts; else that element alone. The page is put back as it was.
function widestRow(root, written) {
  const now = root.style.width;
  root.style.width = `${written}px`;
  try {
    const edge = root.getBoundingClientRect().left + written - S.pad;
    let furthest = null,
      most = 0;
    for (const element of root.querySelectorAll('*')) {
      const rect = element.getBoundingClientRect(),
        reach = rect.right - edge;
      if (rect.width > 0 && rect.height > 0 && reach > 0 && (!furthest || reach > most + 0.5)) {
        furthest = element;
        most = reach;
      }
    }
    if (!furthest) return null;
    let row = null;
    for (let holder = furthest.parentElement; holder && holder !== root; holder = holder.parentElement) {
      const each = rowOf(holder),
        has = holder.getBoundingClientRect().width,
        over = each.parts ? each.needs + each.edges - has : 0;
      if (over > 0.5 && (!row || over > row.over)) row = { holder, over, has, ...each };
    }
    if (!row) {
      const { width } = furthest.getBoundingClientRect();
      return `${nameOf(furthest)}, ${Math.round(width)}px wide, reaches ${Math.ceil(most)}px past it`;
    }
    const across = Math.round(row.needs + row.edges);
    return `the widest row, ${nameOf(row.holder)}, takes ${across}px of the ${Math.round(row.has)}px it has (${rowWords(row)})`;
  } finally {
    root.style.width = now;
  }
}

function pageNote(written, root) {
  const now = widthOf(root),
    why = widestRow(root, written);
  return {
    rule: 'page-widened',
    warn: true,
    width: written,
    to: now,
    note: `page widened to ${now}px (the content is wider than width=${written})${why ? `: ${why}` : ''}`,
  };
}

// The gaps of the page, one for each container and axis asked for; a container in line with
// another shares its gap.
function gapsOf() {
  const gaps = [];
  const gapOf = (figure, container, axis) => {
    const same = (gap) => gap.property === AXES[axis][2] && gap.all.includes(container);
    if (!gaps.some(same)) gaps.push(new Gap(figure, container, axis));
    return gaps.find(same);
  };
  return { gaps, gapOf };
}

// The page laid out with the room it needs, and its lines routed: layOut() builds the figure of
// the page as it stands and gives its size, route(page) routes its lines, and slipsOf(page) names
// what is out of line or out of its box on a routed page. The notes say what was changed; they
// are the problems of the figure finally drawn, which may be read after this one.
export function layOutWithRoom(root, layOut, route, slipsOf) {
  const written = root.style.width,
    { gaps, gapOf } = gapsOf();
  const laidOut = () => {
    const page = layOutWide(root, layOut);
    return { ...page, routes: route(page) };
  };
  const slips = (page) => (page.slips ||= slipsOf(page));
  // The page with the gaps just widened: where the layout follows them, and nothing is out of
  // line that was not. Where something is, each gap is tried by itself, and refused if it is so
  // again; the page stays as it was without the gaps that failed.
  const widened = (page, changed) => {
    const width = root.style.width;
    let wider = layOutWide(root, layOut);
    const kept = changed.filter((gap) => gap.followed(wider.figure));
    if (kept.length < changed.length) root.style.width = width;
    if (!kept.length) return page;
    if (kept.length < changed.length) wider = layOutWide(root, layOut);
    const next = { ...wider, routes: route(wider) };
    // How much wider the figure grew (a page widened, or content further past its edge), where a
    // container widened all its gaps for one: then the gap is left as written.
    const over = Math.max(
        widthOf(root) - parseFloat(width),
        overhangOf(root, next.size) - Math.max(0, overhangOf(root, page.size)),
      ),
      pushes = over > 1 && kept.some((gap) => gap.count() > 1);
    if (!pushes && slips(next).every((slip) => slips(page).includes(slip))) return next;
    for (const gap of kept) gap.refuse();
    if (pushes && kept.length === 1) kept[0].pushed = { by: kept[0].by, count: kept[0].count(), over };
    root.style.width = width;
    if (kept.length === 1) return page;
    const again = (held, gap) => {
      gap.stuck = false;
      gap.restore(gap.after);
      return widened(held, [gap]);
    };
    return kept.reduce(again, page);
  };
  const stuck = () => gaps.filter((gap) => gap.stuck).length;
  let page = laidOut();
  for (let pass = 0; pass < GAP_PASSES && wantersOf(page.figure, page.routes).length; pass++) {
    const refused = stuck(),
      changed = widenGaps(page.figure, page.routes, gapOf);
    // No gap to widen; one that has just refused may leave its label another (the other axis).
    if (!changed.length && stuck() === refused) break;
    if (changed.length) page = widened(page, changed);
  }
  // A gap widened for labels that are crowded all the same gave them nothing: as written again.
  const crowded = new Set(wantersOf(page.figure, page.routes).map(({ edge }) => edge.key)),
    wide = gaps.filter((gap) => gap.labels.size && gap.now() !== gap.was),
    useless = wide.filter((gap) => [...gap.labels.keys()].every((key) => crowded.has(key)));
  if (useless.length) {
    for (const gap of useless) gap.restore(gap.written);
    root.style.width = written;
    page = laidOut();
  }
  const notes = [
    ...(widthOf(root) > parseFloat(written) ? [pageNote(parseFloat(written), root)] : []),
    ...wide.filter((gap) => !useless.includes(gap)).map(gapNote),
    ...gaps.filter((gap) => gap.pushed && gap.now() === gap.was).map(keptNote),
  ];
  return { ...page, notes };
}
