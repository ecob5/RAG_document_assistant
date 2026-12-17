import os

import requests
import streamlit as st

st.set_page_config(page_title="Meus documentos", page_icon="📚")
api = os.getenv("API_URL", "http://localhost:3000")


def request(method, path="", **kwargs):
    try:
        res = requests.request(method, api + "/api/" + path, timeout=180, **kwargs)
        if not res.ok:
            st.error(res.json().get("detail", "Erro na API"))
            st.stop()
        if res.content:
            return res.json()["data"]
    except requests.RequestException:
        st.error("Não consegui acessar a API. Confira se o servidor está rodando.")
        st.stop()


with st.sidebar:
    st.header("Documentos")
    file = st.file_uploader("TXT ou PDF", type=["pdf", "txt"])
    if st.button("Indexar", disabled=file is None, type="primary"):
        with st.spinner("Lendo e indexando…"):
            request(
                "POST",
                "documents",
                files={"file": (file.name, file.getvalue(), file.type)},
            )
        st.success("Arquivo indexado")
    docs = request("GET", "documents")
    names = {d["id"]: d["filename"] + " · " + d["id"][:6] for d in docs}
    selected = st.selectbox(
        "Pesquisar em",
        [""] + list(names),
        format_func=lambda i: names.get(i, "Todos os arquivos"),
    )
    if (
        selected
        and st.checkbox("Confirmar exclusão", key=selected)
        and st.button("Excluir arquivo")
    ):
        request("DELETE", "documents/" + selected)
        st.session_state.pop("history", None)
        st.rerun()
    k = st.slider("Trechos por pergunta", 1, 10, 4)
st.title("Pergunte aos documentos")
try:
    if requests.get(api + "/health", timeout=5).json()["model"] == "local-hash-v1":
        st.info("Modo local · busca por palavras e trechos literais, sem IA.")
except requests.RequestException:
    st.warning("API indisponível")
st.caption(
    f"{len(docs)} arquivos · {sum(d['chunkCount'] for d in docs)} trechos · Cada pergunta é independente."
)
if not docs:
    st.info("Envie um arquivo pela barra lateral para começar.")
history = st.session_state.setdefault("history", {}).setdefault(selected, [])
if q := st.chat_input("O que você quer saber?", disabled=not docs):
    with st.spinner("Buscando trechos e preparando a resposta…"):
        result = request(
            "POST",
            "questions",
            json=dict(question=q, topK=k, documentId=selected or None),
        )
        history.append((q, result))
for question, result in history:
    st.chat_message("user").text(question)
    with st.chat_message("assistant"):
        st.text(result["answer"])
        for n, s in enumerate(result["sources"], 1):
            with st.expander(
                f"[{n}] {s['filename']} · trecho {s['chunkIndex'] + 1} · cosseno {s['score']:.3f}"
            ):
                st.text(s["text"])
