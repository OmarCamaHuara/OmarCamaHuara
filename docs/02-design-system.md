# 02 — Design System Spider-Verse (tokens, fontes, efeitos)

## Objetivo

Implementar a identidade visual Miles Morales / *Across the Spider-Verse*: graffiti + tech.
Entregas: `src/styles/tokens.css`, `base.css`, `effects.css` e as fontes self-hosted.

## Contexto

O filme mistura estética de rua (graffiti, spray, stickers, colagem) com linguagem de
quadrinhos impressos (halftone/pontos Ben-Day, offset de impressão CMYK = "glitch" RGB) e
neon urbano. Traduzimos isso em CSS puro — sem imagens pesadas nem libs de animação.

## Pré-requisitos

- Milestone 01 concluído.
- Fontes instaladas: `@fontsource/bangers`, `@fontsource/sedgwick-ave-display`,
  `@fontsource/space-grotesk`.

## Tarefas

### 1. Fontes — importar no `src/main.js`

```js
import '@fontsource/sedgwick-ave-display'; // graffiti (nome, tags)
import '@fontsource/bangers';              // comic display (títulos de seção)
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css'; // corpo tech
```

### 2. `src/styles/tokens.css`

```css
:root {
  /* Cores Spider-Verse */
  --bg: #0b0b14;
  --bg-elevated: #14141f;
  --ink: #f4f2ff;
  --ink-dim: #a7a3c2;
  --miles-red: #e1284c;
  --electric: #00f0ff;
  --neon-purple: #b026ff;
  --glitch-pink: #ff2ecc;
  --spray-yellow: #f5e663;
  --grad-spider: linear-gradient(135deg, var(--miles-red), var(--neon-purple) 55%, var(--electric));

  /* Tipografia */
  --font-graffiti: 'Sedgwick Ave Display', cursive;
  --font-display: 'Bangers', cursive;
  --font-body: 'Space Grotesk', system-ui, sans-serif;

  /* Espaçamento e formas */
  --space-1: 0.5rem; --space-2: 1rem; --space-3: 2rem; --space-4: 4rem; --space-5: 8rem;
  --radius: 12px;
  --tilt: -2deg;                 /* rotação padrão de stickers/cards */
  --shadow-pop: 6px 6px 0 rgba(0, 0, 0, 0.55);  /* sombra chapada de quadrinho */
  --border-comic: 3px solid var(--ink);
}
```

### 3. `src/styles/base.css`

- Reset mínimo (`box-sizing`, margens zeradas, `img { max-width: 100% }`).
- `body`: `background: var(--bg); color: var(--ink); font-family: var(--font-body);`
  e `overflow-x: hidden` (efeitos de glitch deslocam elementos alguns px).
- `html { scroll-behavior: smooth; }`.
- Headings de seção (`.section-title`): `font-family: var(--font-display)`,
  `letter-spacing: 0.04em`, tamanho fluido `clamp(2rem, 6vw, 3.5rem)`, com um
  "sublinhado spray" (pseudo-elemento com gradiente `--grad-spider` levemente rotacionado).
- Layout: cada `section` com `max-width: 72rem`, `margin-inline: auto`,
  `padding: var(--space-5) var(--space-3)` — o scroll longo é parte da experiência.
- Nav fixa `.site-nav`: fundo `rgba(11,11,20,0.8)` + `backdrop-filter: blur(10px)`,
  link ativo (scrollspy, milestone 03) ganha cor `--electric` e leve skew.
- Foco visível: `:focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }`.

### 4. `src/styles/effects.css` — os efeitos assinatura

**a) Glitch / RGB split (chromatic aberration)** — usado no nome do hero e em hovers:

```css
.glitch { position: relative; }
.glitch::before, .glitch::after {
  content: attr(data-text);
  position: absolute; inset: 0; pointer-events: none;
}
.glitch::before { color: var(--glitch-pink); z-index: -1; }
.glitch::after  { color: var(--electric);    z-index: -2; }
@keyframes glitch-shift-a {
  0%, 86%, 100% { transform: translate(0); clip-path: inset(0); }
  88% { transform: translate(-4px, 2px); clip-path: inset(10% 0 55% 0); }
  92% { transform: translate(3px, -2px); clip-path: inset(60% 0 8% 0); }
  96% { transform: translate(-2px, 1px); clip-path: inset(30% 0 35% 0); }
}
.glitch::before { animation: glitch-shift-a 5s infinite steps(1); }
.glitch::after  { animation: glitch-shift-a 5s infinite steps(1) reverse; }
```

> O elemento precisa de `data-text` com o mesmo texto do conteúdo.

**b) Halftone (pontos Ben-Day)** — overlay para fotos e fundos de seção:

```css
.halftone { position: relative; }
.halftone::after {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1.6px);
  background-size: 8px 8px;
  mix-blend-mode: overlay;
}
```

**c) Sticker** — cards/badges com cara de adesivo colado:

```css
.sticker {
  display: inline-block;
  padding: 0.35em 0.9em;
  font-family: var(--font-display);
  background: var(--bg-elevated);
  border: var(--border-comic);
  border-radius: var(--radius);
  box-shadow: var(--shadow-pop);
  transform: rotate(var(--tilt));
}
.sticker:nth-child(even) { --tilt: 2deg; }
```

**d) Onomatopeia comic** (`.burst`) — "THWIP!", "BAM!" decorativos: `font-family:
var(--font-display)`, cor `--spray-yellow`, `-webkit-text-stroke: 2px var(--bg)`, rotação
forte (`rotate(-8deg)`), posicionamento absoluto dentro da seção, `aria-hidden="true"`.

**e) Reveal on scroll** (classes usadas pelo `lib/scroll.js` do milestone 03):

```css
.reveal { opacity: 0; transform: translateY(28px); transition: opacity 0.6s, transform 0.6s; }
.reveal.is-visible { opacity: 1; transform: none; }
```

**f) Acessibilidade de movimento** — no FIM do `effects.css`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
  html { scroll-behavior: auto; }
  .reveal { opacity: 1; transform: none; }
}
```

### 5. Ordem de import no `main.js`

```js
import './styles/tokens.css';
import './styles/base.css';
import './styles/effects.css';
import './styles/sections.css';
```

## Critérios de aceitação

- [ ] As 3 famílias tipográficas carregam do bundle (aba Network sem chamadas a fonts.googleapis.com).
- [ ] Um elemento com `class="glitch" data-text="OMAR"` mostra o split rosa/ciano animado.
- [ ] `.halftone` sobre uma imagem mostra a trama de pontos.
- [ ] Com "reduce motion" ativado no SO/DevTools, nenhuma animação roda e todo conteúdo fica visível.
- [ ] Contraste texto/fundo ≥ 4.5:1 para texto corrido (`--ink` sobre `--bg` passa).

## Como testar

`npm run dev` → DevTools → Rendering → "Emulate CSS prefers-reduced-motion" para validar o item
de acessibilidade; inspecionar Network para as fontes.
