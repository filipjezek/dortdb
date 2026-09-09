# @dortdb/showcase

The interactive demo for [DortDB](https://github.com/filipjezek/dortdb), live at
**[filipjezek.github.io/dortdb/showcase](https://filipjezek.github.io/dortdb/showcase/)**.

An Angular app that runs the real engine in the browser: you type a query in any
of the three languages (or mix them with `LANG` blocks), and it shows the
**logical plan** as a tree alongside the results. It is the fastest way to see
what the optimizer actually does. Every rule can be toggled and reordered, and
the plan redraws as you go.

Private and not published. It exists to be deployed and to be linked from the
docs.

## What is in it

- `query-page/code-input` is the query editor, with per-language highlighting
  that follows `LANG` switches.
- `query-page/tree-visualizer` and `paper-minitrees` draw the plan diagrams
  (solid vs. dashed edges for vertical vs. horizontal inputs, schema in grey
  brackets). Reading these is explained in the docs under
  [Inspecting Plans](https://filipjezek.github.io/dortdb/docs/guides/inspecting-plans).
- `query-page/optimizer-list` toggles and reorders individual optimizer rules.
- `query-page/samples-dialog` holds the bundled sample queries, including the
  Unibench and TPC-H sets.
- `query-page/data-sources-dialog` and `services/` handle dataset loading via
  [`@dortdb/dataloaders`](../dataloaders).

## Developing

From the repository root:

```bash
npx nx serve showcase
npx nx test showcase
```

`npm run watch` at the root rebuilds the DortDB packages whenever they change
while the showcase is serving, so engine edits show up without a manual
rebuild.

## Deployment

Built and published by `.github/workflows/pages.yml`, which needs a matching
base href because the app is served from a subpath:

```bash
npx nx build showcase --base-href https://filipjezek.github.io/dortdb/showcase/
```

The workflow then copies `dist/browser` into the Docusaurus build as
`showcase/`, so the docs site and the demo ship as one artifact.
