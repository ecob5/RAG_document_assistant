"""Avaliação pequena com um trecho relevante por pergunta respondível."""

import os
import re

import requests

api = os.getenv("API_URL", "http://localhost:3000") + "/api"
cases = [
    ("Qual é o prazo de devolução?", "A loja aceita devoluções por 17 dias.", "17"),
    ("Em que cidade fica o depósito?", "O depósito fica em Manaus.", "Manaus"),
    ("Qual é o valor do frete?", "O frete custa 42 reais.", "42"),
    (
        "Qual é a cor da embalagem?",
        None,
        "Não encontrei essa informação nos documentos.",
    ),
]


def call(method, path, **kwargs):
    response = requests.request(method, api + path, timeout=150, **kwargs)
    if not response.ok:
        raise SystemExit(f"{response.status_code} {response.text}")
    if response.content:
        return response.json()["data"]


def evaluate():
    if (
        requests.get(api.removesuffix("/api") + "/health", timeout=10).json()["model"]
        == "local-hash-v1"
    ):
        raise SystemExit("A avaliação exige RAG_MODE=openai.")
    # Separação suficiente para impedir duas respostas no mesmo chunk.
    content = (" registro interno." * 130).join(t for _, t, _ in cases if t)
    doc = call(
        "POST", "/documents", files={"file": ("avaliacao.txt", content, "text/plain")}
    )
    hits = correct = 0
    try:
        for question, evidence, expected in cases:
            result = call(
                "POST",
                "/questions",
                json=dict(question=question, documentId=doc["id"], topK=1),
            )
            answer = result["answer"]
            source = result["sources"][0]["text"]
            found = evidence is not None and evidence in source
            hits += found
            ok = (
                answer.strip() == expected
                if evidence is None
                else found
                and bool(
                    re.search(
                        r"\b" + re.escape(expected) + r"\b", answer, re.IGNORECASE
                    )
                )
            )
            correct += ok
            print("OK" if ok else "FALHA", question, answer)
        print(f"Recall@1: {hits}/3 | Verificações de resposta: {correct}/4")
        if correct != 4:
            raise SystemExit(1)
    finally:
        call("DELETE", "/documents/" + doc["id"])


if __name__ == "__main__":
    evaluate()
