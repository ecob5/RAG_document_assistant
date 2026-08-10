import { describe, expect, it } from "vitest";
import { InMemoryVectorStore } from "../src/rag/vector-store.js";

describe("InMemoryVectorStore", () => {
  it("returns the most similar chunks first", () => {
    const store = new InMemoryVectorStore();
    store.upsert(
      { id: "doc-1", filename: "note.txt", mimeType: "text/plain", characterCount: 10, chunkCount: 2, createdAt: "2026-01-01T00:00:00.000Z" },
      [
        { id: "chunk-a", documentId: "doc-1", index: 0, text: "alpha", embedding: [1, 0] },
        { id: "chunk-b", documentId: "doc-1", index: 1, text: "beta", embedding: [0, 1] }
      ]
    );
    expect(store.search([0.9, 0.1], 1)[0].chunk.id).toBe("chunk-a");
  });
});

