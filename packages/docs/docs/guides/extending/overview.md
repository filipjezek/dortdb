---
sidebar_position: 1
title: Extension Model
description: The extension points DortDB exposes and how they fit together.
---

# Extension Model

The provided languages are built on the same public extension points that are
available to you, so you can add behavior at every level, from a single function
to an entire language, without forking the engine.

| You want to add...                        | Do this                       | Guide                                                   |
| ----------------------------------------- | ----------------------------- | ------------------------------------------------------- |
| a function, operator, aggregate, or cast  | bundle it as an **extension** | [Functions & Aggregates](./functions-and-aggregates.md) |
| a way to read a differently-shaped source | write a **data adapter**      | [Data Adapters](./data-adapters.md)                     |
| a specialized access structure            | write an **index type**       | [Custom Index Types](./custom-indices.md)               |
| a plan rewrite                            | write an **optimizer rule**   | [Optimizer Rules](./optimizer-rules.md)                 |
| a whole query language                    | write a **language plug-in**  | [Authoring a Language](./authoring-a-language.md)       |

## Bundle it as an extension

The lightest extension point is an
[`Extension`](../../api/@dortdb/core/default-export/interfaces/Extension.md): a
bundle of operators, functions, aggregates, and castables that you pass to the
engine.

```ts
new DortDB({
  mainLang: SQL(),
  optimizer: { rules: defaultRules },
  extensions: [datetime, myExtension],
});
```

Two optional fields shape what the bundle contributes:
[`scope`](../../api/@dortdb/core/default-export/interfaces/Extension.md#scope)
limits it to specific languages (for aggregates that only make sense in Cypher,
say), and
[`schema`](../../api/@dortdb/core/default-export/interfaces/Extension.md#schema)
namespaces every member under a prefix. Note that only some languages support
user-defined **operators**, SQL among them.

## Adding to the algebra

The deeper extension points, new index types, new optimizer rules, and new
languages, often involve new **plan operators**. Because the core dispatches
plan traversal through
[per-language visitors](../../core/architecture.md#extending-the-algebra-the-visitor-pattern),
a new operator can be introduced entirely inside your own package: you implement
the visitor methods for it and the core stays untouched.

The catch is that _every_ pass over the plan must know about your operator.
[Plan Visitors](./plan-visitors.md) lists those passes and what each one needs
from you; the formal description of the operators themselves is in the
[Formalism](../../formalism/algebra.md) section.
