# 06 — Chatbot multi-IA + Cloudflare Worker

## Objetivo

Seção `#chat` ("IA Playground") onde o visitante conversa com uma IA que apresenta o Omar,
com **seletor de modelo**: Gemini (Google), Llama (Groq) e GPT (OpenAI). As chaves ficam
protegidas num **Cloudflare Worker** (`worker/`), nunca no front-end.

## Contexto

GitHub Pages é estático — qualquer chave no bundle seria pública. O Worker é o único backend
do projeto e também serve a rota `/api/youtube` (milestone 05). Plano free da Cloudflare:
100k requisições/dia, suficiente de sobra.

**Sem Worker configurado (`CONFIG.workerUrl === ''`), o chat roda em MODO DEMO** com
respostas simuladas — o visitante ainda vê a UI funcionando e um aviso discreto.

## Pré-requisitos

- Milestone 03 concluído.
- Contas/chaves (passos manuais no fim): Cloudflare (free), Google AI Studio (Gemini, free),
  Groq (free), OpenAI (paga, opcional).

## Tarefas — Worker (`worker/`)

### 1. `worker/wrangler.toml`

```toml
name = "omar-portfolio-api"
main = "src/index.js"
compatibility_date = "2026-06-01"

[vars]
ALLOWED_ORIGIN = "https://omarcamahuara.github.io"
YOUTUBE_CHANNEL_ID = ""   # UC… (milestone 05)
```

Secrets (NUNCA no toml): `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY` — via
`wrangler secret put <NOME>`.

### 2. `worker/src/index.js` — contrato das rotas

**`POST /api/chat`** — request:

```json
{ "provider": "gemini" | "groq" | "openai",
  "messages": [ { "role": "user" | "assistant", "content": "…" } ] }
```

Response 200: `{ "reply": "texto da resposta" }`.
Erros: 400 (payload inválido), 403 (origem não permitida), 429 (rate limit),
503 `{ "error": "provider_unavailable" }` (sem chave para o provider ou upstream falhou).

Implementação:

- **CORS:** responder `OPTIONS` com `Access-Control-Allow-Origin` = `ALLOWED_ORIGIN`
  (e `http://localhost:5173` quando a origem da request for localhost, para dev).
  Requests de outras origens → 403.
- **System prompt:** constante `SYSTEM_PROMPT` no Worker com o perfil do Omar (resumo de
  `src/data/profile.json`: quem é, stack, projetos, contato) + instruções: responder no
  idioma do visitante, ser conciso (máx. ~120 palavras), só falar sobre o Omar e temas
  técnicos relacionados, recusar outros assuntos com bom humor.
- **Limites:** máx. 12 mensagens por request, máx. 2000 chars por mensagem,
  `max_tokens`/equivalente ≈ 512 na chamada upstream.
- **Rate limit** simples por IP (sem KV): `Map` global `ip → timestamps`, janela de 60s,
  máx. 10 requests. (Reset a cada cold start é aceitável para um portfólio.)
- **Providers** (todos via `fetch`, sem SDK):

| provider | Endpoint | Modelo | Auth |
|---|---|---|---|
| `gemini` | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent` | gemini-2.0-flash | header `x-goog-api-key` |
| `groq` | `https://api.groq.com/openai/v1/chat/completions` | `llama-3.3-70b-versatile` | `Authorization: Bearer` |
| `openai` | `https://api.openai.com/v1/chat/completions` | `gpt-4o-mini` | `Authorization: Bearer` |

  Groq e OpenAI usam o mesmo formato (OpenAI-compatible): `messages` com o system prompt
  como primeira mensagem `role: "system"`. Gemini usa `contents` com `role: "user"|"model"`
  e `systemInstruction`. Normalizar a resposta dos três para `{ reply }`.
- Se a secret do provider pedido não existir → 503 `provider_unavailable` (o front
  desabilita a opção no seletor na primeira falha).

**`GET /api/youtube`** — ver especificação no milestone 05.

**`GET /api/health`** — `{ "ok": true, "providers": { "gemini": true, "groq": false, … } }`
(booleans = secret presente). O front usa para habilitar/desabilitar opções do seletor.

### 3. Teste local do Worker — `worker/test/worker.test.mjs`

Teste Node (sem deploy, sem chaves): importa o handler `fetch` do Worker e verifica
CORS/403, payload inválido/400, provider sem chave/503 e `/api/health`. Rodar com
`npm run test:worker`.

## Tarefas — Front-end (`src/sections/chat.js`)

1. UI dentro de `#chat`: janela de conversa estilo "explosão de quadrinho" (borda comic,
   fundo `--bg-elevated`, halftone sutil), bolhas do visitante à direita
   (borda `--electric`) e da IA à esquerda (borda `--miles-red`, avatar 🕷️/🤖).
2. **Seletor de modelo:** 3 `.sticker`-botões — "Gemini ⚡", "Llama 🚀 (Groq)",
   "GPT 🧠" — com estado ativo (borda `--grad-spider`). Consultar `/api/health` para
   desabilitar providers sem chave (tooltip i18n "indisponível").
3. Form com input + botão enviar (submit por Enter). Enquanto espera: indicador de
   "digitando" com 3 pontos pulsando. Erros 429/503 → mensagem amigável i18n na conversa.
4. Histórico mantido em memória (array `messages`), enviado inteiro a cada request
   (limitado às últimas 12 mensagens).
5. **Modo demo** (`CONFIG.workerUrl === ''`): banner discreto i18n
   `chat.demoNotice` ("Modo demo — respostas simuladas") e respostas locais: função
   `demoReply(text)` que devolve, com delay de ~800ms, respostas pré-escritas sobre o Omar
   (3–4 variações por idioma, cobrindo "quem é", "skills", "contato", fallback genérico).
   A UI é idêntica ao modo real — o objetivo é o visitante experimentar a interface.
6. Primeira mensagem automática da IA ao abrir a seção (i18n `chat.greeting`).

## Critérios de aceitação

- [ ] Modo demo: conversa funciona sem nenhuma configuração, com banner visível.
- [ ] `npm run test:worker` passa.
- [ ] Com `wrangler dev` + uma chave real de Gemini ou Groq: resposta real aparece na UI,
      trocar de provider funciona, provider sem chave aparece desabilitado.
- [ ] Nenhuma chave aparece no bundle (`grep -ri "sk-\|AIza" dist/` vazio).
- [ ] Request de origem estranha ao Worker recebe 403.

## Como testar

```bash
npm run test:worker                 # contrato do Worker, sem rede
cd worker && npx wrangler dev       # http://localhost:8787
# em src/config.js: workerUrl = 'http://localhost:8787' → npm run dev → testar o chat
```

## Passos manuais do Omar (deploy do Worker, uma vez)

1. Criar conta free em https://dash.cloudflare.com.
2. `cd worker && npx wrangler login && npx wrangler deploy` → anotar a URL
   (`https://omar-portfolio-api.<subdominio>.workers.dev`).
3. Cadastrar as chaves que tiver:
   `npx wrangler secret put GEMINI_API_KEY` (grátis em https://aistudio.google.com/apikey),
   `npx wrangler secret put GROQ_API_KEY` (grátis em https://console.groq.com/keys),
   `npx wrangler secret put OPENAI_API_KEY` (opcional, paga).
4. Preencher `CONFIG.workerUrl` em `src/config.js` com a URL do passo 2, commit e push.
