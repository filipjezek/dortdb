---
sidebar_position: 6
title: Plan Visitors
description:
  The per-language visitor passes a language must supply, and what each one
  needs from a new operator.
---

# Plan Visitors

Everything the engine does with a logical plan is a **visitor** over the plan
tree: inferring dependencies, renaming attributes, building executable
[`Calculation`](../../formalism/operators.md#calculation)s, and finally running
the query. Dispatch keys on the operator's type _and_ on the language that
instantiated it, which is what lets a language change or extend the algebra
without touching the core; the mechanism is described in
[Architecture](../../core/architecture.md#extending-the-algebra-the-visitor-pattern).

The practical consequence is this page: when your language introduces its **own
plan operators**, every pass that can encounter them needs an implementation
from you.

## The passes

A language descriptor's
[`visitors`](../../api/@dortdb/core/default-export/interfaces/Language.md#visitors)
map supplies these (see
[`PlanVisitors`](../../api/@dortdb/core/default-export/interfaces/PlanVisitors.md)).
Most have a working default in [`@dortdb/core`](../../api/@dortdb/core/index.md)
that handles the core operators, so you only override a pass when your language
adds operators or needs different behavior.

| Visitor                                                                                             | Purpose                                            | Provide it when...                                |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- |
| [`LogicalPlanBuilder`](../../api/@dortdb/core/default-export/interfaces/LogicalPlanBuilder.md)      | Turns the parsed AST into an initial plan          | **Always**; it is the entry point of a language   |
| [`Executor`](../../api/@dortdb/core/default-export/classes/Executor.md)                             | Evaluates the plan and yields result items         | **Always**                                        |
| [`CalculationBuilder`](../../api/@dortdb/core/default-export/classes/CalculationBuilder.md)         | Folds expression subtrees into one callable        | You add new operators, or want to modify behavior |
| [`TransitiveDependencies`](../../api/@dortdb/core/default-export/classes/TransitiveDependencies.md) | Finds identifiers bound in an outer scope          | Same as above                                     |
| [`AttributeRenamer`](../../api/@dortdb/core/default-export/classes/AttributeRenamer.md)             | Applies a rename map to a subtree                  | Same as above                                     |
| [`AttributeRenameChecker`](../../api/@dortdb/core/default-export/classes/AttributeRenameChecker.md) | Pre-checks whether a rename is safe                | Same as above                                     |
| [`EqualityChecker`](../../api/@dortdb/core/default-export/classes/EqualityChecker.md)               | Structural equality of two subtrees                | Same as above                                     |
| [`VariableMapper`](../../api/@dortdb/core/default-export/classes/VariableMapper.md)                 | Resolves names to numeric indices for the executor | Same as above                                     |

### LogicalPlanBuilder

The
[`LogicalPlanBuilder`](../../api/@dortdb/core/default-export/interfaces/LogicalPlanBuilder.md)
is the one visitor that runs over the **AST**, not the plan. Its
[`buildPlan`](../../api/@dortdb/core/default-export/interfaces/LogicalPlanBuilder.md#buildplan)
lowers a parsed query into [unified-algebra](../../formalism/algebra.md)
operators. Unlike the other passes it has no core default: every language must
supply one, and it is the only visitor strictly required to register a language.

It also participates in cross-language **schema inference**. When a language is
nested inside another, the outer language may not yet know the schema of a
source the inner query references. The builder receives such identifiers tagged
with the [`toInfer`](../../api/@dortdb/core/default-export/variables/toInfer.md)
symbol in its context, and returns the concrete identifiers it discovered so
inference can complete across the language boundary. See
[Authoring a Language](./authoring-a-language.md).

### CalculationBuilder

The
[`CalculationBuilder`](../../api/@dortdb/core/default-export/classes/CalculationBuilder.md)
collapses a tree of expression operators
([`FnCall`](../../formalism/operators.md#fncall),
[`Literal`](../../formalism/operators.md#literal), and so on) into a single
[`Calculation`](../../formalism/operators.md#calculation): one callable with a
clearly specified set of inputs. This is also where **constant folding**
happens. A pure function called with constant arguments is evaluated once, at
plan time, and replaced by its result. If your language adds operators that can
appear inside an expression, this pass needs to know how to compile them.

### TransitiveDependencies

[`TransitiveDependencies`](../../api/@dortdb/core/default-export/classes/TransitiveDependencies.md)
computes, for each subtree, the identifiers it uses but that are **bound in an
outer scope**: its free variables. The optimizer relies on this to decide, for
example, whether a subquery is correlated or whether a
[`Selection`](../../formalism/operators.md#selection) can be pushed past a
[`Join`](../../formalism/operators.md#join). Results are cached per operator, so
any pass that mutates the plan must invalidate the cache for the changed
subtree.

### AttributeRenamer & AttributeRenameChecker

These two cooperate whenever the optimizer renames attributes, most prominently
during
[`Selection` pushdown](../../formalism/optimization.md#pushdown-selections),
where a predicate must be rewritten to match renamed columns underneath a
[`Projection`](../../formalism/operators.md#projection).

- [`AttributeRenameChecker`](../../api/@dortdb/core/default-export/classes/AttributeRenameChecker.md)
  answers _"would applying this rename map be safe?"_ and rejects renames that
  would shadow or collide with existing attributes.
- [`AttributeRenamer`](../../api/@dortdb/core/default-export/classes/AttributeRenamer.md)
  applies the rename map to a subtree in place, then invalidates the affected
  transitive-dependency caches.

Any operator that stores attribute references must handle both passes so renames
stay correct through it.

### EqualityChecker

The
[`EqualityChecker`](../../api/@dortdb/core/default-export/classes/EqualityChecker.md)
tests two plan subtrees for **structural equality**, optionally ignoring the
[`lang`](../../api/@dortdb/core/default-export/interfaces/PlanOperator.md#lang)
tag or applying a rename map first. Optimizer rules use it to recognize
equivalent expressions, index matching among them. Provide an implementation for
new operators the optimizer may compare.

### VariableMapper

Before execution, the
[`VariableMapper`](../../api/@dortdb/core/default-export/classes/VariableMapper.md)
rewrites named identifiers into **numeric indices** scoped to each operator's
output, which the executor uses for fast, name-free lookups. Operators that
introduce or read variables need to participate so their bindings are indexed
correctly.

### Executor

The [`Executor`](../../api/@dortdb/core/default-export/classes/Executor.md)
evaluates the final plan, pulling result items **lazily** through the operator
tree. The core default is abstract; a language must provide concrete
implementations of
[`generateTuplesFromValues`](../../api/@dortdb/core/default-export/classes/Executor.md#generatetuplesfromvalues)
and
[`visitItemSource`](../../api/@dortdb/core/default-export/classes/Executor.md#visititemsource).

## Wiring it up

List your implementations in the language descriptor's
[`visitors`](../../api/@dortdb/core/default-export/interfaces/Language.md#visitors)
map, keyed by pass name. Each is typically a **subclass of the matching core
visitor**, so it inherits the handling of every core operator and overrides only
the methods for its own:

```ts
class MyLangCalcBuilder extends CalculationBuilder {
  // override only the visitXxx methods for MyLang's own operators
}

export function MyLang(config?: MyLangConfig): Language<'mylang'> {
  return {
    name: 'mylang',
    // ...parser, serializer, functions...
    visitors: {
      logicalPlanBuilder: MyLangPlanBuilder, // required
      executor: MyLangExecutor, // required
      calculationBuilder: MyLangCalcBuilder, // needed once you add new operators
      // ...other passes your operators participate in...
    },
  };
}
```

When a language provides no visitor for a pass at all, the core visitor handles
that language's operators directly. That is fine as long as the language
introduced no new operator types that pass would encounter.

The provided language packages
([`@dortdb/lang-sql`](../../api/@dortdb/lang-sql/index.md),
[`@dortdb/lang-cypher`](../../api/@dortdb/lang-cypher/index.md),
[`@dortdb/lang-xquery`](../../api/@dortdb/lang-xquery/index.md)) are the worked
references; XQuery in particular extends these visitors to handle its
[`TreeJoin`](../../formalism/operators.md#treejoin) operator.
