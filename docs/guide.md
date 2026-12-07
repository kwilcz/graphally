# Working with diagrams

What to commit and where to edit, diagrams in your own pages, your company's look, and the
command line. [How graphally works](design.md) explains the engine; the
[format reference](../skills/graphally/references/format.md) has every element and class.

## Source and output

<picture><source media="(prefers-color-scheme: dark)" srcset="diagrams/source-output-dark.svg"><img alt="Edit diagram.html; every render rebuilds the SVG from it, reading the last SVG's layout back, and an edit made in the SVG is lost at the next render. Commit the source and the SVG." src="diagrams/source-output.svg"></picture>

A render keeps what an edit did not touch, and corrections made by hand live in the source, so
both survive the next edit. To keep the committed SVGs out of pull-request diffs, mark them as
generated in `.gitattributes`:

```text
*.svg linguist-generated=true
```

## A diagram opens in a browser

Every source is also a page: open the `.html` file in a browser (a double-click will do) and
it draws itself. The render adds a three-line header that loads graphally's viewer from
[jsDelivr](https://www.jsdelivr.com), so a colleague without the skill can read the diagram,
edit its text and reload. GitHub shows `.html` files as source, so the `.svg` stays the file
to embed in a README.

To work offline or behind a strict firewall, commit
[`skills/graphally/viewer/graphally.min.js`](../skills/graphally/viewer/graphally.min.js)
next to the diagrams and point the header's `src` at it. `graphallyOptions` points the icons
and the typeface at a mirror; the top of
[`viewer.js`](../skills/graphally/scripts/lib/viewer.js) lists its keys.

## Diagrams in a page of your own

<picture><source media="(prefers-color-scheme: dark)" srcset="diagrams/in-your-page-dark.svg"><img alt="Every diagram is sealed: the page's CSS stops at each diagram, and only the theme's tokens, such as --woad, get in." src="diagrams/in-your-page.svg"></picture>

A site, a wiki or a report loads the viewer once and writes any number of `<diagram>`
elements where they should appear:

```html
<script src="https://cdn.jsdelivr.net/gh/kwilcz/graphally@3/skills/graphally/viewer/graphally.min.js"></script>

<diagram width=800 title="Checkout"> … </diagram>
```

Each diagram's `<style>`, scripts, connections and ids belong to it alone. To restyle them all,
set the theme's tokens on `.graphally-view`; [`theme.css`](../skills/graphally/assets/theme.css)
lists them.

## Your company's look

<picture><source media="(prefers-color-scheme: dark)" srcset="diagrams/brand-dark.svg"><img alt="A diagram takes the company's icons and fonts from a brand folder and its palette from a shared house style, so a set of diagrams looks alike." src="diagrams/brand.svg"></picture>

Without a shared style, the agent designs each figure for its content and its reader. To make
a set look alike, keep `house-style.html` in the diagrams' own folder, because an include reads
only files in the diagram's folder or below it; fonts and icons can sit wherever a relative
path reaches. Where a font's licence forbids embedding, `embed-fonts="no"` leaves it out of
the SVG. The skill's [fonts](../skills/graphally/references/fonts.md) and
[icons](../skills/graphally/references/icons.md) references have the details, and
[`theme.css`](../skills/graphally/assets/theme.css) lists the tokens a house style redefines.

## The command line

The engine is also the npm package `graphally`, for tools, pipelines and CI without an
agent: a command, and a Node API (`import { render } from 'graphally'`).

```sh
npx graphally render diagram.html --png
```

From a clone, the skill's scripts do the same and more:

```sh
node skills/graphally/scripts/graphally.mjs render diagram.html --png        # SVG and a half-size preview PNG
node skills/graphally/scripts/graphally.mjs render diagram.html --png2x      # a sharp PNG to publish
node skills/graphally/scripts/graphally.mjs render diagram.html --themes     # also diagram-dark.svg
node skills/graphally/scripts/graphally.mjs render diagram.html --recompute  # lay out afresh
node skills/graphally/scripts/graphally.mjs render a.html b.html c.html      # several files, in parallel
node skills/graphally/scripts/edit.mjs diagram.html --move db 0,20 --connect api cache "reads"
node skills/graphally/scripts/tf2graphally.mjs ./infra --out diagram.html    # draft a Terraform configuration
node skills/graphally/scripts/fetch-icons.mjs                                # download or refresh the icon packs
```

## Troubleshooting

- **No browser found.** `npx playwright install chromium` installs one, or set
  `CHROMIUM_PATH` to an existing Chrome, Chromium or Edge.
- **The first render is slow.** It downloads the icon packs (Azure, AWS and Phosphor's line
  icons) into the skill, once; a diagram that names a Google font downloads it on first use.
- **No internet access.** Diagrams render without vendor icons until
  `node skills/graphally/scripts/fetch-icons.mjs` has run once online.
