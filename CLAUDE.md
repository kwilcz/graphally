# Working on graphally

## A look the user approves becomes the default

When the user approves a figure an agent made with a creative prompt (one that let it design freely, or freely within a notation), that look becomes what the skill does by default:

1. The figure replaces its sample in `samples/`, with the brief it was drawn from.
2. The skill's references gain the reasons the figure works (what stays fixed, what is free, the point stated in the title, colour by meaning, a second dimension, what stands out), never the figure itself: a designer shown one example reproduces it, flaws included (Jansson and Smith, _Design Studies_, 1991). An example in a reference never shares a sample's subject.
3. A control run proves it: a fresh agent with only "Use the skill graphally (`skills/graphally` in this repository), build the diagram. Brief: …" and the sample's brief, nothing else. Show its render beside the approved figure; revise the guidance and run again until the control run comes close.
4. Plain or strict versions (ISO flowchart symbols, plain BPMN or UML, the theme's building blocks) are drawn only when the user asks for them.

## Samples and commits

- Commit only what the user approved; drafts stay outside the repository until then.
- Prettier formats every file but diagrams and build output (`.prettierignore`); a paragraph of Markdown stays on one line. `npm install` once sets up the pre-commit hook that formats staged files, and `npm run format` formats everything.
- A sample's brief states the facts its figure depends on (counts, who reads what, what crosses which boundary), not drawing instructions.
- Render samples with the viewer header (`--viewer`; `tools/render-diagrams.sh` passes it), `--png2x --themes`, and `--recompute` after a redesign. Every sample and docs figure has `background="none"`, so it sits on GitHub's white and dark pages (`#0d1117`, `#212830`) without a box; check a new one on all three grounds.
- A page shows a figure's two copies as `<img src="….svg#gh-light-mode-only"><img src="…-dark.svg#gh-dark-mode-only">`: GitHub shows the one for the reader's GitHub theme, where `<picture>` follows the system theme instead.
- After an engine change, rebuild the viewer (`node tools/build-viewer.mjs`); before committing engine or docs changes, run `node tools/test.mjs`.
- The installed graphally plugin can be an older release than this repository: test the skill from `skills/graphally`.
- `skills/` is the plugin the Claude directory installs (`skills/.claude-plugin/plugin.json`, submitted with the plugin path `skills`): only skill folders go in it, never samples or docs.
