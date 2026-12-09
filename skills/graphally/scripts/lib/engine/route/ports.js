// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Ports: where a line leaves or enters a box. A port is a point on the box's edge (its boundary)
// and the grid point just outside it, where the search starts or ends.
import { CONTAINER_MARGIN } from './costs.js';
import { sharedSpan, sideMiddle } from './geometry.js';

// The grid index of a coordinate: exact at half-pixel precision, else the nearest line.
function snap(indexOf, values, value) {
  const rounded = Math.round(value * 2) / 2;
  if (indexOf.has(rounded)) return indexOf.get(rounded);
  let best = 0;
  for (let i = 1; i < values.length; i++) {
    if (Math.abs(values[i] - value) < Math.abs(values[best] - value)) best = i;
  }
  return best;
}

// Every grid point between a port and its box's clearance is free (nothing thin stands in between).
function clearTo(grid, side, i, j, edge) {
  const horizontal = side % 2 === 0,
    step = side === 0 || side === 1 ? -1 : 1;
  for (let at = horizontal ? i : j; ; at += step) {
    const value = horizontal ? grid.xs[at] : grid.ys[at];
    if (value === undefined || (step < 0 ? value <= edge : value >= edge)) return true;
    if (!grid.freePoint[(horizontal ? j : at) * grid.nx + (horizontal ? at : i)]) return false;
  }
}

// The point on a box's side at a coordinate along it, and the point a standoff out from it.
function sidePoints(rect, side, coord, standoff) {
  const boundaryX = side === 0 ? rect.x + rect.w : side === 2 ? rect.x : coord;
  const boundaryY = side === 1 ? rect.y + rect.h : side === 3 ? rect.y : coord;
  const outX = side === 0 ? boundaryX + standoff : side === 2 ? boundaryX - standoff : boundaryX;
  const outY = side === 1 ? boundaryY + standoff : side === 3 ? boundaryY - standoff : boundaryY;
  return { boundaryX, boundaryY, outX, outY };
}

// A port a standoff out: its grid point must be free, and so must the way back to the box's
// clearance (inside it, every point is blocked by the box itself).
function portAtStandoff(rect, side, coord, grid, near, standoff) {
  const { boundaryX, boundaryY, outX, outY } = sidePoints(rect, side, coord, standoff);
  const i = snap(grid.indexOfX, grid.xs, outX),
    j = snap(grid.indexOfY, grid.ys, outY);
  const edge = (side % 2 === 0 ? boundaryX : boundaryY) + (side === 0 || side === 1 ? near : -near);
  if (!grid.freePoint[j * grid.nx + i] || (standoff !== near && !clearTo(grid, side, i, j, edge))) return null;
  // The first segment stays perpendicular: the snapped grid point defines the port.
  const along = side % 2 === 0 ? grid.ys[j] : grid.xs[i];
  const boundary = side % 2 === 0 ? { x: boundaryX, y: along } : { x: along, y: boundaryY };
  return { i, j, side, coord: along, boundary, dir: side, standoff };
}

// The port of an end on a side, at a coordinate along it. With the page's small clearance the
// port sits a full end length out (grid.endLength) when the way there is free, so the line runs
// that far before it may turn; else at the clearance. longer: a first choice further out (a
// bundle's marked end, so its trunk turns away from the box). Null when no standoff is free.
// most: the furthest out a port may sit (halfway to a box it faces, facingRoom).
export function portAt(end, side, coord, grid, clearance, longer = 0, most = Infinity) {
  // A waypoint carries no arrowhead: the line may turn right beside it (beside the mark drawn on
  // it), so the turn stays where the author left room, not an end length out; further out only
  // where that point is taken (a waypoint in text).
  const close = end.rect.virtual && portAtStandoff(end.rect, side, coord, grid, 2, 2);
  if (close) return close;
  const near = end.isGroup ? CONTAINER_MARGIN : clearance;
  const standoffs = [...new Set([longer, grid.endLength, near])]
    .filter((out) => out >= near && (out <= most || out === near))
    .sort((a, b) => b - a);
  for (const standoff of standoffs) {
    const port = portAtStandoff(end.rect, side, coord, grid, near, standoff);
    if (port) return port;
  }
  return null;
}

// The ports on one side: its middle; facing the other box, the middle of the stretch they share;
// and where the middle is blocked, the first free point further along. A circle or diamond has
// the middle only.
function portsOnSide(end, side, shared, grid, clearance, most) {
  const { rect } = end,
    upright = side % 2 === 0,
    at = (coord) => portAt(end, side, coord, grid, clearance, 0, most);
  const middle = at(sideMiddle(rect, side));
  if (rect.round) return [middle];
  const facing = shared ? [at(shared.mid)] : [];
  if (middle) return [middle, ...facing];
  for (const fraction of [0.25, 0.75, 0.15, 0.85]) {
    const port = at(upright ? rect.y + rect.h * fraction : rect.x + rect.w * fraction);
    if (port) return [middle, ...facing, port];
  }
  return [middle, ...facing];
}

// The ports an end may use, on all four sides. A bare waypoint (a point, with no mark on it) is
// faced as if 16px wide, so a side across from it offers a port right opposite.
export function portsOf(connection, which, grid, clearance) {
  const end = connection[which],
    { rect } = end;
  const other = connection[which === 'source' ? 'target' : 'source'].rect;
  const span = (start, length) => (other.virtual && length < 16 ? [start + length / 2 - 8, 16] : [start, length]);
  const acrossY = sharedSpan(rect.y, rect.h, ...span(other.y, other.h));
  const acrossX = sharedSpan(rect.x, rect.w, ...span(other.x, other.w));
  return [0, 1, 2, 3]
    .flatMap((side) =>
      portsOnSide(
        end,
        side,
        side % 2 === 0 ? acrossY : acrossX,
        grid,
        clearance,
        facingRoom(connection, which, side, grid),
      ),
    )
    .filter(Boolean);
}

// How far out a port on a side may sit: halfway to the other end's box where that box lies
// beyond the side across a gap narrower than two end lengths, so the two ports do not pass each
// other and the line runs straight across rather than overshooting and turning back.
export function facingRoom(connection, which, side, grid) {
  const { rect } = connection[which],
    other = connection[which === 'source' ? 'target' : 'source'].rect;
  if (rect.virtual || other.virtual) return Infinity;
  const gap = [
    other.x - rect.x - rect.w,
    other.y - rect.y - rect.h,
    rect.x - other.x - other.w,
    rect.y - other.y - other.h,
  ][side];
  return gap > 0 && gap < 2 * grid.endLength ? gap / 2 : Infinity;
}
