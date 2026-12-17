# RAG Document Assistant

Uso a API para pesquisar em PDFs e arquivos de texto. Na tela dá para abrir os trechos recuperados e conferir o que foi enviado ao modelo.

## Rodando com Docker

Com o Docker Desktop aberto, crie um `.env` a partir de `.env.example` se ainda não tiver um. Para testar sem chave, rode no PowerShell:

```powershell
$env:RAG_MODE="local"
docker compose up -d --build
```

No Linux ou macOS use `RAG_MODE=local docker compose up -d --build`.

Abra [a tela](http://localhost:8501), envie um TXT em UTF-8 ou PDF com texto e clique em **Indexar**. Selecione um arquivo ou pesquise em todos. Cada pergunta é independente. A pontuação indica similaridade de cosseno, não probabilidade de acerto.

O modo local usa contagem de palavras com hashing e devolve o trecho mais próximo, mesmo se ele não responder à pergunta.

## Usando o modelo

Preencha `OPENAI_API_KEY` no .env com uma chave com saldo. No PowerShell execute `$env:RAG_MODE="openai"` e depois `docker compose up -d --build`. Esse é o modo padrão em um terminal novo. Reenvie os documentos ao trocar de modelo. Cada modelo tem sua própria coleção.

A API divide o texto em trechos de até 1000 caracteres com sobreposição de 150 por padrão. Envia os trechos ao provedor para gerar embeddings de 1536 dimensões. Na consulta, o pgvector busca os vetores mais próximos e a Responses API recebe a pergunta e os trechos encontrados. As chamadas podem gerar custos. As opções de modelos e tamanhos estão em .env.example. Outro provedor precisa suportar Embeddings e Responses.

O PostgreSQL mantém os textos e vetores no volume do Docker mesmo após `docker compose down`. Exclua arquivos pela barra lateral. Uso local, sem autenticação. Limites de 10 MiB e 500 trechos por arquivo. PDFs escaneados precisam de OCR externo.

## API

[Documentação interativa](http://localhost:3000/docs). Em Bash, com um arquivo chamado notas.txt:

```bash
curl http://localhost:3000/health
curl -F "file=@notas.txt" http://localhost:3000/api/documents
curl http://localhost:3000/api/documents
curl -H 'Content-Type: application/json' -d '{"question":"Qual é o prazo?","topK":3}' http://localhost:3000/api/questions
```

Passe `documentId` no JSON para restringir a busca. Para excluir use `DELETE /api/documents/{id}`.

## Testes

Com o banco rodando, use Python 3.13 em um ambiente virtual na raiz.

```bash
python -m pip install -r requirements.txt
python -m pytest -q
```

Os testes usam PostgreSQL real e simulam a IA. A transação é desfeita no fim. Para avaliar o modelo com a API no modo openai, rode `python evaluation/run.py`. O script envia um documento fictício e o remove ao terminar. Mede Recall@1 em três perguntas e verifica os termos esperados e uma recusa por falta de informação. É um teste pequeno de regressão. Uma resposta pode conter o termo certo e ainda incluir erros.
