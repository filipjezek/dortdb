---
sidebar_position: 1
title: Formalism Overview
description:
  How DortDB translates every language into one formal algebra over a unified
  object representation.
---

# Formalism

DortDB runs every supported language on a single engine. To make that possible,
each language frontend is translated into **one shared algebra** that operates
on **one shared data representation**. Nothing in the core is tied to SQL,
XQuery, or Cypher specifically; they are all just producers of the same operator
trees.

Two practical things fall out of this design:

- **Languages can be mixed in one query.** A `LANG` block hands a subproblem to
  another frontend, and the result plugs straight back into the surrounding
  plan. The user-facing side is
  [Cross-language Queries](../guides/cross-language-queries.md).
- **The engine can be extended without forking it.** A language package can add
  its own operators by implementing visitors, with no changes to the core. See
  [Extensibility](./algebra.md#extensibility).

## Where to go next

| Page                                                        | What it covers                                                                            |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [Unified Object Representation](./object-representation.md) | The _items_, _tuples_, and _streams_ that flow between operators                          |
| [Unified Algebra](./algebra.md)                             | Operator context, instantiation, and how the operators fit together                       |
| [Operator Reference](./operators.md)                        | Every operator, with a plain-language description plus its signature and formal semantics |
| [Language Mapping](./language-mapping.md)                   | How SQL, XQuery, and Cypher are lowered into the algebra                                  |
| [Optimization](./optimization.md)                           | The rule-based optimizer, the rewrites it applies, and how indices are matched            |

## Why language switching works

Language switching follows the idea behind Virtuoso's SPASQL: a subquery written
in one language is embedded in another. The hard part is the boundary, because
different languages expect different shapes of result.

DortDB resolves this by recognizing **two kinds of results**, and only two:

- **Tuple-producing subqueries** return rows with named attributes, like a
  relational subquery. A host language can treat such a block as a table.
- **Item-producing subqueries** return opaque values, which suits languages such
  as XPath that do not deal in tuples at all. A host language treats such a
  block as a scalar or a sequence.

Each frontend converts a nested result into whatever shape it needs, which is
why the same SQL syntax can accept a block as a whole row set in one position
and as a single value in another. The formal treatment is in
[Unified Object Representation](./object-representation.md).

### Schema inference across boundaries

In schema-driven languages like SQL, the attributes a nested block references
are what reveal the schema of the relations it touches, because there is no
catalog to consult. So inference has to cross the language boundary in both
directions: a nested block reports back the identifiers it used, and the
enclosing language completes the schema of a source from them, even when the
reference happened two languages deep.

This is why a language's plan builder participates in inference rather than
merely consuming a finished schema; see
[Authoring a Language](../guides/extending/authoring-a-language.md#3-schema-inference-across-scopes).
