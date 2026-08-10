import { Router } from "express";
import multer from "multer";
import { listDocuments, uploadDocument } from "../controllers/documents.controller.js";
import { asyncHandler } from "../utils/async-handler.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

export const documentsRouter = Router();
documentsRouter.get("/", listDocuments);
documentsRouter.post("/", upload.single("file"), asyncHandler(uploadDocument));

