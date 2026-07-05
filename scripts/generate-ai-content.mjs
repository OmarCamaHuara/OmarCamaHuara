// Gera src/data/ai-generated.json com o Gemini a partir da atividade pública
// recente do GitHub. Roda na Action ai-content.yml (docs/07-conteudo-ia-build.md).
// Sem GEMINI_API_KEY: encerra com sucesso sem alterar nada (o site usa o fallback versionado).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const USERNAME = 'OmarCamaHuara';
const OUT_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'ai-generated.json');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.log('GEMINI_API_KEY ausente — pulando geração (o site usa o conteúdo atual).');
  process.exit(0);
}

// 1. Atividade pública recente
const ghHeaders = { Accept: 'application/vnd.github+json', 'User-Agent': USERNAME };
if (process.env.GITHUB_TOKEN) ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const eventsRes = await fetch(
  `https://api.github.com/users/${USERNAME}/events/public?per_page=100`,
  { headers: ghHeaders }
);
if (!eventsRes.ok) {
  console.error(`GitHub API falhou: ${eventsRes.status}`);
  process.exit(1);
}
const events = await eventsRes.json();

const activity = { pushes: 0, repos: new Set(), prs: 0, issues: 0, created: 0 };
for (const e of events) {
  activity.repos.add(e.repo?.name);
  if (e.type === 'PushEvent') activity.pushes += e.payload?.commits?.length ?? 1;
  if (e.type === 'PullRequestEvent') activity.prs += 1;
  if (e.type === 'IssuesEvent') activity.issues += 1;
  if (e.type === 'CreateEvent') activity.created += 1;
}

const summary = `Atividade pública recente de ${USERNAME} no GitHub:
- commits/pushes: ${activity.pushes}
- pull requests: ${activity.prs}
- issues: ${activity.issues}
- repositórios criados: ${activity.created}
- repositórios tocados: ${[...activity.repos].filter(Boolean).slice(0, 10).join(', ') || 'nenhum'}`;

// 2. Gemini gera o conteúdo estruturado
const prompt = `Você escreve a seção "AI Insights" do portfólio do desenvolvedor Omar Camahuara
(full-stack JS/Vue/Node, especialista em NetSuite/SuiteScript, focado em integrações com IA).
Com base na atividade abaixo, gere um JSON com:
- "headline": frase curta e enérgica (máx. 10 palavras)
- "summary": 2–3 frases em primeira pessoa, tom confiante e acessível
- "highlights": lista de 2 a 4 conquistas/curiosidades curtas
Cada um desses campos deve ser um objeto com os idiomas "pt", "en" e "es".
Se a atividade for baixa, foque no que o Omar está estudando/construindo (IA, web) sem inventar números.
Responda SOMENTE o JSON, sem markdown.

${summary}`;

const geminiRes = await fetch(
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 1024 },
    }),
  }
);
if (!geminiRes.ok) {
  console.error(`Gemini falhou: ${geminiRes.status} ${await geminiRes.text()}`);
  process.exit(1);
}
const geminiData = await geminiRes.json();
const text = geminiData.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';

// 3. Validar o shape antes de gravar
let content;
try {
  content = JSON.parse(text);
} catch {
  console.error('Resposta do Gemini não é JSON válido:', text.slice(0, 200));
  process.exit(1);
}

const hasLangs = (o) => o && typeof o === 'object' && ['pt', 'en', 'es'].every((l) => typeof o[l] === 'string' && o[l]);
const validShape =
  hasLangs(content.headline) &&
  hasLangs(content.summary) &&
  Array.isArray(content.highlights) &&
  content.highlights.length >= 2 &&
  content.highlights.every(hasLangs);

if (!validShape) {
  console.error('JSON do Gemini com shape inválido — mantendo o conteúdo atual.');
  process.exit(1);
}

await writeFile(
  OUT_PATH,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      model: 'gemini-2.0-flash',
      headline: content.headline,
      summary: content.summary,
      highlights: content.highlights,
    },
    null,
    2
  ) + '\n'
);
console.log(`ok: ${OUT_PATH} atualizado.`);
