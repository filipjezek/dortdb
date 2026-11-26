import { type GraphologyGraph } from '@dortdb/lang-cypher';
import { ExtractedFileOptions } from './zip/zip-extractor.js';

export interface OsintData {
  people: Record<string, any>[];
  companies: Record<string, any>[];
  sources: Record<string, any>[];
  watchlists: Record<string, any>[];
  watchlist_entries: Record<string, any>[];
  evidence: Document;
  nodes: { id: string; labels: string[]; properties: Record<string, any> }[];
  edges: {
    id: string;
    from: string;
    to: string;
    type: string;
    properties: Record<string, any>;
  }[];
  graph: GraphologyGraph;
}

export const osintFiles: Record<string, ExtractedFileOptions> = {
  'osint-dataset/relational/people.csv': {
    key: 'people',
    type: 'csv',
    csvOptions: {
      cast: {
        date_of_birth: (v: string) => new Date(v),
      },
      columns: true,
    },
  },
  'osint-dataset/relational/companies.csv': {
    key: 'companies',
    type: 'csv',
    csvOptions: {
      cast: {
        founded_at: (v: string) => new Date(v),
      },
      columns: true,
    },
  },
  'osint-dataset/relational/sources.csv': {
    key: 'sources',
    type: 'csv',
    csvOptions: {
      cast: {
        reliability: Number,
      },
      columns: true,
    },
  },
  'osint-dataset/relational/watchlist_entries.csv': {
    key: 'watchlist_entries',
    type: 'csv',
    csvOptions: {
      cast: {
        listed_at: (v: string) => new Date(v),
      },
      columns: true,
    },
  },
  'osint-dataset/relational/watchlists.csv': {
    key: 'watchlists',
    type: 'csv',
    csvOptions: { columns: true },
  },
  'osint-dataset/documents/documents.xml': {
    type: 'xml',
    key: 'evidence',
  },
  'osint-dataset/graph/edges.jsonl': {
    type: 'ndjson',
    key: 'edges',
  },
  'osint-dataset/graph/nodes.jsonl': {
    type: 'ndjson',
    key: 'nodes',
  },
};
