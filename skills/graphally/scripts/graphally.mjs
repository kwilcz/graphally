#!/usr/bin/env node
// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// graphally render <file.html>... [--png | --png2x] [--dark | --themes] [--frames ms,ms] [--inline] [--out dir] [--json] [--recompute] [--viewer] [--boxes] [--jobs n]
//
// Writes <name>.svg next to the source (or in --out). Prints one short line per
// diagram, then one line per problem. --png also writes a PNG of the figure at its size (--png2x
// at twice it); --dark draws the dark theme, --themes writes both (<name>.svg and
// <name>-dark.svg); --frames 600,1800 writes the moving figure as it stands at those times
// (<name>-600ms.png). --boxes prints every element with an id (x, y, width, height) and the two
// ends of every line. The layout of the earlier renders is reused unless --recompute is given.
// The source is read, never written, unless --viewer asks for the viewer header to be added to
// it, so it opens in any browser. Several files
// render in one browser, --jobs at a time (by default one fewer than the processors, at most
// four), and print in the order given. The work is render() in lib/api.mjs; this reads the flags.
import { render } from './lib/api.mjs';

const USAGE =
  'usage: node graphally.mjs render <file.html>... [--png | --png2x] [--dark | --themes]' +
  ' [--frames ms,ms] [--inline] [--out dir] [--json] [--recompute] [--viewer] [--boxes] [--jobs n]';
const argv = process.argv.slice(2);
if (argv[0] === 'render') argv.shift();
const flag = (f) => argv.includes(f);
const opt = (f) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : null);
const VALUED = ['--out', '--jobs', '--frames'];
const files = argv.filter((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
const frames = opt('--frames')
  ? opt('--frames')
      .split(',')
      .map(Number)
      .filter((ms) => Number.isFinite(ms) && ms >= 0)
  : [];
if (!files.length) {
  console.error(USAGE);
  process.exit(2);
}
try {
  const r = await render(files, {
    out: opt('--out'),
    png: flag('--png'),
    png1x: flag('--png1x'),
    png2x: flag('--png2x'),
    dark: flag('--dark'),
    themes: flag('--themes'),
    inline: flag('--inline'),
    json: flag('--json'),
    recompute: flag('--recompute'),
    // --no-viewer, the default since 3.1, is still accepted.
    viewer: flag('--viewer'),
    boxes: flag('--boxes'),
    jobs: opt('--jobs'),
    debug: flag('--debug'),
    frames,
    log: (line) => console.log(line),
  });
  process.exitCode = r.exitCode;
} catch (e) {
  console.log(`error: ${e.message}`);
  process.exit(e.exitCode ?? 1);
}
