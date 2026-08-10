import type { DocumentRecord, SearchResult, TextChunk } from "../types/rag.js";
import { cosineSimilarity } from "../utils/cosine-similarity.js";

export class InMemoryVectorStore {
  private readonly documents = new Map<string, DocumentRecord>();
  private readonly chunks = new Map<string, TextChunk>();

  upsert(document: DocumentRecord, chunks: TextChunk[]): void {
    this.documents.set(document.id, document);
    for (const chunk of chunks) this.chunks.set(chunk.id, chunk);
  }

  search(queryEmbedding: number[], limit: number): SearchResult[] {
    return [...this.chunks.values()]
      .map((chunk) => ({ chunk, score: cosineSimilarity(queryEmbedding, chunk.embedding) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  getDocument(documentId: string): DocumentRecord | undefined {
    return this.documents.get(documentId);
  }

  listDocuments(): DocumentRecord[] {
    return [...this.documents.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  get chunkCount(): number {
    return this.chunks.size;
  }
}

export const vectorStore = new InMemoryVectorStore();

