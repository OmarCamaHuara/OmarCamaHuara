import profile from '../data/profile.json';
import { t } from '../lib/i18n.js';

function render({ revealNow } = {}) {
  const container = document.getElementById('skills-groups');
  if (!container) return;
  container.innerHTML = '';

  Object.entries(profile.skills).forEach(([group, items], i) => {
    const wrap = document.createElement('div');
    wrap.className = `skills-group reveal reveal-delay-${(i % 3) + 1}${group === 'aiTools' ? ' is-ai' : ''}`;

    const title = document.createElement('h3');
    title.textContent = t(`skills.groups.${group}`);
    wrap.appendChild(title);

    const list = document.createElement('ul');
    items.forEach((skill) => {
      const li = document.createElement('li');
      li.className = 'sticker';
      li.textContent = skill;
      list.appendChild(li);
    });
    wrap.appendChild(list);
    container.appendChild(wrap);
    // re-render (troca de idioma) acontece depois do initReveal: mostra direto
    if (revealNow) wrap.classList.add('is-visible');
  });
}

export function init() {
  render();
  window.addEventListener('langchange', () => render({ revealNow: true }));
}
