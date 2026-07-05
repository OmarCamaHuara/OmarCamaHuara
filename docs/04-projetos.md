# 04 — Projetos: destaques manuais + repos do GitHub com infinite scroll

## Objetivo

Seção `#projects` com duas camadas: (1) **destaques manuais** com descrição rica (onde entram
os projetos de IA) e (2) **repos públicos automáticos** via API do GitHub com *infinite
scroll* real.

## Contexto

A API pública `api.github.com` não exige chave para leitura, mas tem rate limit de 60
req/h por IP — por isso cache em `sessionStorage` e fallback silencioso para "só destaques".

## Pré-requisitos

Milestone 03 concluído.

## Tarefas

### 1. `src/data/highlights.json`

```json
[
  {
    "title": "Nome do projeto",
    "description": { "pt": "…", "en": "…", "es": "…" },
    "tags": ["IA", "Vue", "Node"],
    "repoUrl": "https://github.com/OmarCamaHuara/…",
    "demoUrl": "",
    "ai": true
  }
]
```

- `ai: true` marca o card com um selo "🤖 AI" em `--grad-spider` — a vitrine de IA.
- Editar este arquivo é a única manutenção necessária para os destaques.

### 2. `src/lib/github.js`

```js
import { CONFIG } from '../config.js';

const PER_PAGE = 9;
const CACHE_KEY = 'gh-repos-v1';

export async function fetchRepoPage(page = 1) {
  const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}');
  if (cached[page]) return cached[page];
  const url = `https://api.github.com/users/${CONFIG.githubUsername}/repos` +
    `?sort=updated&per_page=${PER_PAGE}&page=${page}`;
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const repos = (await res.json())
    .filter((r) => !r.fork)
    .map((r) => ({
      name: r.name, description: r.description, url: r.html_url,
      language: r.language, stars: r.stargazers_count, updatedAt: r.updated_at,
    }));
  sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...cached, [page]: repos }));
  return repos;
}
```

Regras: filtrar forks; se a página vier vazia OU com menos de `PER_PAGE` itens brutos,
considerar fim da lista.

### 3. `src/sections/projects.js`

1. Renderizar os destaques de `highlights.json` primeiro (cards grandes, grid 2 colunas,
   com `.reveal`).
2. Abaixo, subtítulo "Todos os repositórios" (i18n) e o grid de cards automáticos
   (3 colunas desktop, 1 mobile). Card: nome, descrição, linguagem com um ponto colorido,
   ⭐ stars, link para o repo. Estilo: `--bg-elevated`, borda comic, hover com leve
   `translate` + sombra `--shadow-pop` e título com glitch rápido.
3. **Infinite scroll**: um elemento sentinela `<div class="projects-sentinel">` após o grid,
   observado por `IntersectionObserver`; ao intersectar, carrega a próxima página e move o
   sentinela para o fim. Estado de loading: um `.sticker` "Carregando…" (i18n). Ao acabar a
   lista, remover o sentinela e mostrar um `.burst` "THE END?" decorativo.
4. **Fallbacks:** se `fetchRepoPage(1)` lançar erro (offline/rate limit), esconder o bloco
   automático e logar `console.warn` — os destaques manuais continuam. Nunca mostrar erro cru
   ao visitante.

### 4. Linguagens → cores

Mapa mínimo em `projects.js` (JavaScript amarelo, TypeScript azul, Vue verde, Python azul
claro, PHP roxo, Java laranja, C# verde escuro, default `--ink-dim`). Ponto de 10px ao lado
do nome da linguagem.

## Critérios de aceitação

- [ ] Destaques de `highlights.json` aparecem antes dos repos automáticos; cards `ai: true`
      têm o selo AI.
- [ ] Repos reais do usuário carregam (9 por página) e novas páginas chegam ao rolar até o fim.
- [ ] Recarregar a página não refaz as chamadas já feitas (sessionStorage).
- [ ] Com a rede bloqueada (DevTools offline), a seção mostra só os destaques, sem erro no
      console além do `console.warn`.
- [ ] Forks não aparecem.

## Como testar

`npm run dev`; rolar até `#projects` e continuar rolando para ver a paginação; DevTools →
Network → Offline para o fallback; conferir `sessionStorage` na aba Application.
