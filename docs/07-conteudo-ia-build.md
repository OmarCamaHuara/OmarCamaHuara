# 07 — Conteúdo gerado por IA no build (GitHub Action + Gemini)

## Objetivo

Seção `#ai-insights` cujo conteúdo é **gerado por IA automaticamente**: uma GitHub Action
semanal busca a atividade pública recente do Omar no GitHub, pede ao Gemini um resumo
criativo e comita o resultado em `src/data/ai-generated.json`. Demonstra automação + IA
na prática — e a própria seção conta isso ao visitante.

## Contexto

- A API pública de eventos (`api.github.com/users/OmarCamaHuara/events/public`) não exige
  chave dentro da Action (usa `GITHUB_TOKEN` automático para evitar rate limit).
- O Gemini tem tier gratuito (chave em https://aistudio.google.com/apikey) — secret
  `GEMINI_API_KEY` no repositório.
- **Sem a secret, a Action encerra com sucesso sem alterar nada** e o site usa o último
  JSON versionado (ou o fallback inicial).

## Pré-requisitos

Milestone 01 concluído (estrutura + Actions).

## Tarefas

### 1. Schema de `src/data/ai-generated.json`

```json
{
  "generatedAt": "2026-07-05T00:00:00Z",
  "model": "gemini-2.0-flash",
  "headline": { "pt": "…", "en": "…", "es": "…" },
  "summary": { "pt": "…", "en": "…", "es": "…" },
  "highlights": [ { "pt": "…", "en": "…", "es": "…" } ]
}
```

O repo versiona um conteúdo inicial escrito à mão (fallback permanente) — o arquivo nunca
pode ficar `{}` vazio.

### 2. `scripts/generate-ai-content.mjs`

Script Node (sem dependências, `fetch` nativo):

1. Ler `GEMINI_API_KEY` de `process.env`; se ausente → `console.log('skip')` e `exit 0`.
2. Buscar até 100 eventos públicos do usuário; agregar: repos tocados, nº de pushes,
   linguagens dos repos, PRs/issues abertos.
3. Prompt ao Gemini (endpoint e auth iguais aos do milestone 06): "Você escreve a seção
   'AI Insights' do portfólio do Omar… gere JSON com headline curta, summary (2–3 frases,
   1ª pessoa) e 2–4 highlights, cada campo nos idiomas pt, en e es. Responda SÓ o JSON."
   Usar `generationConfig: { responseMimeType: 'application/json' }` para saída limpa.
4. Validar o shape (headline/summary/highlights com os 3 idiomas); inválido → `exit 1`
   **sem** sobrescrever o arquivo.
5. Gravar `src/data/ai-generated.json` com `generatedAt` atual.

### 3. `.github/workflows/ai-content.yml`

```yaml
name: Generate AI content

on:
  schedule:
    - cron: '0 6 * * 1'   # segundas 06:00 UTC
  workflow_dispatch:

permissions:
  contents: write

jobs:
  generate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: node scripts/generate-ai-content.mjs
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      - name: Commit if changed
        run: |
          git config user.name 'github-actions[bot]'
          git config user.email 'github-actions[bot]@users.noreply.github.com'
          git add src/data/ai-generated.json
          git diff --cached --quiet || git commit -m 'chore: refresh AI-generated content'
          git push
```

> O push na `main` dispara o `deploy.yml` automaticamente — o site se atualiza sozinho.

### 4. `src/sections/ai-insights.js`

- Importar o JSON direto (`import data from '../data/ai-generated.json'` — o Vite embute).
- Renderizar: headline em `--font-display`, summary, highlights como lista com marcadores
  spray; rodapé pequeno i18n: "✨ Gerado por {model} em {data}" (data via
  `Intl.DateTimeFormat` no idioma atual) — transparência de que é conteúdo de IA.
- Reagir ao evento `langchange` (milestone 08).

## Critérios de aceitação

- [ ] `node scripts/generate-ai-content.mjs` sem `GEMINI_API_KEY` termina com exit 0 e não
      altera o JSON.
- [ ] Com chave válida (teste manual), o JSON é regravado com os 3 idiomas e o site mostra
      o novo conteúdo após build.
- [ ] Workflow válido; `workflow_dispatch` permite rodar manualmente.
- [ ] A seção renderiza o fallback versionado por padrão, nos 3 idiomas.

## Como testar

```bash
node scripts/generate-ai-content.mjs             # deve pular (skip) sem chave
GEMINI_API_KEY=xxx node scripts/generate-ai-content.mjs  # teste real opcional
npm run dev                                       # conferir a seção
```

## Passos manuais do Omar

1. Criar chave gratuita do Gemini em https://aistudio.google.com/apikey.
2. No repo: **Settings → Secrets and variables → Actions → New repository secret** →
   `GEMINI_API_KEY`.
3. Rodar o workflow uma vez em **Actions → Generate AI content → Run workflow**.
