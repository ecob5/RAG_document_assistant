import { env } from "../config/env.js";
import { vectorStore } from "../rag/vector-store.js";
import type { SourceReference } from "../types/rag.js";
import { AppError } from "../utils/app-error.js";
import { embeddingService } from "./embedding.service.js";
import { openai } from "./openai.service.js";

export interface AnswerQuestionResult {
  answer: string;
  sources: SourceReference[];
}

export class QuestionService {
  async answer(question: string, topK = env.TOP_K): Promise<AnswerQuestionResult> {
    const [queryEmbedding] = await embeddingService.createEmbeddings([question]);
    const matches = vectorStore.search(queryEmbedding, topK);
    if (matches.length === 0) throw new AppError(404, "No documents have been indexed yet");

    const context = matches.map(({ chunk }) => {
      const document = vectorStore.getDocument(chunk.documentId);
      return `[Source: ${document?.filename ?? "unknown"}; chunk: ${chunk.index + 1}]\n${chunk.text}`;
    }).join("\n\n---\n\n");

    try {
      const response = await openai.responses.create({
        model: env.LLM_MODEL,
        instructions: "You answer questions using only the supplied document context. If the context does not contain the answer, say so clearly. Reply in the user's language. Do not invent facts or cite sources that are not in the context.",
        input: `Document context:\n${context}\n\nQuestion: ${question}`
      });
      const answer = response.output_text.trim();
      if (!answer) throw new Error("Provider returned an empty answer");

      return {
        answer,
        sources: matches.map(({ chunk, score }) => ({
          documentId: chunk.documentId,
          filename: vectorStore.getDocument(chunk.documentId)?.filename ?? "unknown",
          chunkIndex: chunk.index,
          score: Number(score.toFixed(4))
        }))
      };
    } catch (error) {
      throw new AppError(502, "Unable to generate an answer from the configured AI provider", error);
    }
  }
}

export const questionService = new QuestionService();

