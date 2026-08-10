import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof AppError) {
    response.status(error.statusCode).json({ error: { message: error.message } });
    return;
  }
  if (error instanceof ZodError) {
    response.status(400).json({ error: { message: "Invalid request body", details: error.flatten() } });
    return;
  }
  if (error instanceof multer.MulterError) {
    response.status(400).json({ error: { message: error.code === "LIMIT_FILE_SIZE" ? "File must be smaller than 10 MB" : error.message } });
    return;
  }
  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    response.status(400).json({ error: { message: "Invalid JSON request body" } });
    return;
  }

  console.error(error);
  response.status(500).json({ error: { message: "Internal server error" } });
};
