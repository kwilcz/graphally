// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// What a shape holds is laid out as in a plain box. A shape centres its content (a grid that
// places its items in the middle, shape-css.js), which in CSS shrinks every child to its content:
// a full-width bar, a block of no width of its own, would be 0px wide. So a child that fills the
// width in a plain box (a block with no width of its own: a <p>, a bar) is stretched across the
// shape, and the rest (text, an icon, an inline badge, a block of a set width) stays centred.
const BLOCK = /^(block|flex|grid|table|list-item|flow-root)$/;
const PLAIN_BOX = [
  ['display', 'block'],
  ['justify-items', 'normal'],
];

// The shape's children that fill its width in a plain box, read with the shape laid out as one.
function fillingChildren(shape) {
  const children = [...shape.children].filter((child) => {
    const style = getComputedStyle(child);
    return style.justifySelf === 'auto' && /^(static|relative)$/.test(style.position) && style.display !== 'none';
  });
  if (!children.length) return [];
  const own = PLAIN_BOX.map(([name]) => [
    name,
    shape.style.getPropertyValue(name),
    shape.style.getPropertyPriority(name),
  ]);
  for (const [name, value] of PLAIN_BOX) shape.style.setProperty(name, value, 'important');
  const style = getComputedStyle(shape),
    inner =
      shape.getBoundingClientRect().width -
      ['Left', 'Right'].reduce(
        (sum, side) => sum + parseFloat(style[`padding${side}`]) + parseFloat(style[`border${side}Width`]),
        0,
      );
  const filling = children.filter((child) => {
    const childStyle = getComputedStyle(child);
    if (!BLOCK.test(childStyle.display)) return false;
    const margins = parseFloat(childStyle.marginLeft) + parseFloat(childStyle.marginRight);
    return child.getBoundingClientRect().width + margins >= inner - 0.5;
  });
  for (const [name, value, priority] of own) {
    if (value) shape.style.setProperty(name, value, priority);
    else shape.style.removeProperty(name);
  }
  return filling;
}

export function fillShapeBlocks(root) {
  for (const shape of root.querySelectorAll('[shape]')) {
    const style = getComputedStyle(shape);
    if (!style.display.includes('grid') || !/^(center|safe center)$/.test(style.justifyItems)) continue;
    for (const child of fillingChildren(shape)) child.style.setProperty('justify-self', 'stretch');
  }
}
