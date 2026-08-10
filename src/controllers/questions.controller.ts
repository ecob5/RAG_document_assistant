import type { Request, Response } from "express";
import { z } from "zod";
import { questionService } from "../services/question.service.js";

const questionSchema = z.object({
  question: z.string().trim().min(3, "question must have at least 3 characters").max(4000),
  topK: z.number().int().min(1).max(20).optional()
});

export async function askQuestion(request: Request, response: Response): Promise<void> {
  const payload = questionSchema.parse(request.body);
  const result = await questionService.answer(payload.question, payload.topK);
  response.json({ data: result });
}

