// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// A path's data as points along it, curves sampled: for testing a drawn line against boxes, and
// for laying a line of changing width along its course.

// The points along a path's data, curves sampled, so its runs can be tested against boxes.
export function samplesOf(path) {
  const numbers = (command) =>
    command
      .slice(1)
      .trim()
      .split(/[\s,]+/)
      .map(Number);
  const points = [];
  let at = null;
  for (const command of path.match(/[MLQCAZ][^MLQCAZ]*/gi) || []) {
    const kind = command[0].toUpperCase(),
      n = numbers(command);
    if (kind === 'M' || kind === 'L') at = { x: n[0], y: n[1] };
    else if (kind === 'Q' && at) {
      const [cx, cy, x, y] = n,
        from = at;
      for (let t = 0.125; t <= 1.0001; t += 0.125) {
        const u = 1 - t;
        points.push({ x: u * u * from.x + 2 * u * t * cx + t * t * x, y: u * u * from.y + 2 * u * t * cy + t * t * y });
      }
      at = { x, y };
      continue;
    } else if (kind === 'C' && at) {
      const [ax, ay, bx, by, x, y] = n,
        from = at;
      for (let t = 0.0625; t <= 1.0001; t += 0.0625) {
        const u = 1 - t;
        points.push({
          x: u ** 3 * from.x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * x,
          y: u ** 3 * from.y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * y,
        });
      }
      at = { x, y };
      continue;
    } else if (kind === 'A' && at) {
      const end = { x: n[5], y: n[6] };
      points.push(...arcSamples(at, n, end));
      at = end;
      continue;
    } else if (kind === 'A') at = { x: n[5], y: n[6] };
    else continue;
    if (at && Number.isFinite(at.x) && Number.isFinite(at.y)) points.push(at);
  }
  return points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
}

// Points along an SVG arc from `from` to `end`, from its radii, rotation and flags (the SVG
// spec's endpoint-to-centre conversion, F.6.5), so a ring is tested along its curve, not its chord.
function arcSamples(from, [rx0, ry0, rotation, large, sweep], end) {
  let rx = Math.abs(rx0),
    ry = Math.abs(ry0);
  if (!rx || !ry || (from.x === end.x && from.y === end.y)) return [end];
  const phi = ((rotation || 0) * Math.PI) / 180,
    cos = Math.cos(phi),
    sin = Math.sin(phi);
  const dx = (from.x - end.x) / 2,
    dy = (from.y - end.y) / 2;
  const x1 = cos * dx + sin * dy,
    y1 = -sin * dx + cos * dy;
  const scale = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (scale > 1) {
    rx *= Math.sqrt(scale);
    ry *= Math.sqrt(scale);
  }
  const sign = (large ? 1 : 0) === (sweep ? 1 : 0) ? -1 : 1;
  const numerator = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const factor = sign * Math.sqrt(Math.max(0, numerator / (rx * rx * y1 * y1 + ry * ry * x1 * x1)));
  const cx1 = (factor * rx * y1) / ry,
    cy1 = (-factor * ry * x1) / rx;
  const cx = cos * cx1 - sin * cy1 + (from.x + end.x) / 2,
    cy = sin * cx1 + cos * cy1 + (from.y + end.y) / 2;
  const angle = (ux, uy) => Math.atan2(uy, ux);
  const start = angle((x1 - cx1) / rx, (y1 - cy1) / ry);
  let delta = angle((-x1 - cx1) / rx, (-y1 - cy1) / ry) - start;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  const steps = Math.max(2, Math.ceil(Math.abs(delta) / (Math.PI / 24)));
  return Array.from({ length: steps }, (_, index) => {
    const t = start + (delta * (index + 1)) / steps,
      ex = rx * Math.cos(t),
      ey = ry * Math.sin(t);
    return { x: cos * ex - sin * ey + cx, y: sin * ex + cos * ey + cy };
  });
}
