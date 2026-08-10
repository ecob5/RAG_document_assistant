import { Router } from "express";
import { askQuestion } from "../controllers/questions.controller.js";
import { asyncHandler } from "../utils/async-handler.js";

export const questionsRouter = Router();
questionsRouter.post("/", asyncHandler(askQuestion));

