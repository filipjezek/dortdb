import { Sample } from './samples-dialog.component';

export const osintQueries: Sample[] = [
  {
    lang: 'cypher',
    name: 'Sanctioned receivers',
    tags: [],
    query: `// did any sanctioned person receive money after being listed?

FROM osint.graph
MATCH (sender)-[:SENT]->(pay:Payment)-[:RECEIVED_BY]->(receiver:Person)
WHERE EXISTS {
  LANG sql
  SELECT 1
  FROM watchlist_entries e
  WHERE e.person_id = nonlocal.receiver->'id' -- nonlocal or SQL assumes it is e.receiver
    AND e.list_id IN ('WL001', 'WL002')   -- sanctions lists, not PEP / debarment
    AND e.listed_at <= nonlocal.pay->'date'
}
RETURN sender.id, receiver.id, pay.amount, pay.currency, pay.date
ORDER BY pay.date`,
  },
];
