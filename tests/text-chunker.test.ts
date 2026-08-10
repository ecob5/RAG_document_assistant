import { describe, expect, it } from "vitest";
import { chunkText } from "../src/rag/text-chunker.js";

describe("chunkText", () => {
  it("normalizes whitespace and returns no chunks for blank input", () => {
    expect(chunkText("  \n \t ", { chunkSize: 100, overlap: 10 })).toEqual([]);
    expect(chunkText("hello\n\nworld", { chunkSize: 100, overlap: 10 })).toEqual(["hello world"]);
  });

  it("splits long text with overlap", () => {
    const input = Array.from({ length: 50 }, (_, index) => `word${index}`).join(" ");
    const chunks = chunkText(input, { chunkSize: 60, overlap: 15 });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].length).toBeLessThanOrEqual(60);
    expect(chunks.join(" ")).toContain("word49");
  });
});

