# 05 — YouTube: vídeos automáticos do canal

## Objetivo

Seção `#youtube` que lista automaticamente os vídeos mais recentes do canal do Omar,
com embeds leves (thumbnail primeiro, iframe só ao clicar).

## Contexto

O YouTube publica um feed RSS público por canal:
`https://www.youtube.com/feeds/videos.xml?channel_id=UC…` (últimos ~15 vídeos, sem chave).
O feed **não tem CORS**, então o navegador não pode buscá-lo direto — a rota
`GET /api/youtube` do Cloudflare Worker (milestone 06) faz o proxy e converte para JSON,
com cache de 1 hora.

> ⚠️ O `youtubeChannelId` ainda **não está configurado** (`CONFIG.youtubeChannelId = ''`).
> A seção deve funcionar em "modo aviso" até o Omar preencher.

## Pré-requisitos

- Milestone 03 concluído.
- Para os vídeos reais: Worker do milestone 06 deployado e `CONFIG.workerUrl` preenchido.

## Tarefas

### 1. Rota no Worker (implementada no milestone 06, especificada aqui)

`GET {workerUrl}/api/youtube` responde:

```json
{
  "videos": [
    { "id": "dQw4…", "title": "…", "published": "2026-01-01T00:00:00Z",
      "thumbnail": "https://i.ytimg.com/vi/dQw4…/hqdefault.jpg" }
  ]
}
```

- O Worker lê `YOUTUBE_CHANNEL_ID` de variável de ambiente (wrangler.toml `[vars]`).
- Parse do XML com regex simples sobre `<entry>` (`<yt:videoId>`, `<title>`,
  `<published>`) — sem dependências.
- Cache: `caches.default` com `Cache-Control: max-age=3600`.
- Erros (canal não configurado, feed fora do ar) → `{ "videos": [] }` com status 200,
  para o front nunca precisar tratar erro de rede como caso especial.

### 2. `src/sections/youtube.js`

1. Se `CONFIG.workerUrl` estiver vazio → renderizar o estado "em breve": um `.sticker`
   grande com texto i18n `youtube.comingSoon` ("🎬 Vídeos em breve — canal em configuração")
   e **retornar**. A seção continua no DOM (âncora da nav funciona).
2. Senão, `fetch(CONFIG.workerUrl + '/api/youtube')`; com `videos.length === 0`, mesmo
   estado "em breve". Com vídeos: grid responsivo (3 colunas desktop / 1 mobile) de cards.
3. **Embed leve** (padrão lite-youtube feito à mão):
   - Card inicial: `<button class="yt-card">` com a thumbnail (`loading="lazy"`), título,
     data formatada no idioma atual (`Intl.DateTimeFormat`) e um play ▶ estilizado
     (`--miles-red`, borda comic).
   - Ao clicar: substituir pelo
     `<iframe src="https://www.youtube-nocookie.com/embed/{id}?autoplay=1" …>` com
     `allowfullscreen` e `title` do vídeo. Nenhum iframe carrega antes do clique.
4. Falha de rede → `console.warn` + estado "em breve".

### 3. Estilos (`sections.css`)

Cards com moldura comic, thumbnail com overlay `.halftone`, hover com tilt leve; um `.burst`
"ON AIR!" decorativo na seção.

## Critérios de aceitação

- [ ] Com `workerUrl` vazio (estado atual do repo), a seção mostra o aviso "em breve" e
      não faz nenhuma chamada de rede.
- [ ] Com Worker configurado (teste local via `wrangler dev`), o grid lista os vídeos e o
      iframe só é criado após o clique.
- [ ] Nenhum erro no console em nenhum dos dois estados.

## Como testar

- Estado placeholder: `npm run dev` (comportamento padrão do repo).
- Estado real: seguir o milestone 06 para rodar `wrangler dev` com
  `YOUTUBE_CHANNEL_ID` de qualquer canal público, apontar `CONFIG.workerUrl` para
  `http://localhost:8787` e recarregar.

## Passos manuais do Omar

1. Descobrir o ID do canal: YouTube Studio → Configurações → Canal → "ID do canal"
   (ou abrir a página do canal → Ver código-fonte → buscar `channelId`). Começa com `UC`.
2. Preencher `YOUTUBE_CHANNEL_ID` no `worker/wrangler.toml` e redeployar o Worker
   (milestone 06).
3. Preencher `CONFIG.youtubeChannelId` em `src/config.js` (usado como flag/documentação)
   e garantir `CONFIG.workerUrl` preenchido.
