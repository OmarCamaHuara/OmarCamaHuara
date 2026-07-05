# Worker do portfólio (Cloudflare)

Backend mínimo que protege as chaves de IA e faz proxy do feed do YouTube.
Especificação completa: `docs/06-chatbot-multi-ia.md` e `docs/05-youtube.md`.

## Rotas

| Rota | Método | Descrição |
|---|---|---|
| `/api/chat` | POST | `{ provider: 'gemini'\|'groq'\|'openai', messages: [...] }` → `{ reply }` |
| `/api/youtube` | GET | `{ videos: [{ id, title, published, thumbnail }] }` (cache 1h) |
| `/api/health` | GET | `{ ok, providers: { gemini, groq, openai } }` (secret presente = true) |

## Deploy (uma vez)

```bash
cd worker
npx wrangler login
npx wrangler deploy          # anote a URL: https://omar-portfolio-api.<subdominio>.workers.dev

# cadastre as chaves que tiver (todas opcionais — provider sem chave fica desabilitado no site):
npx wrangler secret put GEMINI_API_KEY    # grátis: https://aistudio.google.com/apikey
npx wrangler secret put GROQ_API_KEY      # grátis: https://console.groq.com/keys
npx wrangler secret put OPENAI_API_KEY    # paga:   https://platform.openai.com/api-keys
```

Depois preencha `CONFIG.workerUrl` em `src/config.js` com a URL do deploy.

Para o YouTube: preencha `YOUTUBE_CHANNEL_ID` (começa com `UC...`) no `wrangler.toml`
e rode `npx wrangler deploy` de novo. Como achar o ID: `docs/05-youtube.md`.

## Desenvolvimento local

```bash
cd worker && npx wrangler dev        # http://localhost:8787
# em src/config.js: workerUrl = 'http://localhost:8787'
```

## Testes (sem rede, sem chaves)

```bash
npm run test:worker
```
