import "dotenv/config";
import { z } from "zod";

const environmentSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is required"),
  OPENAI_BASE_URL: z.string().url().optional().or(z.literal("")),
  LLM_MODEL: z.string().min(1).default("gpt-4.1-mini"),
  EMBEDDING_MODEL: z.string().min(1).default("text-embedding-3-small"),
  CHUNK_SIZE: z.coerce.number().int().min(100).max(10000).default(1000),
  CHUNK_OVERLAP: z.coerce.number().int().min(0).max(2000).default(150),
  TOP_K: z.coerce.number().int().min(1).max(20).default(4)
}).superRefine((value, context) => {
  if (value.CHUNK_OVERLAP >= value.CHUNK_SIZE) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "CHUNK_OVERLAP must be smaller than CHUNK_SIZE" });
  }
});

export const env = environmentSchema.parse(process.env);

