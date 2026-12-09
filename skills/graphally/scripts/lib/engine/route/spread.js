// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// After the first pass, each line's ports are fixed: lines that share a side spread along it.
import { listAt } from '../shared/maps.js';
import { sideMiddle } from './geometry.js';

// The lines on each side of each box, and how each leaves it: walk away from the port until the
// path leaves the port's line by more than a step of the grid (a few pixels' wobble is not a
// turn). That gives the way it turns along the side (sense: -1 towards the side's start, 1
// towards its end, 0 straight on). How far out it will turn is read from where its other end
// lies (reach): the first pass's turns move when the lines are routed again.
const WOBBLE = 6;

function sideUsers(connections, paths) {
  const users = new Map();
  connections.forEach((connection, index) => {
    const path = paths[index];
    if (!path) return;
    for (const [which, side] of [
      ['source', path.startSide],
      ['target', path.goalSide],
    ]) {
      const points = which === 'source' ? path.points : [...path.points].reverse();
      const axis = side % 2 === 0 ? 'y' : 'x',
        across = axis === 'y' ? 'x' : 'y',
        base = points[0][axis];
      const at = points.findIndex((point) => Math.abs(point[axis] - base) > WOBBLE);
      const sense = at > 0 ? Math.sign(points[at][axis] - base) : 0;
      const reach = Math.abs(points.at(-1)[across] - points[0][across]);
      const id = connection[which].id;
      const entry = users.get(`${id}|${side}`) || { id, side, list: [] };
      users.set(`${id}|${side}`, entry);
      entry.list.push({ index, which, sense, reach, far: points.at(-1)[axis] });
    }
  });
  return users;
}

// The order of the lines along a side, so that they do not cross: those turning towards its
// start first, then those running straight on, then those turning towards its end. Of two that
// turn the same way, the one ending nearer the box turns nearer it, so it takes the place further
// that way and its short run out passes outside the other's (nested, like the bends of a cable
// bundle).
function byLeaving(a, b) {
  if (a.sense !== b.sense) return a.sense - b.sense;
  if (a.sense < 0) return a.reach - b.reach || a.far - b.far;
  if (a.sense > 0) return b.reach - a.reach || a.far - b.far;
  return a.far - b.far;
}

// The middle of a side (a figure's sides at its icon).
const middleOf = sideMiddle;

// The least room between two lines that meet a side straight across from their other ends.
const FACING_GAP = 16;

// Where a line meets a side to run straight across to its other end: the other end's middle
// along the side, when that end lies across from it. Null when it does not.
function facingAt(router, id, side, other) {
  const rect = router.rectOf(id),
    far = router.rectOf(other);
  const across =
    side === 0
      ? far.x >= rect.x + rect.w
      : side === 1
        ? far.y >= rect.y + rect.h
        : side === 2
          ? far.x + far.w <= rect.x
          : far.y + far.h <= rect.y;
  if (!across) return null;
  return side % 2 === 0 ? far.y + far.h / 2 : far.x + far.w / 2;
}

// Lines that share a side and face their other end across it meet it straight across from that
// end (message flows into a wide pool, a bus fanning out to a column): each such point is kept,
// and the lines that cannot run straight spread evenly between those points. Null when no line
// can run straight, when two would run straight too close together (two lines between the same
// boxes split the side evenly), or when any two lines would come closer than that: the even
// split then leaves them more room.
function facingCoords(router, { id, side, list }, connections, lo, hi) {
  const otherOf = (user) => connections[user.index][user.which === 'source' ? 'target' : 'source'].id;
  let last = -Infinity,
    clash = false;
  const coords = list.map((user) => {
    const coord = facingAt(router, id, side, otherOf(user));
    if (coord === null || coord < lo + 6 || coord > hi - 6 || !router.sideFree(id, side, coord)) return null;
    if (coord - last < FACING_GAP) clash = true;
    last = coord;
    return coord;
  });
  if (list.length < 2 || clash || coords.every((coord) => coord === null)) return null;
  for (let start = 0; start < coords.length;) {
    if (coords[start] !== null) {
      start++;
      continue;
    }
    let end = start;
    while (end < coords.length && coords[end] === null) end++;
    const from = start === 0 ? lo : coords[start - 1],
      to = end === coords.length ? hi : coords[end];
    for (let k = start; k < end; k++) coords[k] = from + ((to - from) * (k - start + 1)) / (end - start + 1);
    start = end;
  }
  return coords.every((coord, k) => k === 0 || coord - coords[k - 1] >= FACING_GAP) ? coords : null;
}

// Lines that share a side split it evenly: one at the middle, two at a third and two thirds,
// n at k/(n+1) of its free stretch, in the order they leave it, unless some can meet it straight
// across from their other ends. A bundle meets its shared box at one point, and a circle or diamond
// is met at its points.
function spreadSide(router, { id, side, list }, connections, fixed) {
  const rect = router.rectOf(id);
  const bundles = new Set(list.map((user) => connections[user.index].bundle));
  const oneBundle = list.length > 1 && bundles.size === 1 && !bundles.has(0);
  if (oneBundle || router.geometry.nodes.get(id)?.round) {
    for (const user of list) fixed[user.index][user.which] = { side, coord: middleOf(rect, side) };
    return;
  }
  list.sort(byLeaving);
  const along = side % 2 === 0 ? rect.h : rect.w,
    origin = side % 2 === 0 ? rect.y : rect.x;
  const free = [];
  for (let at = origin + 6; at <= origin + along - 6; at += 2) {
    if (router.sideFree(id, side, at)) free.push(at);
  }
  let lo = free.length ? free[0] - 6 : origin,
    hi = free.length ? free.at(-1) + 6 : origin + along;
  // One line meets a figure's left or right side at its icon's middle; more share out the side.
  if (list.length === 1 && side % 2 === 0 && rect.iconY != null && rect.iconY > lo && rect.iconY < hi) {
    const half = Math.min(rect.iconY - lo, hi - rect.iconY);
    [lo, hi] = [rect.iconY - half, rect.iconY + half];
  }
  const facing = facingCoords(router, { id, side, list }, connections, lo, hi);
  list.forEach((user, order) => {
    const coord = facing ? facing[order] : lo + ((hi - lo) * (order + 1)) / (list.length + 1);
    fixed[user.index][user.which] = { side, coord };
  });
}

// Where a straight line may meet a side: clear of its corners by a tenth of its length, at most
// 32px (a tall card is met anywhere a line runs past it); a circle or diamond only at its point.
function straightStretch(router, id, side) {
  const rect = router.rectOf(id),
    upright = side % 2 === 0;
  const origin = upright ? rect.y : rect.x,
    length = upright ? rect.h : rect.w;
  if (router.geometry.nodes.get(id)?.round) return [origin + length / 2, origin + length / 2];
  const inset = Math.min(length * 0.1, 32);
  return [origin + inset, origin + length - inset];
}

// The icon line of a figure at one end that a line also leaves or enters on its other side: a
// line through a figure runs level with it, at its icon. The source's first, so that a row of
// figures keeps the level it starts with; null when neither end is such a figure.
function throughIcon(router, connection, ends, users) {
  for (const which of ['source', 'target']) {
    const id = connection[which].id,
      side = ends[which].side;
    const iconY = side % 2 === 0 ? router.rectOf(id)?.iconY : null;
    if (iconY != null && users.get(`${id}|${(side + 2) % 4}`)?.list.length) return iconY;
  }
  return null;
}

// Where a line between two facing sides can run straight, clear of both sides' corners: for two
// lone ends, the icon line of a figure the line passes through (throughIcon), else the point
// nearest the middle of their ports; for one lone end, the port of the other end, which other
// lines share (a bundle meets its box at one point) and so stays. Null for none.
function straightAt(router, connection, ends, alone, users) {
  const { source, target } = ends;
  const [sourceLo, sourceHi] = straightStretch(router, connection.source.id, source.side);
  const [targetLo, targetHi] = straightStretch(router, connection.target.id, target.side);
  const lo = Math.max(sourceLo, targetLo),
    hi = Math.min(sourceHi, targetHi);
  if (lo > hi) return null;
  const iconY = alone.source && alone.target ? throughIcon(router, connection, ends, users) : null;
  if (iconY != null && iconY >= lo && iconY <= hi) return iconY;
  if (alone.source && alone.target) return Math.min(hi, Math.max(lo, (source.coord + target.coord) / 2));
  const shared = alone.source ? target.coord : source.coord;
  return shared >= lo && shared <= hi ? shared : null;
}

// One exception: a line alone on a side, facing its other end, runs straight where it can, so it
// takes no step a pixel or two high. Without room for that it keeps its port and takes the step.
function straighten(router, connection, ends, users) {
  const { source, target } = ends;
  if (!source || !target || (source.side + 2) % 4 !== target.side) return;
  const isAlone = (end, which) => users.get(`${connection[which].id}|${end.side}`).list.length === 1;
  const alone = { source: isAlone(source, 'source'), target: isAlone(target, 'target') };
  if (!alone.source && !alone.target) return;
  const coord = straightAt(router, connection, ends, alone, users);
  if (coord === null) return;
  if (!router.sideFree(connection.source.id, source.side, coord)) return;
  if (!router.sideFree(connection.target.id, target.side, coord)) return;
  source.coord = coord;
  target.coord = coord;
}

// Each connection's fixed ports, { source, target } of { side, coord }, from the first pass.
export function spreadPorts(router, connections, paths) {
  const users = sideUsers(connections, paths),
    fixed = connections.map(() => ({}));
  for (const sideUse of users.values()) spreadSide(router, sideUse, connections, fixed);
  connections.forEach((connection, index) => straighten(router, connection, fixed[index], users));
  return fixed;
}
