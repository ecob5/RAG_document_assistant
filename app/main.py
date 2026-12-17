import os
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from openai import APIError
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from .database import Chunk, Document, engine, session, setup
from .rag import Provider, extract, split

model = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
if os.getenv("RAG_MODE") == "local":
    model = "local-hash-v1"


@asynccontextmanager
async def lifespan(app):
    setup(engine)
    yield
    engine.dispose()


app = FastAPI(title="RAG Document Assistant", lifespan=lifespan)


@app.exception_handler(APIError)
async def provider_error(request, error):
    status = getattr(error, "status_code", None)
    return JSONResponse(
        {
            "detail": f"Falha no provedor ({status or 'conexão'}). Confira chave, modelo e cota."
        },
        502,
    )


@app.get("/health")
def health(db: Session = Depends(session)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "model": model}


@app.post("/api/documents", status_code=201)
def upload(file: UploadFile, db: Session = Depends(session), ai=Depends(Provider)):
    data = file.file.read(10485761)
    if len(data) > 10485760:
        raise HTTPException(413, "Limite de 10 MiB")
    content = " ".join(extract(file.filename, data).replace("\0", "").split())
    if not content:
        raise HTTPException(422, "Sem texto para indexar")
    parts = list(
        split(
            content,
            int(os.getenv("CHUNK_SIZE", 1000)),
            int(os.getenv("CHUNK_OVERLAP", 150)),
        )
    )
    if len(parts) > 500:
        raise HTTPException(413, "Máximo de 500 trechos")
    vectors = ai.embed(parts, model)
    doc = Document(
        filename=file.filename,
        mimeType=file.content_type or "application/octet-stream",
        chunkCount=len(parts),
        characterCount=len(content),
        createdAt=datetime.now(UTC).isoformat(),
        model=model,
    )
    db.add(doc)
    db.flush()
    db.add_all(
        Chunk(document=doc.id, position=i, content=p, embedding=vectors[i])
        for i, p in enumerate(parts)
    )
    db.commit()
    return {"data": doc}


@app.get("/api/documents")
def documents(db: Session = Depends(session)):
    docs = db.scalars(
        select(Document)
        .where(Document.model == model)
        .order_by(Document.createdAt.desc())
    ).all()
    return dict(data=docs, meta=dict(count=len(docs)))


@app.delete("/api/documents/{doc_id}", status_code=204)
def remove(doc_id: UUID, db: Session = Depends(session)):
    doc = db.get(Document, doc_id)
    if not doc:
        raise HTTPException(404, "Documento inexistente")
    db.delete(doc)
    db.commit()


class Question(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, validate_default=True)
    question: str = Field(min_length=3, max_length=2000)
    topK: int = Field(default=int(os.getenv("TOP_K", 4)), ge=1, le=20)
    documentId: UUID | None = None


@app.post("/api/questions")
def ask(body: Question, db: Session = Depends(session), ai=Depends(Provider)):
    filters = [Document.model == model]
    if body.documentId:
        filters.append(Document.id == body.documentId)
    if not db.scalar(select(Document.id).where(*filters).limit(1)):
        raise HTTPException(404, "Nenhum documento disponível para este modelo")
    db.rollback()
    vector = ai.embed([body.question], model)[0]
    distance = Chunk.embedding.cosine_distance(vector)
    rows = db.execute(
        select(Document.id, Document.filename, Chunk.position, Chunk.content, distance)
        .select_from(Chunk)
        .join(Document)
        .where(*filters)
        .order_by(distance)
        .limit(body.topK)
    ).all()
    sources = [
        dict(
            documentId=str(id),
            filename=name,
            chunkIndex=i,
            text=part,
            score=round(1 - d, 4),
        )
        for id, name, i, part, d in rows
    ]
    db.rollback()
    if not sources:
        raise HTTPException(404, "Sem trechos")
    return dict(data=dict(answer=ai.answer(body.question, sources), sources=sources))
