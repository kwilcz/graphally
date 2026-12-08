# Motion

A figure can move wherever a browser shows it: in a README or a doc (the SVG as an image), on
its own, and in a page that embeds it. Move one thing per figure, the one that carries its
point: motion draws the eye before anything else does.

## Without a script

- **Flow.** `"flow": true` on a connection, or `flow: true` on a drawn line, moves gaps along
  the line in its direction, and a dot travels it, at one speed for every line. It shows which
  way something flows, where an arrowhead only states it.
- **Steps.** `data-step="1"`, `"2"`… on any element makes the elements appear in that order,
  once, half a second apart. A line appears with the later of its two ends, and an element
  inside a stepped box appears with the box. The steps tell a story: a request's path, the
  waves of a migration, before and after.

## Animation

`animate(target, keyframes, options)` in the drawing script moves anything else, as
`element.animate` does in a browser. The target is an element (an id, a selector, a box) or a
mark the script drew, since every drawing call returns its mark.

- A keyframe takes `opacity`, `rotate` (a number is degrees), `translate` (a number, or
  `[across, down]`, in px) and `scale`, with `offset` (0 to 1, spread evenly when left out)
  and `easing`.
- The options are `duration` and `delay` in ms, `iterations` (`Infinity` for ever), `easing`
  (`linear` unless given), `direction`, `fill`, and `origin`: the point it turns and scales
  about, as a share of its box (`'50% 0%'`), in words (`'left top'`), or as a point.
- An animated `rotate`, `translate` or `scale` adds to the element's own CSS transform, so
  keyframes that start at `rotate: 0` move an element tilted with
  `transform: rotate(-6deg)` from where it rests.
- Keyframes can come from a model the script runs, and animations with one duration stay in
  step, so a pendulum can swing while a playhead crosses its trace:

```js
// The pendulum's angle at 41 moments of one swing, from the model.
const angles = [];
for (let moment = 0; moment <= 40; moment++) angles.push(30 * Math.cos(Math.PI * moment / 20));
const keyframes = angles.map((angle, moment) => ({ offset: moment / 40, rotate: angle }));
animate('bob', keyframes, { duration: 2600, iterations: Infinity, origin: '50% 0%' });
```

## The still figure

The still figure is complete without the motion, and is what a PNG, a print, PowerPoint or
Inkscape shows. The moving marks are drawn on top of it and start hidden, the steps end where
the still is, and an animated element rests where the layout put it. A reader who asks for
reduced motion sees the still.

`render --frames 0,600,1800` writes one PNG of the moving figure as it stands at each of those
times, in ms after it is shown (`<name>-600ms.png`), with every animation paused there. Look at
a frame early in each movement and one at its end.
