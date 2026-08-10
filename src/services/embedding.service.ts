import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";
import { openai } from "./openai.service.js";

const EMBEDDING_BATCH_SIZE = 100;

export class EmbeddingService {
  async createEmbeddings(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    try {
      const batches: string[][] = [];
      for (let index = 0; index < texts.length; index += EMBEDDING_BATCH_SIZE) {
        batches.push(texts.slice(index, index + EMBEDDING_BATCH_SIZE));
      }

      const responses = await Promise.all(
        batches.map((input) => openai.embeddings.create({ model: env.EMBEDDING_MODEL, input }))
      );

      return responses.flatMap((response) => response.data.map((item) => item.embedding));
    } catch (error) {
      throw new AppError(502, "Unable to generate embeddings from the configured AI provider", error);
    }
  }
}

export const embeddingService = new EmbeddingService();

