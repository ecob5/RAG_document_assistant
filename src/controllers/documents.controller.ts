import type { Request, Response } from "express";
import { documentService } from "../services/document.service.js";
import { AppError } from "../utils/app-error.js";

export async function uploadDocument(request: Request, response: Response): Promise<void> {
  if (!request.file) throw new AppError(400, "Send a file using the multipart field named 'file'");
  const document = await documentService.ingest(request.file);
  response.status(201).json({ data: document });
}

export function listDocuments(_request: Request, response: Response): void {
  const documents = documentService.list();
  response.json({ data: documents, meta: { count: documents.length } });
}

