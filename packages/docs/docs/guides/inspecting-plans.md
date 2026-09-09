---
sidebar_position: 4
title: Inspecting Plans
description:
  Get the logical plan for a query, read a plan diagram, and rewrite a plan
  before executing it.
---

# Inspecting Plans

[`db.query()`](../api/@dortdb/core/default-export/classes/DortDB.md#query) hides
the logical plan, but the stages are public, so you can stop after planning,
look at what the optimizer produced, change it, and only then execute.

## Get the plan for a query

[`buildPlan`](../api/@dortdb/core/default-export/classes/DortDB.md#buildplan)
translates one AST node into a plan of
[algebra operators](../formalism/algebra.md) and runs the optimizer on it:

```ts
const ast = db.parse('SELECT a FROM t ORDER BY a');
const queryPlan = db.buildPlan(ast.at(-1));
```

`queryPlan` is the root of an operator tree. Every operator exposes
[`getChildren()`](../api/@dortdb/core/default-export/interfaces/PlanOperator.md#getchildren)
for quick traversal, and both AST nodes and plan operators implement the visitor
pattern when you need something more structured than a walk.

## Read a plan diagram

The [Showcase demo](https://filipjezek.github.io/dortdb/showcase/) draws the
plan for whatever you type. The root is the final query, the leaves are data
sources, and nodes are colored by the language that produced them. That is how
you can see a cross-language query become one tree. Tuple operators also show
their schema in grey brackets.

The edges carry information too:

- **Solid**: the child is created once, with its parent.
- **Dashed**: the child is recreated repeatedly during the parent's life, once
  per incoming row.

![Plan visualization example](/img/tree-edge-types.svg)

In `SELECT x + 3 AS xplusthree FROM table1` above, the
[`TupleSource`](../formalism/operators.md#tuplesource) **table1** is built once
(solid), while the [`Calculation`](../formalism/operators.md#calculation) for
`x + 3` is re-evaluated per row (dashed) and points at the attribute it
produces. The formal name for that distinction is
[vertical vs. horizontal inputs](../formalism/algebra.md#instantiation-vertical-vs-horizontal-inputs).

## Rewrite a plan before executing it

A plan is a mutable object tree, so a one-off change needs no visitor. This
walks the whole tree and flips every `ORDER BY` direction:

```ts
import * as plan from '@dortdb/core/plan';

const stack = [queryPlan];
while (stack.length) {
  const current = stack.pop();
  stack.push(...current.getChildren());
  if (current instanceof plan.OrderBy) {
    for (const o of current.orders) {
      o.ascending = !o.ascending;
    }
  }
}

const result = db.executePlan(queryPlan);
```

For a rewrite you want applied to _every_ query rather than one, write an
[optimizer rule](./extending/optimizer-rules.md) instead.

:::tip[Experiment first]

The Showcase lets you toggle and reorder individual optimizer rules and watch
the plan change. It is the fastest way to see what a rule does before you rely
on it. See [Optimization](../formalism/optimization.md).

:::
