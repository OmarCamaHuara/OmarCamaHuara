# 03 — Seções principais: nav, hero, sobre, skills, contato + scroll

## Objetivo

Implementar o conteúdo estático da página (hero, sobre, skills, contato), a navegação fixa
com scrollspy e o sistema de animações por scroll. Depois deste milestone o portfólio já é
apresentável — as integrações (04–07) só enriquecem.

## Pré-requisitos

Milestones 01 e 02 concluídos.

## Tarefas

### 1. `src/data/profile.json` — fonte única de conteúdo

```json
{
  "name": "Omar Camahuara",
  "handle": "OmarCamaHuara",
  "role": "Full-stack Developer & AI Enthusiast",
  "bio": { "pt": "…", "en": "…", "es": "…" },
  "funFact": { "pt": "…", "en": "…", "es": "…" },
  "skills": {
    "languages": ["JavaScript", "TypeScript", "Java", "C#", "PHP", "Python"],
    "frontend": ["Vue", "Nuxt", "HTML/CSS", "Bootstrap", "Vuetify"],
    "backend": ["Node", "Express", "Flask", "SuiteScript 2.0"],
    "aiTools": ["Claude API", "OpenAI API", "Gemini API", "Prompt Engineering", "LLM Apps"],
    "devops": ["AWS", "Docker", "Nginx", "Route53", "GitHub Actions"],
    "databases": ["MongoDB", "MySQL", "SQLite", "Firebase"]
  },
  "social": [
    { "label": "LinkedIn",  "url": "https://www.linkedin.com/in/omar-js/" },
    { "label": "Instagram", "url": "https://www.instagram.com/domar.js/" },
    { "label": "Telegram",  "url": "https://t.me/Omar28js" },
    { "label": "Facebook",  "url": "https://www.facebook.com/omar.js.8" },
    { "label": "GitHub",    "url": "https://github.com/OmarCamaHuara" }
  ],
  "email": "omar.js2023@gmail.com"
}
```

> Os links sociais acima vêm do README atual do perfil — manter sincronizados.
> `bio`/`funFact` são objetos por idioma; as seções escolhem via `i18n.current()`.

### 2. `src/lib/scroll.js` — reveal + scrollspy

Um único módulo com dois `IntersectionObserver`:

```js
export function initReveal() {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('is-visible')),
    { threshold: 0.15 }
  );
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

export function initScrollspy() {
  const links = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  const map = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      const link = map.get(e.target.id);
      if (link) link.classList.toggle('is-active', e.isIntersecting);
    }),
    { rootMargin: '-45% 0px -45% 0px' }
  );
  document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));
}
```

Elementos animáveis recebem `class="reveal"` no HTML. Para escalonar, usar
`style="transition-delay: .1s"` (ou classes `.reveal-delay-1/2/3`).

### 3. Nav (`.site-nav` no `index.html`)

- Logo/tag "OMAR" em `--font-graffiti`.
- Links âncora: Sobre, Skills, Projetos, IA, Vídeos, Contato (com `data-i18n`).
- Botões de idioma `PT | EN | ES` (comportamento no milestone 08 — aqui só o markup
  `<button class="lang-btn" data-lang="pt">PT</button>` etc.).
- Em mobile (< 720px): nav vira barra horizontal rolável (`overflow-x: auto`) — simples e
  sem JS de menu hambúrguer.

### 4. Hero (`src/sections/hero.js` + markup)

- Nome **OMAR CAMAHUARA** enorme com `class="glitch"` e `data-text` igual ao texto,
  fonte `--font-graffiti`, tamanho `clamp(3rem, 12vw, 8rem)`.
- Subtítulo com o `role` do `profile.json` e uma linha de tagline (i18n).
- Fundo: gradiente radial escuro + overlay `.halftone`; 2–3 `.burst` decorativos
  ("THWIP!", "HEY!") posicionados nas bordas com `aria-hidden`.
- Indicador de scroll (seta ↓ pulsando) linkando para `#about`.
- O módulo JS só aplica o efeito de "digitação glitch" opcional; todo o conteúdo já está
  no HTML (SEO).

### 5. Sobre (`about`)

- Grid 2 colunas (1 em mobile): texto (bio + fun fact do `profile.json`) e um "card retrato".
- Retrato: usar `https://github.com/OmarCamaHuara.png` (avatar do GitHub) com moldura
  `border: var(--border-comic)`, `box-shadow: var(--shadow-pop)`, overlay `.halftone` e
  leve rotação. Sem upload de foto necessário.
- `about.js` injeta bio/funFact no idioma atual e re-renderiza quando o idioma muda
  (escutar evento `langchange`, ver milestone 08).

### 6. Skills (`skills`)

- Para cada grupo de `profile.skills`, um bloco com subtítulo (i18n) e as techs como
  `.sticker` (rotações alternadas). Grupo `aiTools` ganha borda em `--grad-spider`
  (destaque de IA — é o que recrutadores devem ver primeiro).
- `skills.js` renderiza a partir do JSON — adicionar skill = editar `profile.json`.

### 7. Contato (`contact`)

- Frase de chamada (i18n) + email como link `mailto:` estilizado como tag de graffiti.
- Links sociais do `profile.json` como `.sticker` grandes.
- `contact.js` renderiza a partir do JSON.

### 8. `src/main.js`

```js
// depois dos imports de CSS/fontes
import { initReveal, initScrollspy } from './lib/scroll.js';
import * as hero from './sections/hero.js';
// … demais seções
[hero, about, skills, contact /*, …*/].forEach((s) => s.init());
initReveal();
initScrollspy();
```

## Critérios de aceitação

- [ ] Página inteira navegável por scroll e pela nav (âncoras suaves).
- [ ] Scrollspy destaca o link da seção visível.
- [ ] Elementos `.reveal` aparecem ao entrar na viewport (e ficam visíveis com reduce-motion).
- [ ] Hero mostra o nome com glitch; avatar do GitHub carrega no Sobre.
- [ ] Skills e Contato renderizam 100% a partir de `profile.json`.
- [ ] Layout íntegro em 375px e 1280px (sem scroll horizontal).

## Como testar

`npm run dev`; testar teclado (Tab pela nav e links), DevTools device toolbar em 375px,
e reduce-motion emulado.
