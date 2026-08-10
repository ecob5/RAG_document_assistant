import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import { chunkText } from "../rag/text-chunker.js";
import { vectorStore } from "../rag/vector-store.js";
import type { DocumentRecord, TextChunk } from "../types/rag.js";
import { AppError } from "../utils/app-error.js";
import { embeddingService } from "./embedding.service.js";
import { extractDocumentText } from "./document-text.service.js";

export class DocumentService {
  async ingest(file: Express.Multer.File): Promise<DocumentRecord> {
    const text = await extractDocumentText(file);
    if (!text) throw new AppError(422, "The document does not contain extractable text");

    const texts = chunkText(text, { chunkSize: env.CHUNK_SIZE, overlap: env.CHUNK_OVERLAP });
    if (texts.length === 0) throw new AppError(422, "The document does not contain usable text");

    const embeddings = await embeddingService.createEmbeddings(texts);
    const document: DocumentRecord = {
      id: randomUUID(),
      filename: file.originalname,
      mimeType: file.mimetype || "application/octet-stream",
      characterCount: text.length,
      chunkCount: texts.length,
      createdAt: new Date().toISOString()
    };
    const chunks: TextChunk[] = texts.map((chunkTextValue, index) => ({
      id: randomUUID(),
      documentId: document.id,
      index,
      text: chunkTextValue,
      embedding: embeddings[index]
    }));

    vectorStore.upsert(document, chunks);
    return document;
  }

  list(): DocumentRecord[] {
    return vectorStore.listDocuments();
  }
}

export const documentService = new DocumentService();

