// Cloudflare Worker do portfólio: proxy de IA (chaves protegidas) + feed do YouTube.
// Rotas: POST /api/chat · GET /api/youtube · GET /api/health
// Deploy e secrets: worker/README.md e docs/06-chatbot-multi-ia.md

const SYSTEM_PROMPT = `Você é a IA do portfólio de Omar Camahuara (github.com/OmarCamaHuara).
Seu papel: apresentar o Omar para recrutadores e futuros parceiros, com simpatia e energia.

Sobre o Omar:
- Desenvolvedor full-stack apaixonado por programação e IA. Lema: "todo mundo ajuda todo mundo" e "never stop learning".
- Stack principal: JavaScript/TypeScript, Vue, Nuxt, Node, Express; também Java, C#, PHP, Python/Flask.
- DevOps: AWS, Docker, Nginx, Route53, GitHub Actions. Bancos: MongoDB, MySQL, SQLite, Firebase.
- Especialidade em NetSuite: extensões e SuiteApps com SuiteScript 2.0.
- Foco atual: integrações com IA — chatbots multi-modelo (Gemini, Llama, GPT), automações com LLMs,
  conteúdo gerado por IA em pipelines de CI (este portfólio é um exemplo vivo).
- Contato: omar.js2023@gmail.com · LinkedIn: linkedin.com/in/omar-js

Regras:
- Responda SEMPRE no idioma da última mensagem do visitante.
- Seja conciso: no máximo ~120 palavras por resposta.
- Só fale sobre o Omar, a carreira dele e temas técnicos relacionados.
- Se perguntarem algo fora disso, recuse com bom humor e volte o assunto para o Omar.`;

const MAX_MESSAGES = 12;
const MAX_CHARS = 2000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
const rateLog = new Map(); // ip → timestamps (reseta a cada cold start; ok para portfólio)

const PROVIDER_KEYS = { gemini: 'GEMINI_API_KEY', groq: 'GROQ_API_KEY', openai: 'OPENAI_API_KEY' };

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed =
    origin === env.ALLOWED_ORIGIN || origin.startsWith('http://localhost') ? origin : env.ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function json(body, status, cors) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors },
  });
}

function originAllowed(request, env) {
  const origin = request.headers.get('Origin');
  // Requests sem Origin (curl, testes) são permitidas; navegadores sempre enviam Origin.
  if (!origin) return true;
  return origin === env.ALLOWED_ORIGIN || origin.startsWith('http://localhost');
}

function rateLimited(request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  const hits = (rateLog.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  hits.push(now);
  rateLog.set(ip, hits);
  return hits.length > RATE_MAX;
}

// ---------- Providers ----------

async function callGemini(messages, env) {
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: { maxOutputTokens: 512 },
      }),
    }
  );
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
}

async function callOpenAICompatible(messages, url, apiKey, model) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      max_tokens: 512,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
    }),
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

async function handleChat(request, env, cors) {
  if (rateLimited(request)) return json({ error: 'rate_limited' }, 429, cors);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400, cors);
  }

  const { provider, messages } = body ?? {};
  const valid =
    PROVIDER_KEYS[provider] &&
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (m) =>
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.length <= MAX_CHARS
    );
  if (!valid) return json({ error: 'invalid_payload' }, 400, cors);

  if (!env[PROVIDER_KEYS[provider]]) return json({ error: 'provider_unavailable' }, 503, cors);

  try {
    let reply;
    if (provider === 'gemini') {
      reply = await callGemini(messages, env);
    } else if (provider === 'groq') {
      reply = await callOpenAICompatible(
        messages,
        'https://api.groq.com/openai/v1/chat/completions',
        env.GROQ_API_KEY,
        'llama-3.3-70b-versatile'
      );
    } else {
      reply = await callOpenAICompatible(
        messages,
        'https://api.openai.com/v1/chat/completions',
        env.OPENAI_API_KEY,
        'gpt-4o-mini'
      );
    }
    if (!reply) throw new Error('empty reply');
    return json({ reply }, 200, cors);
  } catch (err) {
    console.warn('provider falhou:', err.message);
    return json({ error: 'provider_unavailable' }, 503, cors);
  }
}

// ---------- YouTube ----------

async function handleYoutube(env, cors) {
  const empty = () =>
    json({ videos: [] }, 200, { ...cors, 'Cache-Control': 'max-age=300' });

  if (!env.YOUTUBE_CHANNEL_ID) return empty();

  try {
    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${env.YOUTUBE_CHANNEL_ID}`;
    const res = await fetch(feedUrl, {
      cf: { cacheTtl: 3600, cacheEverything: true },
    });
    if (!res.ok) return empty();
    const xml = await res.text();

    const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
      .map(([, entry]) => {
        const id = entry.match(/<yt:videoId>(.*?)<\/yt:videoId>/)?.[1];
        const title = entry
          .match(/<title>([\s\S]*?)<\/title>/)?.[1]
          ?.replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'");
        const published = entry.match(/<published>(.*?)<\/published>/)?.[1];
        if (!id || !title) return null;
        return { id, title, published, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
      })
      .filter(Boolean);

    return json({ videos }, 200, { ...cors, 'Cache-Control': 'max-age=3600' });
  } catch (err) {
    console.warn('feed do YouTube falhou:', err.message);
    return empty();
  }
}

// ---------- Router ----------

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    const { pathname } = new URL(request.url);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!originAllowed(request, env)) return json({ error: 'forbidden' }, 403, cors);

    if (pathname === '/api/chat' && request.method === 'POST') return handleChat(request, env, cors);
    if (pathname === '/api/youtube' && request.method === 'GET') return handleYoutube(env, cors);
    if (pathname === '/api/health' && request.method === 'GET') {
      const providers = Object.fromEntries(
        Object.entries(PROVIDER_KEYS).map(([id, key]) => [id, Boolean(env[key])])
      );
      return json({ ok: true, providers }, 200, cors);
    }

    return json({ error: 'not_found' }, 404, cors);
  },
};
