# RAG Document Assistant

Essa é uma API simples que recebe arquivos e deixa fazer perguntas sobre eles usando RAG. A ideia aqui foi entender o fluxo inteiro: pegar o texto, quebrar em partes, transformar em embeddings, procurar o que faz sentido para a pergunta e mandar isso como contexto para o modelo.

Por enquanto ela aceita `.txt` e `.pdf`. Os dados ficam só na memória, então ao reiniciar o servidor os documentos somem. Para o escopo do projeto, achei mais simples deixar assim do que já colocar banco e infraestrutura no meio.

## O que usei

- Node.js, Express e TypeScript
- OpenAI SDK para embeddings e resposta
- Multer para upload
- `pdf-parse` para ler PDF
- Zod para validar o corpo das requisições

## Rodando localmente

Precisa ter Node 20+ e uma chave de API da OpenAI (ou de outro serviço compatível).

```bash
npm install
```

Depois copia o arquivo de ambiente:

```bash
# macOS/Linux
cp .env.example .env

# PowerShell
Copy-Item .env.example .env
```

No `.env`, coloca a chave em `OPENAI_API_KEY` e roda:

```bash
npm run dev
```

Vai subir em `http://localhost:3000`.

Se quiser gerar a versão compilada:

```bash
npm run build
npm start
```

## Variáveis

| Variável | Para que serve |
| --- | --- |
| `PORT` | Porta do servidor. O padrão é `3000`. |
| `OPENAI_API_KEY` | Chave da API. |
| `OPENAI_BASE_URL` | Só precisa preencher se usar outro provedor. |
| `LLM_MODEL` | Modelo usado para montar a resposta. |
| `EMBEDDING_MODEL` | Modelo usado para criar os vetores. |
| `CHUNK_SIZE` | Tamanho aproximado de cada pedaço do texto. |
| `CHUNK_OVERLAP` | Parte que se repete entre dois pedaços. |
| `TOP_K` | Quantos trechos vão para o contexto da pergunta. |

Os valores padrão estão no `.env.example`.

## Endpoints

### Ver se está no ar

```bash
curl http://localhost:3000/health
```

### Mandar um documento

O campo do arquivo precisa se chamar `file`.

```bash
curl -X POST http://localhost:3000/api/documents \
  -F "file=@./meu-arquivo.pdf"
```

### Ver os documentos carregados

```bash
curl http://localhost:3000/api/documents
```

### Fazer uma pergunta

```bash
curl -X POST http://localhost:3000/api/questions \
  -H "Content-Type: application/json" \
  -d '{"question":"Qual é o prazo citado no documento?"}'
```

A resposta vem com o texto gerado e uma lista de fontes. Cada fonte mostra de qual arquivo veio o trecho, qual o número do chunk e a relevância encontrada.

## Como está organizado

```text
src/
  controllers/  # recebe as requisições
  routes/       # define os endpoints
  services/     # upload, embeddings e perguntas
  rag/          # divide o texto e faz a busca por vetores
  types/        # tipos usados no projeto
  utils/        # funções menores e tratamento de erro
```

## Fluxo

1. Faz upload do documento.
2. A API extrai o texto e divide em chunks.
3. Cada chunk vira um embedding e fica salvo em memória.
4. Quando chega uma pergunta, ela também vira embedding.
5. A API pega os chunks mais parecidos e envia junto com a pergunta para o modelo.

## Testes

```bash
npm test
```

Tem testes básicos para a divisão do texto e para a ordenação da busca vetorial.

## Coisas que ainda dariam para melhorar

- Guardar os vetores em um banco para não perder os documentos ao reiniciar.
- Colocar OCR para PDF escaneado.
- Adicionar autenticação se a API for ficar pública.
