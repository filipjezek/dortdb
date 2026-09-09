---
sidebar_position: 0
title: Introduction
description:
  A modular, multi-language query engine for in-memory JavaScript data.
---

# Introduction

DortDB is a TypeScript framework for querying data that already lives in your
application's memory. Instead of moving arrays, DOM trees, or graphs into a
separate database process, you register them as they are and query them in
place.

DortDB is not tied to any single query language. The engine is a small,
language-neutral core, and **query languages are plug-ins**. Every language
compiles to the same [unified algebra](./formalism/algebra.md), which is what
lets a single query mix languages and lets the optimizer reason across the whole
plan.

Three languages are provided out of the box, one for each major data model:

| Package                                            | Language | Best for                            |
| -------------------------------------------------- | -------- | ----------------------------------- |
| [`@dortdb/lang-sql`](./lang-sql/overview.md)       | SQL      | arrays of objects / row-shaped data |
| [`@dortdb/lang-cypher`](./lang-cypher/overview.md) | Cypher   | property graphs                     |
| [`@dortdb/lang-xquery`](./lang-xquery/overview.md) | XQuery   | XML, DOM, and tree-shaped data      |

You choose which languages to load, and you can add your own: the three provided
packages are consumers of the same public extension points that are available to
you.

## What it looks like

Register a value under a name, then query it:

```ts
db.registerSource(['people'], people);

const result = db.query(`
  SELECT city, count(*) AS residents
  FROM people
  GROUP BY city
  ORDER BY residents DESC
`);
```

Registering is $O(1)$. Nothing is copied, converted, or imported, and there is
no schema to declare. [Your First Query](./getting-started/first-query.md) walks
through this from an empty file.

Several languages is the easy part. The distinctive one is **embedding one
inside another**. A `LANG` block switches languages mid-query, and the inner
query can still see the surrounding scope:

```ts
db.query(`
  SELECT users.name AS name, users.age AS age
  FROM users
  WHERE users.age > 30 AND (
    LANG xquery
    fn:count($invoices/customer[. = $users:name])
  ) > 5
`);
```

Both halves become one plan, optimized together, so the optimizer can push a
filter from the outer query into the nested one. See
[Mixing Languages](./getting-started/mixing-languages.md) for a runnable
version.

## Why DortDB

DortDB is language-neutral, schema-agnostic, and modular by design: no language
is privileged, sources are plain in-memory values, and the core, each language,
and each extension ship as separate packages so a browser bundle carries only
what it uses. [Design Principles](./core/design-principles.md) explains what
each of those choices buys and what it costs.

## Scope and status

DortDB focuses on **querying data that is already loaded**. It is not a
persistent DBMS and does not handle data modification or storage. The provided
SQL, XQuery, and Cypher implementations cover the data-selection subset of each
language rather than the full specification; the exact boundaries are documented
per language and summarized in [Limitations](./core/limitations.md).

## Where to next

1. [Getting Started](./getting-started/installation.md): install, run your first
   query, then query two languages at once.
2. Languages: [SQL](./lang-sql/overview.md),
   [Cypher](./lang-cypher/overview.md), [XQuery](./lang-xquery/overview.md).
3. Guides: [Running Queries](./guides/running-queries.md),
   [Cross-language Queries](./guides/cross-language-queries.md),
   [Data Sources & Adapters](./guides/data-sources-and-adapters.md), and
   [Indexing & Performance](./guides/indexing-and-performance.md).
4. [Architecture](./core/architecture.md) and the
   [Formalism](./formalism/overview.md) behind the engine.
5. [Extending DortDB](./guides/extending/overview.md): add languages, functions,
   adapters, indices, and optimizer rules.
6. [API Reference](./api/index.md) for exact, generated type signatures.
