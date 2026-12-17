# RAG Document Assistant

Faça perguntas sobre arquivos PDF e TXT e confira os trechos que a busca selecionou para cada resposta. A interface em **Streamlit** permite consultar um arquivo específico ou toda a coleção. A **API REST em FastAPI** oferece as mesmas operações para integração com outras aplicações.

[Execução local](#execução-local) · [Arquitetura](#arquitetura) · [API REST](#api-rest) · [Testes e avaliação](#testes-e-avaliação)

## Modos de consulta

| Modo | Como funciona | O que você recebe |
| --- | --- | --- |
| `local` | Conta palavras e usa hashing para criar vetores sem chamadas externas. | O trecho mais próximo da pergunta, mesmo quando a informação está ausente. |
| `openai` | Busca por similaridade semântica e envia os trechos recuperados ao modelo de linguagem. | Uma resposta gerada com base no contexto e a lista de fontes para conferência. |

Nos dois modos, cada fonte inclui o arquivo, o texto do trecho, sua posição e a similaridade de cosseno. Esse valor mede a proximidade entre vetores. Ele não indica a probabilidade de a resposta estar correta.

## Execução local

Requer Git e Docker com Compose. Os contêineres incluem Python 3.13, a API, a interface e o PostgreSQL com pgvector.

```bash
git clone https://github.com/ecob5/RAG_document_assistant.git
cd RAG_document_assistant
```

Na primeira execução, copie [`.env.example`](.env.example) para `.env`. Se já tiver um `.env`, preserve-o. Para experimentar sem chave de API, adicione esta linha ao arquivo:

```dotenv
RAG_MODE=local
```

Inicie os serviços na raiz do repositório.

```bash
docker compose up -d --build
```

1. Abra a [interface](http://localhost:8501) e envie um arquivo pela barra lateral.
2. Clique em **Indexar** e selecione o arquivo em **Pesquisar em**.
3. Faça uma pergunta e expanda as fontes abaixo da resposta para conferir os trechos.

Cada pergunta é independente. O histórico visível na tela não entra no contexto das próximas consultas.

Para encerrar os serviços, execute `docker compose down`. Os textos e vetores permanecem no volume do PostgreSQL. Evite a opção `-v` se quiser preservar os dados.

### Ativar a geração de respostas

Defina `RAG_MODE=openai` e preencha `OPENAI_API_KEY` no `.env`. Execute `docker compose up -d` para aplicar a configuração. O Compose usa `openai` por padrão quando o modo está ausente. Variáveis definidas no terminal têm prioridade sobre o arquivo.

A coleção é separada por modelo de embeddings. Ao mudar de modo ou de modelo de embeddings, indexe os arquivos na nova coleção. Alterar apenas o modelo de resposta não exige reindexação.

> No modo OpenAI, a indexação envia o texto dos documentos ao provedor. As consultas enviam a pergunta e os trechos recuperados. Essas operações podem gerar custos. Mantenha a chave fora do Git.

## Arquitetura

```mermaid
flowchart LR
    A["PDF ou TXT"] --> B["Extração e divisão do texto"]
    B --> C["Vetores dos trechos"]
    C --> D[("PostgreSQL + pgvector")]
    E["Pergunta"] --> F["Vetor da pergunta"]
    F --> G["Busca por cosseno"]
    D --> G
    G --> H["Trechos mais próximos"]
    H -->|local| I["Trecho literal e fontes"]
    H -->|openai| J["Modelo de linguagem"]
    J --> K["Resposta e fontes"]
```

A [API](app/main.py) recebe os arquivos e as perguntas. O [módulo RAG](app/rag.py) extrai o texto, cria trechos com sobreposição e integra o provedor. A [camada de dados](app/database.py) usa SQLAlchemy para armazenar os trechos e vetores de 1.536 dimensões no PostgreSQL.

| Variável | Padrão | Função |
| --- | --- | --- |
| `CHUNK_SIZE` | `1000` | Limite de caracteres por trecho |
| `CHUNK_OVERLAP` | `150` | Caracteres compartilhados entre trechos vizinhos |
| `TOP_K` | `4` | Quantidade de trechos quando a consulta omite `topK` |
| `EMBEDDING_MODEL` | `text-embedding-3-small` | Vetorização dos documentos e das perguntas |
| `LLM_MODEL` | `gpt-4.1-mini` | Geração da resposta |

Para usar outro provedor, configure `OPENAI_BASE_URL` e os nomes dos modelos. O serviço precisa aceitar as APIs de Embeddings e Responses e retornar vetores de 1.536 dimensões.

## API REST

A [documentação interativa](http://localhost:3000/docs) permite testar as rotas diretamente no navegador.

| Método | Rota | Operação |
| --- | --- | --- |
| GET | `/health` | Verifica a conexão com o banco e informa o modelo de embeddings ativo |
| POST | `/api/documents` | Indexa um arquivo enviado no campo multipart `file` |
| GET | `/api/documents` | Lista os documentos da coleção ativa |
| POST | `/api/questions` | Consulta a coleção ou um documento específico |
| DELETE | `/api/documents/{doc_id}` | Remove o documento e seus trechos |

### Primeira consulta com curl

Em Bash, o exemplo abaixo envia um TXT pela entrada padrão. Não é preciso criar um arquivo antes.

```bash
printf '%s' 'O prazo de devolução é de 17 dias após a entrega.' | \
  curl -F 'file=@-;filename=politica.txt;type=text/plain' http://localhost:3000/api/documents

curl -H 'Content-Type: application/json' \
  -d '{"question":"Qual é o prazo de devolução?","topK":1}' \
  http://localhost:3000/api/questions
```

Para consultar apenas o arquivo enviado, inclua `documentId` no JSON da pergunta com o valor de `data.id` devolvido no upload. A API aceita perguntas de 3 a 2.000 caracteres e `topK` de 1 a 20. O resultado contém `data.answer` e `data.sources`.

## Testes e avaliação

Com o banco em execução, use um ambiente virtual com Python 3.13 na raiz do repositório.

```bash
python -m pip install -r requirements.txt
python -m pytest -q
```

Os [testes automatizados](tests/test_api.py) verificam a sobreposição dos trechos e o fluxo de upload, consulta e exclusão. A integração usa PostgreSQL e pgvector reais, simula o provedor de IA e desfaz a transação ao final.

Para avaliar respostas reais, inicie a API no modo `openai` com saldo disponível e execute:

```bash
python evaluation/run.py
```

A [avaliação](evaluation/run.py) indexa um documento fictício e o remove ao final. Ela verifica dois aspectos:

- **Recuperação (Recall@1)** — em quantas das três perguntas com resposta o primeiro trecho contém a evidência esperada.
- **Resposta** — se os termos esperados aparecem nas respostas e se o modelo reconhece a ausência de informação na quarta pergunta.

Esses quatro casos ajudam a detectar regressões. A verificação por termos pode deixar passar afirmações incorretas.

## Limites de uso

- Até 10 MiB e 500 trechos por documento.
- TXT em UTF-8 e PDF com texto extraível. Digitalizações exigem OCR prévio.
- A aplicação não possui autenticação. O Compose restringe as portas ao computador local.
