// Testes do contrato do Worker — rodam com `npm run test:worker` (sem rede, sem chaves).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const ENV = { ALLOWED_ORIGIN: 'https://omarcamahuara.github.io', YOUTUBE_CHANNEL_ID: '' };
const BASE = 'https://worker.test';

const call = (path, init = {}, env = ENV) => worker.fetch(new Request(BASE + path, init), env);

test('GET /api/health lista os providers sem chave como false', async () => {
  const res = await call('/api/health');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.deepEqual(body.providers, { gemini: false, groq: false, openai: false });
});

test('origem estranha recebe 403', async () => {
  const res = await call('/api/health', { headers: { Origin: 'https://evil.example' } });
  assert.equal(res.status, 403);
});

test('origem permitida e localhost passam', async () => {
  for (const origin of ['https://omarcamahuara.github.io', 'http://localhost:5173']) {
    const res = await call('/api/health', { headers: { Origin: origin } });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), origin);
  }
});

test('OPTIONS responde 204 com headers de CORS', async () => {
  const res = await call('/api/chat', { method: 'OPTIONS' });
  assert.equal(res.status, 204);
  assert.ok(res.headers.get('Access-Control-Allow-Origin'));
});

test('POST /api/chat com JSON inválido recebe 400', async () => {
  const res = await call('/api/chat', { method: 'POST', body: 'não é json' });
  assert.equal(res.status, 400);
});

test('POST /api/chat com payload inválido recebe 400', async () => {
  for (const body of [
    {},
    { provider: 'gemini', messages: [] },
    { provider: 'nope', messages: [{ role: 'user', content: 'oi' }] },
    { provider: 'gemini', messages: [{ role: 'system', content: 'hack' }] },
    { provider: 'gemini', messages: [{ role: 'user', content: 'x'.repeat(2001) }] },
  ]) {
    const res = await call('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, 400, JSON.stringify(body));
  }
});

test('provider sem chave recebe 503 provider_unavailable', async () => {
  const res = await call('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: 'gemini', messages: [{ role: 'user', content: 'oi' }] }),
  });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, 'provider_unavailable');
});

test('GET /api/youtube sem canal configurado devolve lista vazia (200)', async () => {
  const res = await call('/api/youtube');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { videos: [] });
});

test('rota desconhecida recebe 404', async () => {
  const res = await call('/api/nada');
  assert.equal(res.status, 404);
});
