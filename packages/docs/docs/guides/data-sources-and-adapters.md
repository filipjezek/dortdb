---
sidebar_position: 3
title: Data Sources & Adapters
description: Register in-memory data and point each language at its shape.
---

# Data Sources & Adapters

## Register a source

[`registerSource`](../api/@dortdb/core/default-export/classes/DortDB.md#registersource)
pairs an in-memory value with a name. It does not copy or convert anything; it
is a constant-time operation, so you can register large structures freely.

```ts
db.registerSource(['users'], usersArray);
db.registerSource(['crm', 'invoices'], invoicesArray); // namespaced name
db.registerSource(['social'], graph);
```

The name is an array of parts, which lets you namespace sources; a query then
refers to the source by the dotted path, for example `crm.invoices`.

**Anything** can be registered: an array, an object, a DOM document, or a graph.
The language's _data adapter_ decides how to read it.

## Choose an adapter

An adapter is the bridge between a language and the concrete shape of your data.
Each provided language ships with a default:

| Language | Default adapter                                                                                       | Expects                             |
| -------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| SQL      | [`ObjectDataAdapter`](../api/@dortdb/lang-sql/default-export/classes/ObjectDataAdapter.md)            | array of objects; property = column |
| Cypher   | [`GraphologyDataAdapter`](../api/@dortdb/lang-cypher/default-export/classes/GraphologyDataAdapter.md) | a Graphology graph                  |
| XQuery   | [`DomDataAdapter`](../api/@dortdb/lang-xquery/default-export/classes/DomDataAdapter.md)               | a DOM document / XML tree           |

Pass a different one in the language's config when your data has another shape:

```ts
mainLang: SQL({ adapter: myAdapter });
```

### SQL

By default SQL treats each element of a registered array as a row and each
property as a column. See [SQL Overview](../lang-sql/overview.md).

### Cypher

The default Graphology adapter expects node **labels** and edge **types** under
the
[`gaLabelsOrType`](../api/@dortdb/lang-cypher/default-export/variables/gaLabelsOrType.md)
symbol key. See [Cypher Overview](../lang-cypher/overview.md). A plain `labels`
property is not recognized, and label patterns then match nothing.

### XQuery

[`DomDataAdapter`](../api/@dortdb/lang-xquery/default-export/classes/DomDataAdapter.md)
targets DOM/XML. In the browser the global `document` is used automatically; in
Node you pass a document from a DOM implementation such as
[jsdom](https://github.com/jsdom/jsdom):

```ts
mainLang: XQuery({ adapter: new DomDataAdapter(doc) });
```

## Read a shape no adapter covers

Adapters are a first-class extension point: writing one is how you point a
language at `Map`-backed rows, a different graph library, or a tree that is not
a DOM. See [Data Adapters](./extending/data-adapters.md).
