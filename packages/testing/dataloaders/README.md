# @dortdb/dataloaders

Dataset loaders shared by the [DortDB](https://github.com/filipjezek/dortdb)
[benchmarks](../benchmarks) and [showcase](../showcase).

Both benchmark datasets ship as zip archives of CSV, NDJSON, and XML files.
This package streams an archive, parses each entry into the in-memory shape the
matching DortDB language expects, and hands back one object of registerable
sources, so the benchmark and the demo load identical data the same way.

Private and not published.

## The two datasets

**Unibench** is the multi-model benchmark, and the reason the loaders are shaped
this way: one dataset that exercises all three languages at once.
`UnibenchData` mixes arrays of rows (customers, orders, products, vendors),
an XML `Document` (invoices), and a Graphology graph (the social network).

**TPC-H** is the classic relational benchmark. `TpchData` is eight arrays of
rows: `customer`, `lineitem`, `nation`, `orders`, `part`, `partsupp`, `region`,
`supplier`.

`unibenchFiles` and `tpchFiles` map each path inside the archive to how it
should be parsed (`csv` / `ndjson` / `xml` / `graph`, plus per-column casts) and
which key of the result it lands under.

## What is in the box

- `extractArchive` (`zip-extractor`): streams a zip and dispatches each entry by
  the options above.
- `parse-csv-table`, `parse-ndjson`, `parse-document`, `csv-to-graph`: the
  per-entry parsers, including CSV → Graphology for the social network.
- `csv-parser`, `ndjson-parser`, and small stream/promise helpers.

## Building

```sh
npx nx build dataloaders
```

Consumers (`benchmarks`, `showcase`) build it as a dependency, so you rarely
need to run this directly.
