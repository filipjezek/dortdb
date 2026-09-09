# @dortdb/core

`@dortdb/core` is the language-neutral engine of
[DortDB](https://github.com/filipjezek/dortdb), a modular framework for querying
JavaScript data that already sits in your application's memory.

The core package registers sources, builds plans, optimizes them, executes them,
and defines every extension point. It ships no query language, so pair it with
one or more language packages:

- [`@dortdb/lang-sql`](https://www.npmjs.com/package/@dortdb/lang-sql): SQL over
  arrays of objects
- [`@dortdb/lang-cypher`](https://www.npmjs.com/package/@dortdb/lang-cypher):
  Cypher over property graphs
- [`@dortdb/lang-xquery`](https://www.npmjs.com/package/@dortdb/lang-xquery):
  XQuery over XML, DOM, and other tree-shaped data

## Installation

```sh
npm install @dortdb/core @dortdb/lang-sql
```

Every language package declares `@dortdb/core` as a peer dependency, so all of
them share a single core instance.

## Usage

```ts
import { DortDB } from '@dortdb/core';
import { defaultRules } from '@dortdb/core/optimizer';
import { SQL } from '@dortdb/lang-sql';

const db = new DortDB({
  mainLang: SQL(),
  optimizer: { rules: defaultRules },
});

const users = [
  { name: 'Alice', age: 30 },
  { name: 'Bob', age: 25 },
  { name: 'Charlie', age: 35 },
];

// registerSource only binds the array to a name. It copies nothing.
db.registerSource(['users'], users);

const result = db.query(`
  SELECT name, age
  FROM users
  WHERE age > 30
`);
// result.schema -> ['name', 'age']
// result.data   -> [{ name: 'Charlie', age: 35 }]
```

## What the package contains

- The
  [`DortDB`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/classes/DortDB)
  class.
  [`query`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/classes/DortDB#query)
  runs a query end to end.
  [`parse`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/classes/DortDB#parse),
  [`buildPlan`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/classes/DortDB#buildplan),
  and
  [`executePlan`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/classes/DortDB#executeplan)
  split the same work into steps, so you can
  [stream results](https://filipjezek.github.io/dortdb/docs/guides/running-queries)
  or
  [inspect and rewrite the plan](https://filipjezek.github.io/dortdb/docs/guides/inspecting-plans).
- A rule-based
  [optimizer](https://filipjezek.github.io/dortdb/docs/formalism/optimization)
  and
  [`defaultRules`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/optimizer/variables/defaultRules),
  a pre-ordered rule set.
- Index abstractions such as
  [`MapIndex`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/classes/MapIndex)
  and hash joins, for
  [faster lookups and joins](https://filipjezek.github.io/dortdb/docs/guides/indexing-and-performance).
- Extension points for languages, functions, aggregates, operators, castables,
  data adapters, index types, and optimizer rules.

The core and each language ship as separate packages, so a browser bundle holds
only the languages and extensions you import.

## Documentation

The full documentation lives at
**[filipjezek.github.io/dortdb](https://filipjezek.github.io/dortdb)**. It
covers the
[architecture](https://filipjezek.github.io/dortdb/docs/core/architecture), the
[unified algebra](https://filipjezek.github.io/dortdb/docs/formalism/overview)
that every language compiles to, and the
[extension model](https://filipjezek.github.io/dortdb/docs/guides/extending/overview).
The generated [API reference](https://filipjezek.github.io/dortdb/docs/api) has
the exact type signatures.

The [live demo](https://filipjezek.github.io/dortdb/showcase/) builds queries in
the browser and shows the plan for each one.
