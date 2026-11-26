import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatListModule } from '@angular/material/list';
import { unibenchQueries } from './unibench-queries';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, map } from 'rxjs/operators';
import fuzzysort from 'fuzzysort';
import { toSignal } from '@angular/core/rxjs-interop';
import { tpchQueries } from './tpch-queries';
import { osintQueries } from './osint-queries';

export interface Sample {
  name: string;
  tags: string[];
  query: string;
  lang: 'sql' | 'cypher' | 'xquery';
}

@Component({
  selector: 'dort-samples-dialog',
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatListModule,
    MatFormFieldModule,
    MatInput,
    ReactiveFormsModule,
  ],
  templateUrl: './samples-dialog.component.html',
  styleUrl: './samples-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SamplesDialogComponent {
  queries: Sample[] = [
    {
      lang: 'sql',
      name: 'Cross model optimization',
      tags: [],
      query: `-- See how the optimizer pushes down an xquery selection into the cypher subquery

SELECT products.name
FROM products
JOIN (
  LANG cypher
  MATCH (p:person)-[:HAS_INTEREST]->(c:category)
  RETURN p, c.name AS category
) AS interests
ON products.category = interests.category
WHERE interests.p->'id' IN (
  LANG xquery
  $Invoices/Invoices/Invoice.xml[
    OrderDate < date:sub(now(), interval('1 month'))
  ]/PersonId/fn:data()
)`,
    },
    ...osintQueries.map<Sample>((sample) => ({
      ...sample,
      tags: [...sample.tags, 'osint'],
    })),
    ...unibenchQueries.map<Sample>(({ query, lang }, i) => ({
      lang,
      name: `Query ${i + 1}`,
      tags: ['unibench'],
      query,
    })),
    {
      lang: 'cypher',
      name: 'Query 4 (naive)',
      tags: ['unibench'],
      query: `// naive version of Unibench query 4
// more intuitive but much worse performance

// three-hop common friends of the two top spenders
//
// these two are actually not connected in the sample data

UNWIND (
  LANG sql
    SELECT PersonId::number
    FROM orders
    GROUP BY PersonId
    ORDER BY sum(TotalPrice) DESC
    LIMIT 2
) AS toptwo
WITH collect(toptwo) AS toptwo
MATCH (:person {id: toptwo[0]})-[:knows *..3]->(foaf)<-[:knows *..3]-({id: toptwo[1]})
RETURN foaf`,
    },
    ...tpchQueries.map<Sample>((query, i) => ({
      lang: 'sql',
      name: `Query ${i + 1}`,
      tags: ['tpch'],
      query,
    })),
    {
      lang: 'sql',
      name: 'Schema inference',
      tags: [],
      query: `-- infers schema of the foo table through multiple nested languages

select foo.frst, (
  lang xquery
  for $x in $xs
  return $foo:second + (lang sql select foo.third from bar)
) as nested
from foo`,
    },
    {
      lang: 'xquery',
      name: 'Example from the "A Complete and Efficient Algebraic Compiler for XQuery" paper',
      tags: [],
      query: `for $p in $auction//person
let $a :=
  for $t in $auction//closed_auction
  where $t/buyer/@person = $p/@id
  return $t
return <item person="{ $p/name }">
  { fn:count($a) }
</item>`,
    },
    {
      lang: 'sql',
      name: 'Optimization example',
      tags: [],
      query: `select x + 1 as xx from foo
where x + (select count(y) from bar) > (select cat from dog)`,
    },
    {
      lang: 'sql',
      name: 'Indices example',
      tags: [],
      query: `select t1.foo, t2.bar from t1 join t2 on t1.id = t2.id and t1.foo = t2.a
-- select t1.foo, t2.bar from t1 join t2 on t1.id = t2.a + t2.b / 2 and t1.foo = t2.a`,
    },
    {
      lang: 'xquery',
      name: 'Complex XQuery example',
      tags: [],
      query: `for $p in (LANG SQL SELECT id, firstName AS name FROM customers)
let $invoices :=
  for $i in $Invoices//Invoice.xml
  where $i/PersonId = $p/@id
  return $i
return <item person="{ $p/@name }">
  { fn:count($invoices) }
</item>`,
    },
  ];
  private preparedQueries = this.queries.map((query) => ({
    original: query,
    name: fuzzysort.prepare(query.name),
    tags: fuzzysort.prepare(query.tags.join(' ')),
    query: fuzzysort.prepare(query.query),
  }));

  searchControl = new FormControl<string>('');
  filteredQueries = toSignal(
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      map((search) => {
        if (!search) {
          return this.queries;
        }
        return fuzzysort
          .go(search, this.preparedQueries, {
            keys: ['name', 'tags', 'query'],
            threshold: 0.3,
          })
          .map((res) => res.obj.original);
      }),
    ),
    { initialValue: this.queries },
  );
}
