# @dortdb/datetime

A date and time extension for [DortDB](https://github.com/filipjezek/dortdb), a
modular framework for querying JavaScript data structures. It is also a worked
example of how a DortDB
[extension](https://filipjezek.github.io/dortdb/docs/guides/extending/functions-and-aggregates)
packages extra functions.

## Installation

```sh
npm install @dortdb/core @dortdb/datetime
```

`@dortdb/core` is a peer dependency.

## Functions

Every language in the engine can call these functions.

- [`now()`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/variables/now)
  returns the current timestamp as a JavaScript `Date`.
- [`interval(string)`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/variables/interval)
  parses an interval string and returns an
  [`Interval`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/classes/Interval).
  It accepts SQL-standard syntax such as `'1-2 3 4:5:6'` and PostgreSQL syntax
  such as `'1 year 2 months ago'`.
- [`date.add(Date | Interval, Interval)`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/variables/dateAdd)
  adds an interval to a date and returns a `Date`, or sums two intervals
  component-wise and returns an
  [`Interval`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/classes/Interval).
- [`date.sub(Date | Interval, Interval)`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/variables/dateSub)
  is the same in reverse. It subtracts an interval from a date, or one interval
  from another.
- [`date.extract(Date, string)`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/variables/extract)
  returns one field of a date. The field is `year`, `month`, `day`, `hour`,
  `minute`, or `second`. `month` is 1-based. Any other field name throws.

[`date.add`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/variables/dateAdd)
and
[`date.sub`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/variables/dateSub)
correct for daylight saving time when the date is at midnight and the interval
is a whole number of days, so adding `'1 day'` never shifts the clock time.

The package also exports the
[`Interval`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/datetime/classes/Interval)
type.

## Usage

Pass the extension to the
[`DortDB`](https://filipjezek.github.io/dortdb/docs/api/@dortdb/core/default-export/classes/DortDB)
constructor. This example pairs it with SQL.

```ts
import { DortDB } from '@dortdb/core';
import { datetime } from '@dortdb/datetime';
import { defaultRules } from '@dortdb/core/optimizer';
import { SQL } from '@dortdb/lang-sql';

const db = new DortDB({
  mainLang: SQL(),
  optimizer: { rules: defaultRules },
  extensions: [datetime],
});

const result = db.query(`
  SELECT date.extract(date.sub(now(), interval('3 years')), 'year') AS y
`);
// result.data -> [{ y: <the current year minus 3> }]
```

## Documentation

See
[Functions & Aggregates](https://filipjezek.github.io/dortdb/docs/guides/extending/functions-and-aggregates)
for how extensions work and how to write your own, or the full docs at
[filipjezek.github.io/dortdb](https://filipjezek.github.io/dortdb).
