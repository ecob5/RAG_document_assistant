import pymupdf
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import Provider, app, engine, session, setup
from app.rag import split


def test_overlap():
    assert list(split("abcdefgh", 5, 2)) == ["abcde", "defgh"]


class Fake:
    def embed(self, texts, model):
        return [
            [1, 0] + [0] * 1534 if "prazo" in t else [0, 1] + [0] * 1534 for t in texts
        ]

    def answer(self, question, sources):
        return sources[0]["text"]


def test_pipeline():
    setup(engine)
    with engine.connect() as conn, conn.begin() as tx:

        def isolated():
            with Session(
                conn, join_transaction_mode="create_savepoint", expire_on_commit=False
            ) as db:
                yield db

        app.dependency_overrides.update({session: isolated, Provider: Fake})
        try:
            client = TestClient(app)
            url = "/api/documents"
            assert client.post(url, files={"file": ("a.txt", b" ")}).status_code == 422
            assert (
                client.post(url, files={"file": ("a.pdf", b"abc")}).status_code == 422
            )
            with pymupdf.open() as pdf:
                pdf.new_page().insert_text((40, 40), "Um texto")
                assert (
                    client.post(
                        url, files={"file": ("a.pdf", pdf.tobytes())}
                    ).status_code
                    == 201
                )
            res = client.post(
                url, files={"file": ("b.txt", "abc " * 400 + "prazo de 30 dias")}
            )
            doc = res.json()["data"]
            assert doc["chunkCount"] > 1
            body = dict(question="qual o prazo?", documentId=doc["id"], topK=1)
            result = client.post("/api/questions", json=body).json()["data"]
            assert "30 dias" in result["answer"]
            assert result["sources"][0]["score"] == 1
            assert client.delete(url + "/" + doc["id"]).status_code == 204
            assert client.post("/api/questions", json=body).status_code == 404
        finally:
            app.dependency_overrides.clear()
            tx.rollback()
