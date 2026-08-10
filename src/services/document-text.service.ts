import path from "node:path";
import pdfParse from "pdf-parse";
import { AppError } from "../utils/app-error.js";

const SUPPORTED_EXTENSIONS = new Set([".txt", ".pdf"]);

export async function extractDocumentText(file: Express.Multer.File): Promise<string> {
  const extension = path.extname(file.originalname).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    throw new AppError(415, "Only .txt and .pdf files are supported");
  }

  if (extension === ".txt") return file.buffer.toString("utf-8").trim();

  try {
    const result = await pdfParse(file.buffer);
    return result.text.trim();
  } catch (error) {
    throw new AppError(422, "Unable to extract text from this PDF", error);
  }
}

