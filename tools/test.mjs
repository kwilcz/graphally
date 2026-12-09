#!/usr/bin/env node
// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// node tools/test.mjs [--keep]
// The suite. Renders every samples/*/diagram.html and docs/diagrams/*.html through the CLI,
// then small diagrams written here: the layout each SVG carries, connection sides, blocked,
// bad and dropped overrides, how far a layout moves when a box is added (a stable re-render
// against --recompute), shapes, script errors, routing, problems, connections as data, the
// viewer, utility classes and Tailwind's palette, figures on no ground, dates, sequences,
// dependencies, batches, icon packs on demand, brand fonts and icon sets, the skill's own
// examples, the entry skills beside it, and what surprised agents who drew with it (bars in
// Tailwind widths and rails among them; widths, bundles and labels reported with their numbers;
// labels on a field's edge, a page a pixel wider, what a figure holds).
// Works in a fresh folder under os.tmpdir(), removed at the end unless --keep, which prints
// its path. Exits 1 when a test fails. The tests live in tools/test/, one file per area; this
// file runs them in order: the samples and their layout first, then the rest a few at a time
// (TEST_JOBS), their lines printed in the order below.
import { finish, later, runQueue, test } from './test/harness.mjs';
import { layout, samples, stability } from './test/samples.mjs';
import { badSides, dropped, sides } from './test/sides.mjs';
import { pageShapes } from './test/page-shapes.mjs';
import {
  pageCssPaint,
  pageImages,
  pageInlineSvgPaint,
  pageNoGround,
  pageRepeatingGradient,
  pageText,
} from './test/page-paint.mjs';
import { pageTailwind, pageUtilities } from './test/page-utilities.mjs';
import { bundles, pageDrawingReach, pageRouting, pageScriptErrors } from './test/page-lines.mjs';
import { pageData, pageProblems } from './test/page-problems.mjs';
import { pageBeforeAndDates, pageDepend, pageMotion, pageSequence } from './test/page-time.mjs';
import { viewer } from './test/viewer.mjs';
import { batch, directoryPlugin, docExamples, iconPacks, packageAndApi, versionNumbers } from './test/package.mjs';
import { sourceEdits } from './test/source-edits.mjs';
import { canvas } from './test/canvas.mjs';
import { entrySkills } from './test/entry-skills.mjs';
import { frictionLines, frictionPage } from './test/friction.mjs';
import { frictionFigures, frictionMessages } from './test/friction-figures.mjs';
import { frictionValues } from './test/friction-values.mjs';
import {
  frictionBundleGap,
  frictionIconBaseline,
  frictionLabelRoom,
  frictionLineArrowDocs,
  frictionWidthNotes,
} from './test/friction-reports.mjs';
import { frictionFigureContents, frictionLabelEdges, frictionPixelNotes } from './test/friction-edges.mjs';
import {
  pageBrandFonts,
  pageIconSets,
  pageInfographicMarks,
  pageLineLabels,
  pageOwnColours,
  pageTextOverlap,
  pageThickLines,
} from './test/page-brand.mjs';

await test('samples', samples);
await test('layout', layout);

later('sides', sides);
later('bad-sides', badSides);
later('dropped', dropped);
later('stability', stability);
later('page-shapes', pageShapes);
later('page-drawing-reach', pageDrawingReach);
later('page-script-errors', pageScriptErrors);
later('page-routing', pageRouting);
later('bundles', bundles);
later('page-motion', pageMotion);
later('page-problems', pageProblems);
later('page-data', pageData);
later('source-edits', sourceEdits);
later('canvas', canvas);
later('page-css-paint', pageCssPaint);
later('page-images', pageImages);
later('page-brand-fonts', pageBrandFonts);
later('page-icon-sets', pageIconSets);
later('page-infographic-marks', pageInfographicMarks);
later('page-text-overlap', pageTextOverlap);
later('page-own-colours', pageOwnColours);
later('page-line-labels', pageLineLabels);
later('page-thick-lines', pageThickLines);
later('viewer', viewer);
later('page-utilities', pageUtilities);
later('page-tailwind', pageTailwind);
later('page-text', pageText);
later('page-inline-svg-paint', pageInlineSvgPaint);
later('page-repeating-gradient', pageRepeatingGradient);
later('page-no-ground', pageNoGround);
later('page-before-and-dates', pageBeforeAndDates);
later('page-sequence', pageSequence);
later('page-depend', pageDepend);
later('package', packageAndApi);
later('version', versionNumbers);
later('directory-plugin', directoryPlugin);
later('batch', batch);
later('icon-packs', iconPacks);
later('doc-examples', docExamples);
later('entry-skills', entrySkills);
later('friction-page', frictionPage);
later('friction-lines', frictionLines);
later('friction-figures', frictionFigures);
later('friction-messages', frictionMessages);
later('friction-values', frictionValues);
later('friction-width-notes', frictionWidthNotes);
later('friction-bundle-gap', frictionBundleGap);
later('friction-label-room', frictionLabelRoom);
later('friction-icon-baseline', frictionIconBaseline);
later('friction-line-arrow-docs', frictionLineArrowDocs);
later('friction-label-edges', frictionLabelEdges);
later('friction-pixel-notes', frictionPixelNotes);
later('friction-figure-contents', frictionFigureContents);

await runQueue();
finish();
