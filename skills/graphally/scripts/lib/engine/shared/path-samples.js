// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A path's data as points along it, curves sampled: for testing a drawn line against boxes, and
// for laying a line of changing width along its course.

// The points along a path's data, curves sampled, so its runs can be tested against boxes.
export function samplesOf(path) {
  const numbers = command => command.slice(1).trim().split(/[\s,]+/).map(Number);
  const points = [];
  let at = null;
  for (const command of path.match(/[MLQCAZ][^MLQCAZ]*/gi) || []) {
    const kind = command[0].toUpperCase(), n = numbers(command);
    if (kind === 'M' || kind === 'L') at = { x: n[0], y: n[1] };
    else if (kind === 'Q' && at) {
      const [cx, cy, x, y] = n, from = at;
      for (let t = 0.125; t <= 1.0001; t += 0.125) {
        const u = 1 - t;
        points.push({ x: u * u * from.x + 2 * u * t * cx + t * t * x, y: u * u * from.y + 2 * u * t * cy + t * t * y });
      }
      at = { x, y };
      continue;
    } else if (kind === 'C' && at) {
      const [ax, ay, bx, by, x, y] = n, from = at;
      for (let t = 0.0625; t <= 1.0001; t += 0.0625) {
        const u = 1 - t;
        points.push({
          x: u ** 3 * from.x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * x,
          y: u ** 3 * from.y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * y,
        });
      }
      at = { x, y };
      continue;
    } else if (kind === 'A') at = { x: n[5], y: n[6] };
    else continue;
    if (at && Number.isFinite(at.x) && Number.isFinite(at.y)) points.push(at);
  }
  return points.filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
}

