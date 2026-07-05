# 00 — Visão Geral do Projeto

> **Leia este documento antes de qualquer milestone.** Ele define a arquitetura, o design system
> e as convenções que TODOS os milestones (01–08) seguem. Cada milestone é autossuficiente,
> mas este arquivo é a fonte da verdade compartilhada.

## O que é este projeto

Portfólio pessoal de **Omar Camahuara** (`github.com/OmarCamaHuara`), construído dentro do
repositório especial de perfil do GitHub (`OmarCamaHuara/OmarCamaHuara`).

- **Público-alvo:** recrutadores e futuros parceiros de projetos.
- **Objetivo:** demonstrar habilidades com desenvolvimento web e **integrações de IA** de forma
  visual e interessante.
- **Formato:** página única (one-page) com scroll contínuo e animações disparadas pelo scroll.
  A lista de repositórios usa *infinite scroll* de verdade.
- **Identidade visual:** Spider-Verse / Miles Morales (filme *Across the Spider-Verse*) —
  graffiti + tecnologia: glitch RGB, halftone (pontos Ben-Day), spray, stickers, neon sobre
  fundo quase-preto.

## Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│  GitHub Pages (estático)                                    │
│  https://omarcamahuara.github.io/OmarCamaHuara/             │
│                                                             │
│  Vite + HTML/CSS/JS puro (sem framework)                    │
│  index.html (skeleton semântico) + módulos ES em src/       │
└──────────────┬───────────────────────────┬──────────────────┘
               │                           │
               ▼                           ▼
┌──────────────────────────┐   ┌──────────────────────────────┐
│ APIs públicas (sem chave)│   │ Cloudflare Worker (worker/)  │
│ - api.github.com (repos) │   │ - POST /api/chat  → Gemini / │
└──────────────────────────┘   │   Groq / OpenAI (chaves em   │
                               │   secrets do Worker)         │
┌──────────────────────────┐   │ - GET /api/youtube → RSS do  │
│ GitHub Actions           │   │   canal, cache 1h            │
│ - deploy.yml → Pages     │   └──────────────────────────────┘
│ - ai-content.yml → gera  │
│   src/data/ai-generated  │
│   .json com Gemini       │
└──────────────────────────┘
```

**Regra de ouro: o site NUNCA quebra sem backend.** Toda integração externa tem fallback:

| Integração | Sem configuração | Configurada |
|---|---|---|
| Chat multi-IA | **Modo demo** com respostas simuladas | Chama `CONFIG.workerUrl/api/chat` |
| YouTube | Seção mostra aviso "em breve" (ou fica oculta) | Grid de vídeos via `CONFIG.workerUrl/api/youtube` |
| AI Insights | Fallback estático de `ai-generated.json` versionado | Action semanal regenera o JSON |
| Repos GitHub | Se a API falhar/limitar, mostra só os destaques manuais | Lista paginada com infinite scroll |

## Stack e por quê

| Peça | Escolha | Motivo |
|---|---|---|
| Build | **Vite** (template vanilla) | Zero framework, build rápido, fácil para qualquer IA manter |
| UI | HTML semântico + módulos ES + CSS puro | Sem dependências de runtime; SEO bom (conteúdo no HTML) |
| Fontes | `@fontsource/*` (self-hosted no build) | Sem chamadas ao Google Fonts em produção |
| Hospedagem | GitHub Pages via Actions | Grátis, automático a cada push na `main` |
| Backend | Cloudflare Worker (plano free) | Protege as chaves de IA; CORS restrito; deploy com `wrangler` |
| i18n | JSONs em `src/i18n/` + atributos `data-i18n` | PT (padrão), EN, ES |

## Estrutura de pastas

```
/
├── README.md                  # perfil GitHub (redesign, aponta para o site)
├── index.html                 # entrada do Vite — skeleton de TODAS as seções
├── vite.config.js             # base: '/OmarCamaHuara/'
├── package.json
├── docs/                      # estes milestones
├── public/
│   └── (favicons, og-image, assets estáticos copiados como estão)
├── src/
│   ├── main.js                # importa CSS, fontes e inicializa todas as seções
│   ├── config.js              # CONFIG central (ver abaixo)
│   ├── styles/
│   │   ├── tokens.css         # design tokens (cores, fontes, espaçamentos)
│   │   ├── base.css           # reset, tipografia, layout base, nav
│   │   ├── effects.css        # glitch, halftone, spray, sticker, comic
│   │   └── sections.css       # estilos por seção
│   ├── sections/              # 1 módulo por seção, todos com export init()
│   │   ├── hero.js  about.js  skills.js  projects.js
│   │   ├── chat.js  ai-insights.js  youtube.js  contact.js
│   ├── lib/
│   │   ├── i18n.js            # dicionários, toggle, applyTranslations()
│   │   ├── scroll.js          # reveal on scroll + scrollspy (IntersectionObserver)
│   │   └── github.js          # fetch paginado dos repos públicos
│   ├── i18n/
│   │   ├── pt.json  en.json  es.json
│   └── data/
│       ├── profile.json       # bio, skills, links sociais — fonte única de conteúdo
│       ├── highlights.json    # projetos em destaque (manuais)
│       └── ai-generated.json  # gerado pela Action (07); versionado com fallback
├── scripts/
│   └── generate-ai-content.mjs  # usado pela Action ai-content.yml
├── worker/                    # Cloudflare Worker (deploy manual do Omar)
│   ├── src/index.js  wrangler.toml  README.md  test/worker.test.mjs
└── .github/workflows/
    ├── deploy.yml             # build + deploy no GitHub Pages
    └── ai-content.yml         # cron semanal de conteúdo IA
```

## `src/config.js` — configuração central

Toda configuração editável pelo Omar vive num único arquivo, com placeholders explícitos:

```js
export const CONFIG = {
  githubUsername: 'OmarCamaHuara',
  siteUrl: 'https://omarcamahuara.github.io/OmarCamaHuara/',
  // URL do Cloudflare Worker depois do deploy (milestone 06). Vazio = chat em modo demo
  // e seção YouTube em modo aviso.
  workerUrl: '',
  // ID do canal do YouTube (começa com "UC..."). Como obter: milestone 05.
  youtubeChannelId: '',
};
```

## Design tokens (resumo — código completo no milestone 02)

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#0B0B14` | fundo quase-preto |
| `--ink` | `#F4F2FF` | texto principal |
| `--miles-red` | `#E1284C` | destaque primário (vermelho Miles) |
| `--electric` | `#00F0FF` | azul elétrico (links, glitch) |
| `--neon-purple` | `#B026FF` | roxo neon (gradientes) |
| `--glitch-pink` | `#FF2ECC` | rosa glitch (RGB split) |
| `--spray-yellow` | `#F5E663` | amarelo spray (onomatopeias, tags) |
| `--font-graffiti` | `'Sedgwick Ave Display'` | nome/tags graffiti |
| `--font-display` | `'Bangers'` | títulos de seção (comic) |
| `--font-body` | `'Space Grotesk'` | corpo/tech |

## Convenções de código

1. **Módulos de seção:** cada arquivo em `src/sections/` exporta `init()` (idempotente); o
   `main.js` chama todos. Nenhum módulo pode lançar exceção não tratada — falha de rede
   loga `console.warn` e ativa o fallback.
2. **CSS:** custom properties de `tokens.css`; classes em kebab-case prefixadas pela seção
   (`.projects-card`, `.chat-bubble`). Nada de `!important`.
3. **i18n:** todo texto visível tem `data-i18n="chave.caminho"` no HTML e entrada nos 3 JSONs.
   PT é o texto hardcoded no HTML (fallback). Ver milestone 08.
4. **Acessibilidade:** HTML semântico (`<section>`, `<nav>`, headings em ordem), foco visível,
   `prefers-reduced-motion` desativa TODAS as animações decorativas.
5. **Sem libs de runtime.** Dependências npm só de build (`vite`, `@fontsource/*`).
6. **Commits:** mensagens curtas em inglês no imperativo (`add hero glitch effect`).

## Como rodar

```bash
npm install
npm run dev        # dev server em http://localhost:5173/OmarCamaHuara/
npm run build      # gera dist/
npm run preview    # serve o build
```

## Ordem dos milestones

| # | Arquivo | Entrega | Depende de |
|---|---|---|---|
| 01 | `01-fundacao.md` | Vite + estrutura + deploy Pages | — |
| 02 | `02-design-system.md` | tokens, fontes, efeitos Spider-Verse | 01 |
| 03 | `03-secoes-principais.md` | nav, hero, sobre, skills, contato, scroll | 02 |
| 04 | `04-projetos.md` | GitHub API + destaques + infinite scroll | 03 |
| 05 | `05-youtube.md` | seção YouTube + rota do Worker | 03 (e 06 p/ Worker) |
| 06 | `06-chatbot-multi-ia.md` | Worker completo + UI do chat | 03 |
| 07 | `07-conteudo-ia-build.md` | Action que gera conteúdo com Gemini | 01 |
| 08 | `08-i18n-e-polish.md` | PT/EN/ES, SEO, a11y, performance, README | 03–07 |

## Definition of Done global

- `npm run build` sem erros nem warnings novos.
- Página funciona **sem** Worker, sem secrets e sem canal YouTube configurado.
- Visual coerente com o design system (02) em desktop (1280px+) e mobile (375px).
- Sem erros no console do navegador no fluxo feliz.
- Textos novos presentes em `pt.json`, `en.json` e `es.json`.
