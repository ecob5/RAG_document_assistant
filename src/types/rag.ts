export interface DocumentRecord {
  id: string;
  filename: string;
  mimeType: string;
  characterCount: number;
  chunkCount: number;
  createdAt: string;
}

export interface TextChunk {
  id: string;
  documentId: string;
  index: number;
  text: string;
  embedding: number[];
}

export interface SearchResult {
  chunk: TextChunk;
  score: number;
}

export interface SourceReference {
  documentId: string;
  filename: string;
  chunkIndex: number;
  score: number;
}

