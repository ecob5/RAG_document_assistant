import os
from uuid import UUID, uuid4

from dotenv import load_dotenv
from pgvector.sqlalchemy import Vector
from sqlalchemy import ForeignKey, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

load_dotenv()
engine = create_engine(
    os.getenv("DATABASE_URL", "postgresql+psycopg://rag:rag@localhost:5432/rag"),
    pool_pre_ping=True,
)


class Base(DeclarativeBase):
    pass


class Document(Base):
    __tablename__ = "documents"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    filename: Mapped[str]
    mimeType: Mapped[str]
    chunkCount: Mapped[int]
    characterCount: Mapped[int]
    createdAt: Mapped[str]
    model: Mapped[str]


class Chunk(Base):
    __tablename__ = "chunks"
    document: Mapped[UUID] = mapped_column(
        ForeignKey("documents.id", ondelete="CASCADE"), primary_key=True
    )
    position: Mapped[int] = mapped_column(primary_key=True)
    content: Mapped[str]
    embedding = mapped_column(Vector(1536), nullable=False)


def setup(db):
    with db.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        Base.metadata.create_all(conn)


def session():
    with Session(engine, expire_on_commit=False) as db:
        yield db
