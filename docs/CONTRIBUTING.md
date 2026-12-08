# Contributing

## The repository

| Path | Contains |
| --- | --- |
| [`skills/graphally/`](../skills/graphally) | the skill, which is also the npm package: `SKILL.md`, `references/`, `scripts/` (the engine, the CLI and its Node API), `viewer/`, `assets/` (theme, icons), `package.json` |
| [`skills/`](../skills) | the entry skills beside it, and the manifest of the plugin the Claude directory lists |
| [`plugin.json`](../plugin.json) | the [Agent Plugins](https://agent-plugins.org/specification) 1.0.0 manifest, for clients that read the open format |
| [`.claude-plugin/`](../.claude-plugin) | the Claude Code plugin and marketplace manifests |
| [`com.github.copilot/extensions/graphally-canvas/`](../com.github.copilot/extensions/graphally-canvas) | the canvas for the GitHub Copilot app, which Copilot loads from the plugin |
| [`samples/`](../samples) | briefs and the diagrams drawn from them; [the showcase](../samples/README.md) |
| [`docs/`](.) | this guide, [Working with diagrams](guide.md), [How graphally works](design.md), and the [figures' sources](diagrams) |
| [`tools/`](../tools) | maintenance scripts: tests, the viewer build, re-rendering, versions |

[`CLAUDE.md`](../CLAUDE.md) holds the rules an agent follows when it works on graphally.

## Checks

- `npm install` once installs the development tools and a pre-commit hook that formats the files you commit with Prettier; `npm run format` formats everything, and the Format workflow checks it on a pull request. Markdown keeps each paragraph on one line. Diagrams (`*.html`) and build output are left as written.
- `node tools/test.mjs` runs the tests; run it before committing a change to the engine or the docs.
- `node tools/build-viewer.mjs` rebuilds the viewer bundle after an engine change.
- `bash tools/render-diagrams.sh` re-renders every sample and docs figure. On a pull request the Render diagrams workflow does this and commits the files back to the branch.

## Releases

A merge into `main` releases only when it changes a file a release ships, or carries a release label; one such file is enough, and the label picks which part of the version rises.

<img alt="A merge into main releases only when it changes what ships (skills/, com.github.copilot/, the manifests, the licence) or carries a release label; a release commits the version, tags it, publishes the GitHub release and stages the npm package." src="diagrams/release.svg#gh-light-mode-only"><img alt="A merge into main releases only when it changes what ships (skills/, com.github.copilot/, the manifests, the licence) or carries a release label; a release commits the version, tags it, publishes the GitHub release and stages the npm package." src="diagrams/release-dark.svg#gh-dark-mode-only">

The release workflow decides at the merge, from the last tag; on the pull request, the Release check's summary says which version the merge will make, or that it makes none.

The version lives in `SKILL.md`, the three plugin manifests and the skill folder's `package.json`: `node tools/version.mjs` prints it, and `--check` checks that they agree. Diagrams load the viewer of their major version (`…/graphally@3/…`), which follows its latest release.

The skill folder is also the npm package `graphally`, with nothing copied: the `graphally` command, the Node API (`import { render } from 'graphally'`), the browser engine (`graphally/engine`), source edits (`graphally/edits`) and the viewer (`graphally/viewer`). Each release stages the package on npm at the same version, through trusted publishing (no token is kept), while the repository variable `NPM_PUBLISH` is `true`; it goes live when a maintainer approves it with 2FA on npmjs.com (Staged Packages) or with `npm stage approve`.
