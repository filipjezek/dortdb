<!-- prettier-ignore-start -->

<p align="center">
  <img src="packages/docs/static/img/logo.png" alt="DortDB logo" width="120" height="120" />
</p>

<h1 align="center">DortDB</h1>

<p align="center">
  <strong>A modular, multi-language query engine for the JavaScript data already in your app's memory.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@dortdb/core"><img src="https://img.shields.io/npm/v/@dortdb/core.svg" alt="npm version" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/npm/l/@dortdb/core.svg" alt="license" /></a>
</p>

<p align="center">
  📖 <a href="https://filipjezek.github.io/dortdb"><strong>Documentation</strong></a> &nbsp;·&nbsp;
  🕹️ <a href="https://filipjezek.github.io/dortdb/showcase/"><strong>Live demo</strong></a> &nbsp;·&nbsp;
  🎓 <a href="http://hdl.handle.net/20.500.11956/209701"><strong>Thesis</strong></a>
</p>

DortDB queries arrays, DOM trees, and graphs in place, without moving them into a
separate database process. SQL, Cypher, and XQuery come with it, you can mix them
in a single query, and you can add a language of your own. Every language
compiles to one shared algebra, so the optimizer plans and the executor runs a
cross-model query as a single plan.

```ts
import { DortDB } from '@dortdb/core';
import { defaultRules } from '@dortdb/core/optimizer';
import { SQL } from '@dortdb/lang-sql';

const db = new DortDB({ mainLang: SQL(), optimizer: { rules: defaultRules } });

db.registerSource(['users'], [
  { name: 'Alice', age: 30 },
  { name: 'Bob', age: 25 },
]);

db.query('SELECT name FROM users WHERE age > 27');
// -> { schema: ['name'], data: [{ name: 'Alice' }] }
```

## Contents

- [Is DortDB for you?](#is-dortdb-for-you)
- [Installation](#installation)
- [Multiple languages in one query](#multiple-languages-in-one-query)
- [Data adapters](#data-adapters)
- [Secondary indices](#secondary-indices)
- [Extensions](#extensions)
- [Packages](#packages)
- [Documentation](#documentation)
- [Alternatives](#alternatives)

## Is DortDB for you?

DortDB lets you:

- Query data that is already in memory, such as arrays, DOM and XML trees, and graphs, with no import or copy step.
- Mix relational, document, and graph queries in one query, each part in the language that suits it.
- Ship a small, tree-shakeable engine to the browser or Node, bundling only the languages you use.
- Extend the engine with your own languages, functions, indices, or optimizer rules.

DortDB does not:

- Provide persistence, transactions, or data modification. It reads in-memory data and nothing else.
- Optimize by cost, or spread execution over threads. The optimizer is rule-based and execution is single-threaded, which shows on very large datasets.
- Ship a large built-in library for each language yet. Add the functions you miss as an extension.

See [Alternatives](#alternatives) for libraries that may suit your use case better.

## Installation

Install the core plus whichever language packages you need:

```sh
npm i @dortdb/core @dortdb/lang-sql
# add more languages when you need them
npm i @dortdb/lang-cypher graphology @dortdb/lang-xquery
```

Only the Cypher package needs Graphology, as a peer dependency.

## Multiple languages in one query

The feature that sets DortDB apart is embedding one language inside another. A
`LANG` block switches languages, and the inner query can read values from the
surrounding scope. Everything lowers to the same algebra, so the engine
optimizes and runs the whole query as one plan instead of as opaque nested
calls.

```ts
const db = new DortDB({
  mainLang: SQL(),
  additionalLangs: [XQuery()],
  optimizer: { rules: defaultRules },
});

db.registerSource(['users'], [/* ... */]);
db.registerSource(['invoices'], new DOMParser().parseFromString('...', 'text/xml'));

// SQL filters users by a count computed with XQuery over an XML document
db.query(`
  SELECT name, age
  FROM users
  WHERE age > 30 AND (
    LANG xquery
    fn:count($invoices/customer[. = $users:name])
  ) > 5
`);
```

- A block starts with `LANG <name>` and ends at its enclosing scope (such as a closing parenthesis) or an explicit `LANG EXIT`.
- Blocks can nest to any depth, and inner queries can read values from any outer scope.

See [Cross-language Queries](https://filipjezek.github.io/dortdb/docs/guides/cross-language-queries)
for the full syntax and scope rules.

## Data adapters

A data adapter separates a language from the concrete shape of your data, so you
can point a language at sources of another shape. This one teaches SQL to read
`Map`-backed rows instead of plain objects.

```ts
const db = new DortDB({
  mainLang: SQL({
    adapter: {
      createColumnAccessor: (prop) => (row: Map<string, unknown>) => row.get(prop),
      createRow: (keys, values) => new Map(keys.map((k, i) => [k, values[i]])),
    },
  }),
  optimizer: { rules: defaultRules },
});

db.registerSource(['users'], [
  new Map([['name', 'Alice'], ['age', 30]]),
  new Map([['name', 'Bob'], ['age', 25]]),
]);

db.query('SELECT name, age FROM users WHERE age > 27');
// -> { schema: ['name', 'age'], data: [{ name: 'Alice', age: 30 }] }
```

An adapter needs both members. [`createColumnAccessor`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/lang-sql/default-export/interfaces/SQLDataAdapter/#createcolumnaccessor) reads a column out of a
row, and [`createRow`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/lang-sql/default-export/interfaces/SQLDataAdapter/#createrow) builds a row of the same shape when the engine constructs
one itself. See [Data Adapters](https://filipjezek.github.io/dortdb/docs/guides/extending/data-adapters).

## Secondary indices

Register secondary indices for faster lookups and joins. The optimizer uses a
matching index automatically.

```ts
import { DortDB, MapIndex } from '@dortdb/core';

db.registerSource(['users'], [/* ... */]);

// index a column, or any subquery-free expression
db.createIndex(['users'], ['age'], MapIndex);
db.createIndex(['users'], ['name[0] + age'], MapIndex);
```

An index class can also speed up joins over streams that have no index of their
own. List those classes in [`hashJoinIndices`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/interfaces/ExecutorConfig#hashjoinindices) to make them available to the
executor.

```ts
new DortDB({
  mainLang: SQL(),
  optimizer: { rules: defaultRules },
  executor: { hashJoinIndices: [MapIndex] },
});
```

See [Indexing & Performance](https://filipjezek.github.io/dortdb/docs/guides/indexing-and-performance).

## Extensions

Package your own functions, operators, aggregates, and casts as an extension.
The [`@dortdb/datetime`](./packages/extensions/datetime) extension in this repo
adds date and time functions.

```ts
import { datetime } from '@dortdb/datetime';

const db = new DortDB({
  mainLang: SQL(),
  optimizer: { rules: defaultRules },
  extensions: [datetime],
});

db.query(`SELECT date.sub(now(), interval('3 years')) AS cutoff`);
```

See [Extending DortDB](https://filipjezek.github.io/dortdb/docs/guides/extending/overview).

## Packages

| Package | Description |
| ------- | ----------- |
| [`@dortdb/core`](./packages/core) | The language-neutral engine, optimizer, index abstractions, and extension points. |
| [`@dortdb/lang-sql`](./packages/lang-sql) | SQL over arrays of objects. |
| [`@dortdb/lang-cypher`](./packages/lang-cypher) | Cypher-based queries over property graphs. |
| [`@dortdb/lang-xquery`](./packages/lang-xquery) | XQuery over XML, DOM, and tree-shaped data. |
| [`@dortdb/datetime`](./packages/extensions/datetime) | Example extension bundling date/time functions. |

The `@dortdb/lang-cypher` package is a set of implementation extensions to
Cypher, based on the [openCypher](https://opencypher.org/) grammar, which is
under the Apache License 2.0. The openCypher Implementers Group has not approved
it. Cypher® is a registered trademark of Neo4j, Inc.

## Documentation

The full documentation, the guides, and a generated API reference are at
**[filipjezek.github.io/dortdb](https://filipjezek.github.io/dortdb)**.

- Tutorials: [Installation](https://filipjezek.github.io/dortdb/docs/getting-started/installation) → [Your First Query](https://filipjezek.github.io/dortdb/docs/getting-started/first-query) → [Mixing Languages](https://filipjezek.github.io/dortdb/docs/getting-started/mixing-languages)
- Guides: [Running Queries](https://filipjezek.github.io/dortdb/docs/guides/running-queries), [Cross-language Queries](https://filipjezek.github.io/dortdb/docs/guides/cross-language-queries), [Data Sources & Adapters](https://filipjezek.github.io/dortdb/docs/guides/data-sources-and-adapters), [Indexing & Performance](https://filipjezek.github.io/dortdb/docs/guides/indexing-and-performance), [Inspecting Plans](https://filipjezek.github.io/dortdb/docs/guides/inspecting-plans)
- [Architecture](https://filipjezek.github.io/dortdb/docs/core/architecture) and the [Formalism](https://filipjezek.github.io/dortdb/docs/formalism/overview)
- [Extending DortDB](https://filipjezek.github.io/dortdb/docs/guides/extending/overview)
- [API reference](https://filipjezek.github.io/dortdb/docs/api)

The [thesis](http://hdl.handle.net/20.500.11956/209701) covers the design and the
formal background in depth.

## Alternatives

If DortDB is not the right tool for your use case, try one of these libraries.

### SQL

- [AlaSQL](https://github.com/AlaSQL/alasql): A full SQL engine for Node and the browser, with persistence and data modification. It queries existing arrays too. It is larger and mostly slower than DortDB, and it has more features and built-in functions.
- [sql.js](https://github.com/sql-js/sql.js): SQLite compiled to WebAssembly. A full, very fast SQL engine with persistence and data modification, but you have to copy your data into its database format.
- [PGlite](https://github.com/electric-sql/pglite): PostgreSQL compiled to WebAssembly, with the same trade-off as sql.js.
- [DuckDB-WASM](https://github.com/duckdb/duckdb-wasm): An analytical SQL engine compiled to WebAssembly. Many extensions and features, and again a copy into its own database format.

### XQuery

- [fontoxpath](https://github.com/FontoXML/fontoxpath): An XQuery 3.1 engine for Node and the browser that can also modify data. Probably faster than DortDB, though I have not measured it.
- [`document.evaluate`](https://developer.mozilla.org/en-US/docs/Web/API/Document/evaluate): The XPath engine built into browsers. It evaluates XPath only, not full XQuery.

### No query language

- [PouchDB](https://github.com/apache/pouchdb): A lightweight database inspired by Apache CouchDB. It stores data in IndexedDB or WebSQL in the browser and syncs with a CouchDB server.
- [RxDB](https://github.com/pubkey/rxdb): A reactive, offline-first database that syncs with a server. More features than PouchDB, and larger and more complex for it.

## License

Released under the [ISC License](./LICENSE), except for the openCypher-derived
grammar in `@dortdb/lang-cypher`, which is under the Apache License 2.0 (see that
package's [`NOTICE`](./packages/lang-cypher/NOTICE)).

<!-- prettier-ignore-end -->
