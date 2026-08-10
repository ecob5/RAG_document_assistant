# RAG Document Assistant

Uma API REST em TypeScript para carregar documentos e responder perguntas usando **RAG (Retrieval-Augmented Generation)**. O MVP aceita arquivos `.txt` e `.pdf`, extrai e fragmenta o texto, cria embeddings, faz busca vetorial em memória e usa um LLM para responder apenas com base nos trechos recuperados.

## Destaques

- API Express tipada e organizada por responsabilidade.
- Upload multipart de arquivos `.txt` e `.pdf` (máximo de 10 MB).
- Extração de texto de PDF, chunks configuráveis com sobreposição e embeddings em lote.
- Busca vetorial por similaridade de cosseno.
- Respostas com fontes, incluindo arquivo, chunk e relevância.
- Integração com OpenAI ou provedor compatível com a API da OpenAI.
- Validação de entrada e respostas de erro consistentes.
- Testes unitários para a divisão de texto e a busca vetorial.

## Arquitetura

```text
POST /api/documents
  -> extrator (.txt/.pdf) -> chunker -> embeddings -> vetor + metadados em memória

POST /api/questions
  -> embedding da pergunta -> busca por cosseno -> contexto selecionado -> LLM -> resposta + fontes
```

O armazenamento vetorial é propositalmente em memória para manter o MVP simples e executável. Os documentos são perdidos ao reiniciar o processo. A fronteira está isolada em `src/rag/vector-store.ts`, permitindo trocar por pgvector, Pinecone ou Qdrant sem alterar as rotas.

## Pré-requisitos

- Node.js 20 ou superior
- Uma chave de API da OpenAI (ou de um provedor compatível)

## Instalação e execução

```bash
npm install
```

Crie o arquivo de configuração a partir do exemplo:

```bash
# macOS/Linux
cp .env.example .env

# PowerShell
Copy-Item .env.example .env
```

Edite `.env` e defina `OPENAI_API_KEY`. Para OpenAI, `OPENAI_BASE_URL` deve ficar vazio. Em seguida:

```bash
npm run dev
```

A API estará disponível em `http://localhost:3000`. Para gerar a versão de produção:

```bash
npm run build
npm start
```

## Configuração

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `3000` | Porta HTTP. |
| `OPENAI_API_KEY` | — | Obrigatória. Chave do provedor. |
| `OPENAI_BASE_URL` | vazio | URL base para um provedor compatível. |
| `LLM_MODEL` | `gpt-4.1-mini` | Modelo que redige a resposta. |
| `EMBEDDING_MODEL` | `text-embedding-3-small` | Modelo usado em documentos e perguntas. |
| `CHUNK_SIZE` | `1000` | Tamanho máximo aproximado dos chunks, em caracteres. |
| `CHUNK_OVERLAP` | `150` | Sobreposição em caracteres entre chunks. |
| `TOP_K` | `4` | Número padrão de chunks recuperados. |

Para outro provedor compatível, defina `OPENAI_BASE_URL`, `OPENAI_API_KEY` e os identificadores de modelo aceitos por ele.

## Endpoints

### Saúde

`GET /health`

```bash
curl http://localhost:3000/health
```

### Enviar documento

`POST /api/documents` recebe `multipart/form-data`, com o campo `file`.

```bash
curl -X POST http://localhost:3000/api/documents \
  -F "file=@./exemplo.pdf"
```

Resposta (`201`):

```json
{
  "data": {
    "id": "e2e0...",
    "filename": "exemplo.pdf",
    "mimeType": "application/pdf",
    "characterCount": 14230,
    "chunkCount": 17,
    "createdAt": "2026-08-10T12:00:00.000Z"
  }
}
```

### Listar documentos indexados

`GET /api/documents`

```bash
curl http://localhost:3000/api/documents
```

### Fazer uma pergunta

`POST /api/questions`

```bash
curl -X POST http://localhost:3000/api/questions \
  -H "Content-Type: application/json" \
  -d '{"question":"Qual é o prazo mencionado no documento?","topK":4}'
```

Resposta (`200`):

```json
{
  "data": {
    "answer": "O prazo mencionado é de 30 dias.",
    "sources": [
      {
        "documentId": "e2e0...",
        "filename": "exemplo.pdf",
        "chunkIndex": 2,
        "score": 0.8431
      }
    ]
  }
}
```

No PowerShell, se `curl` estiver associado a outro comando, use `curl.exe` nos exemplos acima. Para evitar problemas de escape em corpos JSON, salve o conteúdo em um arquivo temporário e envie-o assim:

```powershell
curl.exe -X POST http://localhost:3000/api/questions -H "Content-Type: application/json" --data-binary "@pergunta.json"
```

## Fluxo RAG

1. O upload valida o tipo do arquivo e extrai o texto.
2. O texto é normalizado e dividido em chunks com sobreposição.
3. Cada chunk recebe um embedding; chunk, vetor e metadados ficam no armazenamento em memória.
4. A pergunta recebe um embedding e é comparada com os vetores por similaridade de cosseno.
5. Os `topK` trechos mais relevantes tornam-se o contexto enviado ao LLM.
6. A API retorna a resposta gerada e as fontes que compuseram o contexto.

## Estrutura

```text
src/
  config/       # ambiente e parâmetros
  controllers/  # adaptação HTTP
  middlewares/  # tratamento global de erro
  rag/          # chunking e busca vetorial
  routes/       # endpoints
  services/     # extração, embeddings e perguntas
  types/        # contratos de domínio
  utils/        # erros, async wrapper e similaridade
tests/          # testes unitários
```

## Qualidade

```bash
npm test
npm run build
```

## Limitações intencionais do MVP

- Os índices existem apenas durante a execução do processo.
- Não há autenticação, autorização ou interface web.
- PDFs digitalizados sem camada de texto exigiriam uma etapa adicional de OCR.

Essas decisões deixam o núcleo RAG pequeno, legível e pronto para uma próxima iteração de persistência e segurança.
