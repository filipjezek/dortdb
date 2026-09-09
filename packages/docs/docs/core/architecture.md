---
sidebar_position: 1
title: Architecture
description:
  The DortDB query pipeline and how the core and language packages fit together.
---

# Architecture

[`@dortdb/core`](../api/@dortdb/core/index.md) is a small, **language-neutral**
engine. It owns the query lifecycle, from registration through planning,
optimization, and execution, but ships no query language itself. Languages,
functions, indices, and optimizer rules are all plug-ins that attach to the
core, and each is a separate package, so a deployment bundles only what it uses.

## The query pipeline

Every query follows the same path:

1. **Register.** In-memory data is registered as a source (an $O(1)$ operation).
   Optionally, it is indexed.
2. **Parse.** The selected language plug-in parses the query text into an
   abstract syntax tree (AST).
3. **Build a plan.** The AST is lowered into a **logical plan** of
   [unified-algebra](../formalism/algebra.md) operators. Because every language
   targets the same algebra, a query that mixes languages still becomes one
   plan.
4. **Optimize.** The [rule-based optimizer](../formalism/optimization.md)
   rewrites the plan, pushing down selections, using indices, and so on.
5. **Execute.** The executor evaluates the plan lazily over the registered
   sources.
6. **Serialize.** The executor works with an internal representation, so a
   language serializer converts results back into ordinary JavaScript values
   before they are returned.

The [`DortDB`](../api/@dortdb/core/default-export/classes/DortDB.md) methods map
onto these stages, and you can stop between any two of them; see
[Running Queries](../guides/running-queries.md) and
[Inspecting Plans](../guides/inspecting-plans.md).

## Extending the algebra: the visitor pattern

The core processes plans with an **extended visitor pattern**. A plan operator's
[`accept()`](../api/@dortdb/core/default-export/interfaces/PlanOperator.md#accept)
method receives a _dictionary of visitors keyed by language_:

```ts
accept<Ret, Arg>(visitors: Record<string, PlanVisitor<Ret, Arg>>, arg?: Arg): Ret;
```

Dispatch therefore keys on **two** things: the operator's _type_, which decides
which `visitXxx` method runs, and the operator's
[`lang`](../api/@dortdb/core/default-export/interfaces/PlanOperator.md#lang)
tag, which decides _whose_ visitor runs it. That tag is the language that
**instantiated** the operator, not the language the operator type comes from. A
[`Selection`](../formalism/operators.md#selection) built by the SQL plan builder
is tagged `sql` and handled by SQL's visitor; the very same core operator type
built by XQuery is tagged `xquery` and handled by XQuery's, all within one
traversal.

This is what lets a language grow the algebra without changes to the core. A
language implements the visitor interface, usually by subclassing the core
visitor and overriding only the methods for the operators it adds. That is how
XQuery contributes a [`TreeJoin`](../formalism/operators.md#treejoin) operator
for path navigation. It is also the seam every deeper extension point sits on;
see [Extension Model](../guides/extending/overview.md) and, for the passes a
language must cover, [Plan Visitors](../guides/extending/plan-visitors.md).

## Execution model

Execution is **lazy, synchronous, and single-threaded**: iterating a result
pulls rows through the operator tree on the calling thread, so functions and
aggregates must be synchronous.

The engine is also **schema-free**. Sources are plain in-memory values read
through [data adapters](../guides/data-sources-and-adapters.md), which is what
keeps registration free and languages decoupled from data shape, and what makes
a few schema-dependent language features unavailable. See
[Design Principles](./design-principles.md) for why these trades were made, and
[Limitations](./limitations.md) for what they cost.
