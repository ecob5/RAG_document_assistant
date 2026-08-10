export interface ChunkingOptions {
  chunkSize: number;
  overlap: number;
}

export function chunkText(text: string, options: ChunkingOptions): string[] {
  const normalizedText = text.replace(/\s+/g, " ").trim();
  if (!normalizedText) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < normalizedText.length) {
    let end = Math.min(start + options.chunkSize, normalizedText.length);

    if (end < normalizedText.length) {
      const lastSpace = normalizedText.lastIndexOf(" ", end);
      if (lastSpace > start + Math.floor(options.chunkSize * 0.6)) end = lastSpace;
    }

    const chunk = normalizedText.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end === normalizedText.length) break;

    start = Math.max(end - options.overlap, start + 1);
  }

  return chunks;
}

