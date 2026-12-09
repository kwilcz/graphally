// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The laid-out page becomes the figure, stage by stage. The order is the figure's: each stage
// reads what the ones before it left, and the problems come out in this order.
import { createScriptApi, runDrawingScripts } from '../script/script-api.js';
import { createGeometry } from '../script/geometry.js';
import { addConnectionsData } from '../script/connections-data.js';
import { walkPage } from '../walk/walk.js';
import { routeConnections, exposeRoutes } from '../connect/connectors.js';
import { trunksOf } from '../connect/buses.js';
import { checkCutText, checkLines } from '../checks/lines.js';
import { checkFlows } from '../checks/flows.js';
import { checkBoxes, checkPageWidth, checkZeroSize } from '../checks/boxes.js';
import { checkTakenClasses } from '../checks/taken-classes.js';
import { checkTextSize } from '../checks/text-size.js';
import { checkAlignment, linesOutOfLine } from '../checks/alignment.js';
import { checkLoneItems } from '../checks/lone.js';
import { checkDrawn } from '../checks/drawn.js';
import { createFigure, measurePage } from './figure.js';
import { resolvePageIcons } from './page-icons.js';
import { lineUpFigures, linksOf } from './line-up.js';
import { pageSize } from './page-size.js';
import { createMarkers } from './markers.js';
import { stepTimes } from './motion.js';
import { drawRoutes } from './draw-routes.js';
import { drawMarks } from './draw-marks.js';
import { assembleSvg } from './assemble.js';
import { layOutWithRoom } from './room.js';
import { addCssAnimations } from './css-animation.js';

// The page as it is laid out now, read into a figure of its own: laid out again (room.js), the
// page is read afresh, and only the last reading's problems are the figure's. What a reading
// finds is its figure's (the icons' symbols, an unknown icon).
function layOut(setup) {
  const figure = createFigure({ ...setup, problems: [...setup.problems] });
  addCssAnimations(figure, setup.animations);
  checkTakenClasses(figure);
  // Icon sizes change the layout, so the page is measured after them.
  resolvePageIcons(figure);
  // Figures in a row line up on their icons (line-up.js), which changes the layout too.
  lineUpFigures(figure.root, linksOf(figure.root, setup.connections));
  measurePage(figure);
  // The script runs on the measured page: its connections and drawings, then those given as data.
  const geometry = createGeometry(figure),
    api = createScriptApi(figure, geometry);
  runDrawingScripts(figure, api, setup.scripts);
  addConnectionsData(figure, api, geometry, setup.connections);
  // The lines connections end on, drawn in their colour and from branch to branch (buses.js).
  figure.trunks = trunksOf(figure, figure.edges);
  walkPage(figure);
  return { figure, size: pageSize(figure) };
}

// What a routed page has out of line (two connected items, checks/alignment.js) or out of the
// box that holds it (checks/boxes.js), each named without its measure: a gap is widened for a
// label (room.js) only where the wider page has no more of these.
function slipsOf({ figure, routes }) {
  const found = { ...figure, problems: [] };
  checkBoxes(found);
  const named = found.problems.map(({ hint, by, ...fields }) => JSON.stringify(fields));
  return [...linesOutOfLine(figure, routes).map((line) => `out of line: ${line}`), ...named];
}

export function buildFigure(setup) {
  const route = (page) => routeConnections(page.figure, page.size);
  const { figure, size, routes, notes } = layOutWithRoom(setup.root, () => layOut(setup), route, slipsOf);
  figure.problems.push(...notes);
  checkLines(figure, routes);
  checkDrawn(figure);
  checkAlignment(figure, routes);
  checkPageWidth(figure, size);
  checkCutText(figure, routes, size);
  checkFlows(figure);
  checkLoneItems(figure);
  checkTextSize(figure, size);
  if (figure.options.debug) exposeRoutes(routes);
  const markers = createMarkers(figure.id),
    steps = stepTimes(figure.steps);
  const lines = drawRoutes(figure, routes, markers, steps);
  const marks = drawMarks(figure, markers);
  checkBoxes(figure);
  checkZeroSize(figure);
  return assembleSvg(figure, { routes, lines, marks, markers, steps, size });
}
