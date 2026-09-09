# @dortdb/regression

The cross-package regression suite for [DortDB](https://github.com/filipjezek/dortdb).

Each language package has its own unit tests; this package holds the
**end-to-end** ones. Queries run through the real engine (parse, plan, optimize,
execute) and are asserted on their results. This catches a behavior change that
unit tests would miss because it only appears once the whole pipeline runs.

Private and test-only: it exports nothing (`src/index.ts` is empty) and is not
published.

## Layout

| Directory                   | Covers                                                                           |
| --------------------------- | -------------------------------------------------------------------------------- |
| `src/sql/`                  | SQL: joins, aggregates, CTEs, derived tables, JSON operators, `DISTINCT`, ...    |
| `src/cypher/`               | Cypher: matching, variable-length paths, optional match, pattern predicates, ... |
| `src/xquery/`               | XQuery: paths, FLWOR, operators, quantified expressions, ...                     |
| `src/language-independent/` | Behavior that must hold whichever language produced the plan                     |

## Running

From the repository root:

```sh
npx vitest --project regression
```

Or the whole workspace suite with `npx vitest`. `nx test regression` works too.

There is nothing to build. The package has no consumers, so `nx build` on it is
not meaningful.
