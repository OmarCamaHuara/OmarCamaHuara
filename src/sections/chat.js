import { CONFIG } from '../config.js';
import { current, t } from '../lib/i18n.js';

const PROVIDERS = [
  { id: 'gemini', label: 'Gemini ⚡' },
  { id: 'groq', label: 'Llama 🚀' },
  { id: 'openai', label: 'GPT 🧠' },
];

const MAX_HISTORY = 12;
const isDemo = () => !CONFIG.workerUrl;

// ---------- Modo demo: respostas locais simuladas ----------
const DEMO = {
  pt: {
    skills: 'O Omar domina JavaScript de ponta a ponta (Vue, Nuxt, Node, Express), já trabalhou com Java, C#, PHP e Python/Flask, e mexe com AWS, Docker e NetSuite/SuiteScript. Ultimamente o foco dele é IA: chatbots, automações com LLMs e integrações como esta aqui. 🕷️',
    projects: 'Dá uma olhada na seção de Projetos aqui em cima! 👆 Os destaques incluem este portfólio (com chatbot multi-IA e conteúdo gerado por IA) e extensões para NetSuite em SuiteScript 2.0. Os repositórios dele carregam direto do GitHub.',
    contact: 'Fácil: manda um email para omar.js2023@gmail.com ou chama no LinkedIn (linkedin.com/in/omar-js). Os links estão todos na seção Contato, lá no fim da página. 📬',
    default: 'O Omar é desenvolvedor full-stack apaixonado por programação e IA. Ele acredita que "todo mundo ajuda todo mundo" e nunca para de aprender. Pergunta sobre as skills, os projetos ou como falar com ele! 💜',
  },
  en: {
    skills: 'Omar masters JavaScript end to end (Vue, Nuxt, Node, Express), has worked with Java, C#, PHP and Python/Flask, plus AWS, Docker and NetSuite/SuiteScript. Lately his focus is AI: chatbots, LLM automations and integrations like this one. 🕷️',
    projects: 'Check the Projects section above! 👆 Highlights include this portfolio (with a multi-AI chatbot and AI-generated content) and NetSuite extensions in SuiteScript 2.0. His repositories load straight from GitHub.',
    contact: 'Easy: email omar.js2023@gmail.com or ping him on LinkedIn (linkedin.com/in/omar-js). All links are in the Contact section at the bottom. 📬',
    default: 'Omar is a full-stack developer passionate about programming and AI. He believes "everyone helps everyone" and never stops learning. Ask about his skills, projects, or how to reach him! 💜',
  },
  es: {
    skills: 'Omar domina JavaScript de punta a punta (Vue, Nuxt, Node, Express), ha trabajado con Java, C#, PHP y Python/Flask, además de AWS, Docker y NetSuite/SuiteScript. Últimamente su foco es la IA: chatbots, automatizaciones con LLMs e integraciones como esta. 🕷️',
    projects: '¡Mira la sección de Proyectos aquí arriba! 👆 Los destacados incluyen este portafolio (con chatbot multi-IA y contenido generado por IA) y extensiones para NetSuite en SuiteScript 2.0. Sus repositorios cargan directo de GitHub.',
    contact: 'Fácil: escribe a omar.js2023@gmail.com o contáctalo en LinkedIn (linkedin.com/in/omar-js). Todos los enlaces están en la sección Contacto, al final. 📬',
    default: 'Omar es un desarrollador full-stack apasionado por la programación y la IA. Cree que "todos ayudan a todos" y nunca deja de aprender. ¡Pregunta por sus skills, proyectos o cómo contactarlo! 💜',
  },
};

function demoReply(text) {
  const dict = DEMO[current()] ?? DEMO.pt;
  const q = text.toLowerCase();
  let reply = dict.default;
  if (/skill|stack|tech|lingua|language|lenguaje|sabe|conhece/.test(q)) reply = dict.skills;
  else if (/projet|project|proyect|repo|github|portf/.test(q)) reply = dict.projects;
  else if (/contat|contact|email|e-mail|linkedin|falar|hablar|reach/.test(q)) reply = dict.contact;
  return new Promise((resolve) => setTimeout(() => resolve(reply), 800));
}

// ---------- UI ----------
function bubble(role, text) {
  const li = document.createElement('li');
  li.className = `chat-bubble from-${role}`;
  li.textContent = text;
  return li;
}

function typingBubble() {
  const li = document.createElement('li');
  li.className = 'chat-bubble from-ai is-typing';
  li.setAttribute('aria-hidden', 'true');
  li.innerHTML = '<span>●</span><span>●</span><span>●</span>';
  return li;
}

export function init() {
  const root = document.getElementById('chat-app');
  if (!root) return;

  let provider = PROVIDERS[0].id;
  const messages = [];

  // banner demo
  if (isDemo()) {
    const banner = document.createElement('p');
    banner.className = 'chat-demo-banner';
    banner.dataset.i18n = 'chat.demoNotice';
    banner.textContent = t('chat.demoNotice');
    root.appendChild(banner);
  }

  // seletor de provider
  const providersEl = document.createElement('div');
  providersEl.className = 'chat-providers';
  providersEl.setAttribute('role', 'group');
  PROVIDERS.forEach((p, i) => {
    const btn = document.createElement('button');
    btn.className = `provider-btn${i === 0 ? ' is-active' : ''}`;
    btn.textContent = p.label;
    btn.dataset.provider = p.id;
    btn.addEventListener('click', () => {
      provider = p.id;
      providersEl.querySelectorAll('.provider-btn').forEach((b) =>
        b.classList.toggle('is-active', b === btn)
      );
    });
    providersEl.appendChild(btn);
  });
  root.appendChild(providersEl);

  // consulta /api/health para desabilitar providers sem chave
  if (!isDemo()) {
    fetch(`${CONFIG.workerUrl}/api/health`)
      .then((r) => r.json())
      .then(({ providers }) => {
        providersEl.querySelectorAll('.provider-btn').forEach((btn) => {
          if (!providers?.[btn.dataset.provider]) {
            btn.disabled = true;
            btn.title = t('chat.unavailable');
          }
        });
        const active = providersEl.querySelector('.provider-btn.is-active');
        if (active?.disabled) {
          const first = providersEl.querySelector('.provider-btn:not(:disabled)');
          if (first) first.click();
        }
      })
      .catch((err) => console.warn('health check falhou:', err.message));
  }

  // log de conversa
  const log = document.createElement('ul');
  log.className = 'chat-log';
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  root.appendChild(log);

  const greet = () => {
    log.innerHTML = '';
    messages.length = 0;
    log.appendChild(bubble('ai', t('chat.greeting')));
  };
  greet();
  window.addEventListener('langchange', () => {
    if (messages.length === 0) greet();
  });

  // formulário
  const form = document.createElement('form');
  form.className = 'chat-form';
  const input = document.createElement('input');
  input.className = 'chat-input';
  input.type = 'text';
  input.maxLength = 2000;
  input.setAttribute('aria-label', t('chat.placeholder'));
  input.dataset.i18nAttr = 'placeholder:chat.placeholder';
  input.placeholder = t('chat.placeholder');
  const send = document.createElement('button');
  send.className = 'chat-send';
  send.type = 'submit';
  send.dataset.i18n = 'chat.send';
  send.textContent = t('chat.send');
  form.append(input, send);
  root.appendChild(form);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || send.disabled) return;

    input.value = '';
    send.disabled = true;
    messages.push({ role: 'user', content: text });
    log.appendChild(bubble('user', text));

    const typing = typingBubble();
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;

    let reply;
    try {
      if (isDemo()) {
        reply = await demoReply(text);
      } else {
        const res = await fetch(`${CONFIG.workerUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider, messages: messages.slice(-MAX_HISTORY) }),
        });
        if (res.status === 429) {
          reply = t('chat.rateLimited');
        } else if (!res.ok) {
          reply = t('chat.error');
        } else {
          reply = (await res.json()).reply;
          messages.push({ role: 'assistant', content: reply });
        }
      }
    } catch (err) {
      console.warn('chat falhou:', err.message);
      reply = t('chat.error');
    }

    if (isDemo()) messages.push({ role: 'assistant', content: reply });
    typing.remove();
    log.appendChild(bubble('ai', reply));
    log.scrollTop = log.scrollHeight;
    send.disabled = false;
    input.focus();
  });
}
