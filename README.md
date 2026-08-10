# RAG Document Assistant

> Uma API em TypeScript para conversar com documentos de forma rastreável: cada resposta vem acompanhada dos trechos que a sustentam.

Projeto desenvolvido por [ecob5](https://github.com/ecob5) para explorar uma implementação RAG enxuta, legível e pronta para evoluir. A ideia é simples: em vez de pedir ao modelo para “adivinhar”, a API recupera contexto relevante do documento antes de responder.

## O que este projeto resolve

- Recebe documentos `.txt` e `.pdf` por upload.
- Extrai, normaliza e divide o conteúdo em partes menores.
- Gera embeddings e encontra os trechos semanticamente mais próximos da pergunta.
- Usa apenas esse contexto para redigir a resposta.
- Devolve também o arquivo, o chunk e a relevância de cada fonte usada.

## Decisões de implementação

Escolhi uma arquitetura em camadas e armazenamento vetorial em memória. Para um projeto de portfólio, isso deixa o fluxo RAG explícito e testável sem exigir infraestrutura extra para começar.

```text
documento
  -> extração de texto
  -> chunks com sobreposição
  -> embeddings
  -> índice vetorial em memória

pergunta
  -> embedding da pergunta
  -> busca por similaridade de cosseno
  -> contexto recuperado
  -> resposta do LLM + fontes
```

O ponto de troca do armazenamento está concentrado em `src/rag/vector-store.ts`. Assim, uma próxima versão pode usar pgvector, Qdrant ou Pinecone sem reescrever as rotas ou os serviços de domínio.

## Stack

- Node.js + Express
- TypeScript com tipagem estrita
- OpenAI SDK (ou provedor compatível)
- Multer para upload e `pdf-parse` para extração de PDF
- Zod para validação
- Vitest para testes unitários

## Começando

### Pré-requisitos

- Node.js 20 ou superior
- Chave de API da OpenAI ou de outro provedor compatível com a API da OpenAI

### Instalação

```bash
git clone https://github.com/ecob5/RAG_document_assistant.git
cd RAG_document_assistant
npm install
```

Crie o arquivo local de ambiente:

```bash
# macOS/Linux
cp .env.example .env

# PowerShell
Copy-Item .env.example .env
```

Preencha `OPENAI_API_KEY` no `.env` e inicie a API:

```bash
npm run dev
```

O servidor estará em `http://localhost:3000`.

Para gerar e executar a versão compilada:

```bash
npm run build
npm start
```

## Configuração

| Variável | Padrão | Uso |
| --- | --- | --- |
| `PORT` | `3000` | Porta HTTP. |
| `OPENAI_API_KEY` | — | Chave da API; obrigatória. |
| `OPENAI_BASE_URL` | vazio | URL para um provedor compatível. |
| `LLM_MODEL` | `gpt-4.1-mini` | Modelo responsável pela resposta. |
| `EMBEDDING_MODEL` | `text-embedding-3-small` | Modelo usado na indexação e busca. |
| `CHUNK_SIZE` | `1000` | Tamanho máximo aproximado de um chunk, em caracteres. |
| `CHUNK_OVERLAP` | `150` | Trecho repetido entre chunks vizinhos. |
| `TOP_K` | `4` | Quantidade padrão de fontes recuperadas. |

## API

### Status

```bash
curl http://localhost:3000/health
```

### Indexar um documento

Envie um arquivo no campo multipart `file`.

```bash
curl -X POST http://localhost:3000/api/documents \
  -F "file=@./contrato-prestacao-servicos.pdf"
```

```json
{
  "data": {
    "id": "6a1b...",
    "filename": "contrato-prestacao-servicos.pdf",
    "mimeType": "application/pdf",
    "characterCount": 14230,
    "chunkCount": 17,
    "createdAt": "2026-08-10T12:00:00.000Z"
  }
}
```

### Consultar documentos indexados

```bash
curl http://localhost:3000/api/documents
```

### Fazer uma pergunta

```bash
curl -X POST http://localhost:3000/api/questions \
  -H "Content-Type: application/json" \
  -d '{"question":"Qual é o prazo de rescisão previsto no contrato?","topK":4}'
```

```json
{
  "data": {
    "answer": "O prazo de rescisão previsto é de 30 dias.",
    "sources": [
      {
        "documentId": "6a1b...",
        "filename": "contrato-prestacao-servicos.pdf",
        "chunkIndex": 2,
        "score": 0.8431
      }
    ]
  }
}
```

No PowerShell, use `curl.exe` caso `curl` esteja associado a outro comando. Para evitar escape de JSON, o corpo também pode ser salvo em arquivo e enviado com `--data-binary "@pergunta.json"`.

## Como o RAG funciona aqui

1. O upload verifica o formato e extrai texto do arquivo.
2. O texto é fragmentado com sobreposição para não perder contexto nas bordas.
3. Cada fragmento recebe um embedding e é associado aos metadados do documento.
4. A pergunta também é transformada em embedding.
5. A busca de cosseno seleciona os `topK` fragments mais próximos.
6. O modelo recebe a pergunta e somente o contexto recuperado.
7. A resposta retorna junto das fontes que participaram da recuperação.

## Organização

```text
src/
  config/       # variáveis de ambiente e ajustes do pipeline
  controllers/  # adaptação entre HTTP e casos de uso
  middlewares/  # tratamento centralizado de erros
  rag/          # chunking e busca vetorial
  routes/       # contratos HTTP
  services/     # extração, embeddings, indexação e perguntas
  types/        # contratos do domínio
  utils/        # utilitários reutilizáveis
tests/          # testes unitários do núcleo RAG
```

## Verificação

```bash
npm test
npm run build
```

## Limites atuais e próximos passos

O índice é intencionalmente temporário: ele é reiniciado junto com o processo. A próxima evolução natural é persistir vetores e metadados em uma base vetorial, além de adicionar OCR para PDFs digitalizados. Autenticação e interface ficam fora deste recorte para manter o foco no núcleo de recuperação e resposta.
