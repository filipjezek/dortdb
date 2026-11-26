import { Injectable } from '@angular/core';
import { extractArchive, OsintData, osintFiles } from '@dortdb/dataloaders';
import { gaLabelsOrType, GraphologyDataAdapter } from '@dortdb/lang-cypher';
import { DatasetService } from './dataset.service';
import { MultiDirectedGraph } from 'graphology';

interface SerializedOsintData extends Omit<OsintData, 'graph' | 'evidence'> {
  evidence: string; // XML serialized as string
  graph: unknown; // Serialized MultiDirectedGraph
}

@Injectable({ providedIn: 'root' })
export class OsintService extends DatasetService<
  OsintData,
  SerializedOsintData
> {
  protected override LS_KEY(): string {
    return 'indexeddb-used-osint';
  }
  protected override OBJ_STORE_NAME(): string {
    return 'osint';
  }
  protected override DATA_URL(): string {
    return 'osint-dataset.zip';
  }
  protected override DB_KEY(): string {
    return 'data';
  }
  protected override DB_NAME(): string {
    return 'osint';
  }
  protected override DB_VERSION(): number {
    return 1;
  }

  protected serializeData(data: OsintData): SerializedOsintData {
    return {
      ...data,
      graph: GraphologyDataAdapter.export(data.graph),
      evidence: new XMLSerializer().serializeToString(data.evidence),
    };
  }

  protected deserializeData(serialized: SerializedOsintData): OsintData {
    const result = {
      ...serialized,
      graph: GraphologyDataAdapter.import(serialized.graph),
      evidence: new DOMParser().parseFromString(
        serialized.evidence,
        'text/xml',
      ),
    };

    return result;
  }

  protected async extractArchive(
    archive: AsyncIterable<Uint8Array<ArrayBufferLike>>,
  ): Promise<OsintData> {
    const data = (await extractArchive(
      archive,
      osintFiles,
      new DOMParser(),
    )) as unknown as OsintData;

    data.graph = new MultiDirectedGraph();
    for (const node of data.nodes) {
      data.graph.addNode(node.id, {
        [gaLabelsOrType]: node.labels,
        id: node.id,
        ...this.parseDates(node.properties),
      } as any);
    }
    for (const edge of data.edges) {
      data.graph.addDirectedEdge(edge.from, edge.to, {
        [gaLabelsOrType]: edge.type,
        ...this.parseDates(edge.properties),
      } as any);
    }
    data.edges = [];
    data.nodes = [];

    return data;
  }

  private parseDates(obj?: Record<string, any>) {
    if (!obj) return obj;
    const copy = { ...obj };
    for (const dateField of ['date', 'since']) {
      if (copy[dateField]) {
        copy[dateField] = new Date(copy[dateField]);
      }
    }
    return copy;
  }
}
