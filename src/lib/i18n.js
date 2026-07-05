import pt from '../i18n/pt.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';

const dicts = { pt, en, es };
const htmlLang = { pt: 'pt-BR', en: 'en', es: 'es' };

let lang = localStorage.getItem('lang') || (navigator.language || 'pt').slice(0, 2);
if (!dicts[lang]) lang = 'pt';

export const current = () => lang;

export const t = (key) => key.split('.').reduce((o, k) => o?.[k], dicts[lang]) ?? key;

// Escolhe o idioma atual num objeto { pt, en, es } vindo dos arquivos de dados.
export const pick = (obj) => (obj && typeof obj === 'object' ? obj[lang] ?? obj.pt : obj);

export function setLang(next) {
  if (!dicts[next] || next === lang) return;
  lang = next;
  localStorage.setItem('lang', next);
  applyTranslations();
  window.dispatchEvent(new CustomEvent('langchange', { detail: next }));
}

export function applyTranslations() {
  document.documentElement.lang = htmlLang[lang];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    // formato: data-i18n-attr="placeholder:chat.placeholder"
    const [attr, key] = el.dataset.i18nAttr.split(':');
    el.setAttribute(attr, t(key));
  });
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    const active = btn.dataset.lang === lang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

export function initLangSwitcher() {
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });
  applyTranslations();
}
