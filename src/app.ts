import cors from "cors";
import express from "express";
import { errorHandler } from "./middlewares/error-handler.js";
import { documentsRouter } from "./routes/documents.routes.js";
import { questionsRouter } from "./routes/questions.routes.js";

export const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_request, response) => response.json({ status: "ok" }));
app.use("/api/documents", documentsRouter);
app.use("/api/questions", questionsRouter);
app.use(errorHandler);

