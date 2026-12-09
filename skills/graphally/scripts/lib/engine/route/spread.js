// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// After the first pass, each line's ports are fixed: lines that share a side spread along it.
import { listAt } from '../shared/maps.js';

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

// The middle of a side.
const middleOf = (rect, side) => (side % 2 === 0 ? rect.y + rect.h / 2 : rect.x + rect.w / 2);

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
  const lo = free.length ? free[0] - 6 : origin,
    hi = free.length ? free.at(-1) + 6 : origin + along;
  const facing = facingCoords(router, { id, side, list }, connections, lo, hi);
  list.forEach((user, order) => {
    const coord = facing ? facing[order] : lo + ((hi - lo) * (order + 1)) / (list.length + 1);
    fixed[user.index][user.which] = { side, coord: alone(router, { id, side, list }, connections, coord) };
  });
}

// A line alone on a side whose free stretch is cut short at one end (a caption beside a corner),
// to a box lined up with this one, still meets it at its middle where that is free: the middle of
// the stretch would draw it off the centres of two boxes the author has lined up (off-centre).
function alone(router, { id, side, list }, connections, coord) {
  const middle = middleOf(router.rectOf(id), side);
  if (list.length !== 1 || Math.abs(coord - middle) <= 1 || !router.sideFree(id, side, middle)) return coord;
  const [{ index, which }] = list,
    other = router.rectOf(connections[index][which === 'source' ? 'target' : 'source'].id);
  return Math.abs(middleOf(other, side) - middle) < 3 ? middle : coord;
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

// A side this many times longer than the one it faces (a pool's bar over a task) has no middle
// for a line to meet: the line meets the short side's middle instead. A side shorter than POINT
// (a port, a point a line lands on) is met where it stands either way.
const BAR = 4;
const POINT = 8;

// Where a line between two facing sides can run straight, clear of both sides' corners: for two
// lone ends, the point nearest the middle of their ports, or the short side's port where the other
// is a bar; for one lone end, the port of the other end, which other lines share (a bundle meets
// its box at one point) and so stays. Null for none.
function straightAt(router, connection, ends, alone) {
  const { source, target } = ends;
  const [sourceLo, sourceHi] = straightStretch(router, connection.source.id, source.side);
  const [targetLo, targetHi] = straightStretch(router, connection.target.id, target.side);
  const lo = Math.max(sourceLo, targetLo),
    hi = Math.min(sourceHi, targetHi);
  if (lo > hi) return null;
  if (alone.source && alone.target) {
    const lengthOf = (id, side) => (side % 2 === 0 ? router.rectOf(id).h : router.rectOf(id).w);
    const sourceLength = lengthOf(connection.source.id, source.side),
      targetLength = lengthOf(connection.target.id, target.side);
    const shortOf = (length, other) => length >= POINT && other >= BAR * length;
    const at = shortOf(targetLength, sourceLength)
      ? target.coord
      : shortOf(sourceLength, targetLength)
        ? source.coord
        : (source.coord + target.coord) / 2;
    return Math.min(hi, Math.max(lo, at));
  }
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
  const coord = straightAt(router, connection, ends, alone);
  if (coord === null) return;
  if (!router.sideFree(connection.source.id, source.side, coord)) return;
  if (!router.sideFree(connection.target.id, target.side, coord)) return;
  source.coord = coord;
  target.coord = coord;
}

// The lines that alone share two facing sides of two boxes (a request and its reply), when every
// line on either side runs to the other: each side spreads them along its own length, so where the
// two boxes differ in width every line would step a few pixels. In the order they meet the sides,
// or null when they do not meet both in one order.
function pairedLines(connections, fixed, users, index) {
  const connection = connections[index],
    { source, target } = fixed[index];
  if (!source || !target || (source.side + 2) % 4 !== target.side) return null;
  const here = users.get(`${connection.source.id}|${source.side}`).list,
    there = users.get(`${connection.target.id}|${target.side}`).list;
  if (here.length < 2 || here.length !== there.length) return null;
  const otherEnd = ({ index: each, which }) => {
    const other = which === 'source' ? 'target' : 'source';
    return { id: connections[each][other].id, side: fixed[each][other]?.side };
  };
  const between = here.every((user) => {
    const end = otherEnd(user);
    return end.id === connection.target.id && end.side === target.side && !connections[user.index].bundle;
  });
  if (!between || there.some((user) => !here.some((each) => each.index === user.index))) return null;
  const coordAt = (user, end) => fixed[user.index][end === 'here' ? user.which : otherOf(user.which)].coord;
  const ordered = [...here].sort((a, b) => coordAt(a, 'here') - coordAt(b, 'here'));
  const across = ordered.map((user) => coordAt(user, 'there'));
  return across.every((coord, k) => k === 0 || coord > across[k - 1]) ? ordered : null;
}

const otherOf = (which) => (which === 'source' ? 'target' : 'source');

// Such lines share out the stretch both sides have instead, in their order, and run straight;
// where it is too short for them, or a place on either side is blocked, they keep their ports.
function straightenPaired(router, connections, fixed, users) {
  const done = new Set();
  connections.forEach((connection, index) => {
    if (done.has(index)) return;
    const lines = pairedLines(connections, fixed, users, index);
    if (!lines) return;
    lines.forEach((user) => done.add(user.index));
    const { source, target } = fixed[index];
    if (router.geometry.nodes.get(connection.source.id)?.round) return;
    if (router.geometry.nodes.get(connection.target.id)?.round) return;
    const [sourceLo, sourceHi] = straightStretch(router, connection.source.id, source.side);
    const [targetLo, targetHi] = straightStretch(router, connection.target.id, target.side);
    const lo = Math.max(sourceLo, targetLo),
      hi = Math.min(sourceHi, targetHi);
    const coords = lines.map((user, k) => lo + ((hi - lo) * (k + 1)) / (lines.length + 1));
    if (hi <= lo || (coords.length > 1 && coords[1] - coords[0] < FACING_GAP)) return;
    const free = coords.every(
      (coord) =>
        router.sideFree(connection.source.id, source.side, coord) &&
        router.sideFree(connection.target.id, target.side, coord),
    );
    if (!free) return;
    lines.forEach((user, k) => {
      fixed[user.index].source.coord = coords[k];
      fixed[user.index].target.coord = coords[k];
    });
  });
}

// Each connection's fixed ports, { source, target } of { side, coord }, from the first pass.
export function spreadPorts(router, connections, paths) {
  const users = sideUsers(connections, paths),
    fixed = connections.map(() => ({}));
  for (const sideUse of users.values()) spreadSide(router, sideUse, connections, fixed);
  connections.forEach((connection, index) => straighten(router, connection, fixed[index], users));
  straightenPaired(router, connections, fixed, users);
  return fixed;
}
