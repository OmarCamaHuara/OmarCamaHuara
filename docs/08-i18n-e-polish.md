# 08 — i18n (PT/EN/ES), SEO, acessibilidade, performance e README

## Objetivo

Fechar o portfólio: tradução completa PT/EN/ES com toggle, SEO/meta tags, checklist de
acessibilidade, performance e o redesign do `README.md` do perfil apontando para o site.

## Pré-requisitos

Milestones 03–07 concluídos.

## Tarefas

### 1. i18n — `src/lib/i18n.js`

```js
import pt from '../i18n/pt.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';

const dicts = { pt, en, es };
let lang = localStorage.getItem('lang')
  || (navigator.language || 'pt').slice(0, 2);
if (!dicts[lang]) lang = 'pt';

export const current = () => lang;
export const t = (key) =>
  key.split('.').reduce((o, k) => o?.[k], dicts[lang]) ?? key;

export function setLang(next) {
  if (!dicts[next]) return;
  lang = next;
  localStorage.setItem('lang', next);
  document.documentElement.lang = { pt: 'pt-BR', en: 'en', es: 'es' }[next];
  applyTranslations();
  window.dispatchEvent(new CustomEvent('langchange', { detail: next }));
}

export function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    // formato: data-i18n-attr="placeholder:chat.placeholder"
    const [attr, key] = el.dataset.i18nAttr.split(':');
    el.setAttribute(attr, t(key));
  });
}
```

Regras:

- **Todo** texto estático visível no HTML tem `data-i18n` (inclusive nav, títulos de seção,
  botões). Atributos (placeholder, aria-label, title) usam `data-i18n-attr`.
- Seções que renderizam via JS (skills, projetos, chat, insights…) usam `t()` e escutam
  `langchange` para re-renderizar textos.
- Os 3 JSONs têm **exatamente as mesmas chaves** (estrutura espelhada). Chave ausente →
  `t()` devolve a própria chave (fica visível e fácil de detectar).
- Botões da nav: `chat.js`/`main.js` liga `click` dos `.lang-btn` a `setLang(btn.dataset.lang)`;
  o botão do idioma atual ganha `.is-active` e `aria-pressed="true"`.
- Conteúdo por idioma vindo de dados (`profile.json`, `highlights.json`,
  `ai-generated.json`) usa objetos `{ pt, en, es }` — helper
  `pick(obj) => obj[current()] ?? obj.pt`.

### 2. SEO e social — `index.html`

- `<title>Omar Camahuara — Full-stack Developer & AI</title>` + meta description (PT).
- Open Graph/Twitter: `og:title`, `og:description`, `og:type=website`,
  `og:url` = `CONFIG.siteUrl`, `og:image` = `public/og-image.png` (1200×630, gerada com o
  visual do hero — pode ser um SVG exportado/screenshot do hero),
  `twitter:card=summary_large_image`.
- Favicon: `public/favicon.svg` (aranha/spray minimalista) + `apple-touch-icon`.
- JSON-LD `Person` (nome, url, sameAs = links sociais do `profile.json`).
- `<html lang>` dinâmico via `setLang` (já feito no i18n).

### 3. Acessibilidade — checklist final

- [ ] Ordem de headings: um `<h1>` (hero), `<h2>` por seção.
- [ ] Toda imagem tem `alt` (ou `alt=""` se decorativa); `.burst` decorativos com
      `aria-hidden="true"`.
- [ ] Chat: `role="log"` + `aria-live="polite"` na lista de mensagens; labels nos inputs.
- [ ] Navegação 100% por teclado (testar Tab do topo ao fim); foco visível (tokens 02).
- [ ] `prefers-reduced-motion` desliga glitch/pulse/reveal (efeito já do milestone 02 —
      revalidar aqui).
- [ ] Contraste AA nos textos (checar `--ink-dim` sobre `--bg` para textos pequenos).

### 4. Performance

- Imagens: `loading="lazy"` fora do primeiro viewport; thumbnails do YouTube só no clique
  (milestone 05).
- Fontes: subset latino do @fontsource (padrão) é suficiente; sem `@import` de terceiros.
- JS: sem dependências de runtime; bundle único do Vite (< ~60 KB gzip como alvo).
- Meta: Lighthouse (mobile) ≥ 90 em Performance, A11y, Best Practices e SEO.

### 5. Redesign do `README.md` do perfil

O README continua sendo a porta de entrada no GitHub. Novo conteúdo:

1. Banner/cabeçalho com energia Spider-Verse (pode ser um SVG em `public/` referenciado por
   URL raw, ou tipografia markdown estilizada) — headline "OMAR CAMAHUARA" + tagline.
2. **CTA em destaque no topo:** link para o portfólio
   `https://omarcamahuara.github.io/OmarCamaHuara/` ("🕸️ Entre no portfólio interativo —
   converse com minha IA").
3. Seções curtas: quem sou, stack (badges shields.io com as cores do design system —
   `E1284C`, `00F0FF`, `B026FF`), destaque para IA, links sociais (os mesmos do
   `profile.json`) e os cards de stats do GitHub já usados hoje (opcional, tema escuro).
4. Nada de conteúdo duplicado longo — o README aponta para o site.

## Critérios de aceitação

- [ ] Trocar PT→EN→ES traduz TODA a página sem recarregar (inclusive seções renderizadas
      por JS) e persiste após reload.
- [ ] `npm run build && npm run preview` + Lighthouse mobile ≥ 90 nas 4 categorias.
- [ ] Compartilhar a URL (ex.: no LinkedIn Post Inspector) mostra título/descrição/imagem.
- [ ] Checklist de acessibilidade acima 100% marcada.
- [ ] README novo renderiza bem no perfil do GitHub (conferir no preview do arquivo).

## Como testar

`npm run preview` + Lighthouse no Chrome DevTools (modo mobile); testar os 3 idiomas e o
reload; navegar só com teclado; validar OG tags em https://www.opengraph.xyz (ou similar).
