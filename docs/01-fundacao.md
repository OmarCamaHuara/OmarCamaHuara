# 01 — Fundação: Vite, estrutura e deploy no GitHub Pages

## Objetivo

Criar o esqueleto do projeto (Vite vanilla), a estrutura de pastas definida no
`00-visao-geral.md` e o deploy automático no GitHub Pages via GitHub Actions.

## Contexto

O repo é o repo especial de perfil (`OmarCamaHuara/OmarCamaHuara`). O GitHub Pages servirá o
site em `https://omarcamahuara.github.io/OmarCamaHuara/` — por isso o Vite precisa de
`base: '/OmarCamaHuara/'`. O `README.md` continua na raiz e segue sendo o README do perfil.

## Pré-requisitos

- Node 20+ e npm.
- Leitura do `docs/00-visao-geral.md`.

## Tarefas

### 1. Inicializar o projeto npm + Vite

Criar `package.json` na raiz:

```json
{
  "name": "omarcamahuara-portfolio",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

Instalar dependências de build (nenhuma de runtime):

```bash
npm install -D vite
npm install @fontsource/bangers @fontsource/sedgwick-ave-display @fontsource/space-grotesk
```

> `@fontsource/*` entra como dependência normal porque é importado pelo `main.js`,
> mas só afeta o bundle de CSS/fontes — não há JS de terceiros em runtime.

### 2. `vite.config.js`

```js
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/OmarCamaHuara/',
});
```

### 3. `index.html` — skeleton semântico

Criar na raiz com:

- `<html lang="pt-BR">`, meta viewport, `<title>` e meta description (o SEO completo é
  refinado no milestone 08).
- `<nav class="site-nav">` fixa com links âncora para cada seção e o toggle de idioma.
- Uma `<section>` vazia (só com `id`, `class` e um `<h2>`) para cada bloco, nesta ordem:

| id | Seção | Milestone que a implementa |
|---|---|---|
| `hero` | Hero com nome glitch | 03 |
| `about` | Sobre | 03 |
| `skills` | Skills/stack | 03 |
| `projects` | Projetos (destaques + repos) | 04 |
| `chat` | IA Playground (chatbot) | 06 |
| `ai-insights` | Conteúdo gerado por IA | 07 |
| `youtube` | Vídeos do canal | 05 |
| `contact` | Contato | 03 |

- Antes de `</body>`: `<script type="module" src="/src/main.js"></script>`.

### 4. Estrutura `src/`

Criar os arquivos mínimos (conteúdo real vem nos próximos milestones):

- `src/main.js` — importa os CSS, as fontes e chama `init()` de cada seção.
- `src/config.js` — copiar exatamente o bloco de `00-visao-geral.md`.
- `src/styles/tokens.css`, `base.css`, `effects.css`, `sections.css` (podem começar vazios).
- `src/data/profile.json`, `highlights.json`, `ai-generated.json` (podem começar com `{}`).

### 5. Workflow de deploy — `.github/workflows/deploy.yml`

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

### 6. `.gitignore`

```
node_modules/
dist/
.DS_Store
```

## Critérios de aceitação

- [ ] `npm run dev` abre a página em `http://localhost:5173/OmarCamaHuara/` com todas as
      seções presentes (mesmo vazias) e sem erros no console.
- [ ] `npm run build` gera `dist/` sem erros; os caminhos em `dist/index.html` começam com
      `/OmarCamaHuara/`.
- [ ] `deploy.yml` passa no lint de Actions (sintaxe válida).
- [ ] `README.md` do perfil não foi removido.

## Como testar

```bash
npm ci && npm run build && npm run preview
# abrir http://localhost:4173/OmarCamaHuara/ e conferir as seções e o console
```

## Passos manuais do Omar (uma vez, após merge na main)

1. No GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Fazer merge/push na `main` e aguardar o workflow "Deploy to GitHub Pages".
3. Confirmar o site em `https://omarcamahuara.github.io/OmarCamaHuara/`.
