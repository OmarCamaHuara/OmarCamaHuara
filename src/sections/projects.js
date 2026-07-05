import highlights from '../data/highlights.json';
import { fetchRepoPage } from '../lib/github.js';
import { pick, t } from '../lib/i18n.js';

const LANG_COLORS = {
  JavaScript: '#f5e663',
  TypeScript: '#3178c6',
  Vue: '#41b883',
  Python: '#6ba9dc',
  PHP: '#8892bf',
  Java: '#e76f00',
  'C#': '#178600',
  HTML: '#e34c26',
  CSS: '#b026ff',
};

function renderHighlights({ revealNow } = {}) {
  const container = document.getElementById('projects-highlights');
  if (!container) return;
  container.innerHTML = '';

  highlights.forEach((h, i) => {
    const card = document.createElement('article');
    card.className = `highlight-card reveal reveal-delay-${(i % 2) + 1}`;
    if (revealNow) card.classList.add('is-visible');

    if (h.ai) {
      const badge = document.createElement('span');
      badge.className = 'ai-badge';
      badge.textContent = '🤖 AI';
      card.appendChild(badge);
    }

    const title = document.createElement('h4');
    title.textContent = h.title;

    const desc = document.createElement('p');
    desc.textContent = pick(h.description);

    const tags = document.createElement('div');
    tags.className = 'card-tags';
    h.tags.forEach((tag) => {
      const el = document.createElement('span');
      el.className = 'card-tag';
      el.textContent = tag;
      tags.appendChild(el);
    });

    const links = document.createElement('div');
    links.className = 'card-links';
    const mk = (href, label) => {
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = label;
      return a;
    };
    if (h.repoUrl) links.appendChild(mk(h.repoUrl, t('projects.repo')));
    if (h.demoUrl) links.appendChild(mk(h.demoUrl, t('projects.demo')));

    card.append(title, desc, tags, links);
    container.appendChild(card);
  });
}

function repoCard(repo) {
  const a = document.createElement('a');
  a.className = 'repo-card';
  a.href = repo.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';

  const title = document.createElement('h4');
  title.textContent = repo.name;

  const desc = document.createElement('p');
  desc.textContent = repo.description || '';

  const meta = document.createElement('div');
  meta.className = 'repo-meta';
  if (repo.language) {
    const lang = document.createElement('span');
    const dot = document.createElement('span');
    dot.className = 'repo-lang-dot';
    dot.style.background = LANG_COLORS[repo.language] || 'var(--ink-dim)';
    lang.append(dot, repo.language);
    meta.appendChild(lang);
  }
  if (repo.stars > 0) {
    const stars = document.createElement('span');
    stars.textContent = `⭐ ${repo.stars}`;
    meta.appendChild(stars);
  }

  a.append(title, desc, meta);
  return a;
}

async function initRepoGrid() {
  const grid = document.getElementById('projects-grid');
  const status = document.getElementById('projects-status');
  if (!grid || !status) return;

  let page = 1;
  let loading = false;
  let finished = false;

  const sentinel = document.createElement('div');
  sentinel.className = 'projects-sentinel';
  grid.after(sentinel);

  const showEnd = () => {
    status.innerHTML = '';
    const end = document.createElement('span');
    end.className = 'burst';
    end.style.position = 'static';
    end.style.display = 'inline-block';
    end.setAttribute('aria-hidden', 'true');
    end.textContent = t('projects.end');
    status.appendChild(end);
  };

  const loadPage = async () => {
    if (loading || finished) return;
    loading = true;
    status.textContent = t('projects.loading');
    try {
      const { repos, done } = await fetchRepoPage(page);
      repos.forEach((r) => grid.appendChild(repoCard(r)));
      status.textContent = '';
      page += 1;
      if (done) {
        finished = true;
        io.disconnect();
        sentinel.remove();
        showEnd();
      }
    } catch (err) {
      // offline / rate limit: some o bloco automático, ficam os destaques
      console.warn('GitHub repos indisponíveis:', err.message);
      finished = true;
      io.disconnect();
      sentinel.remove();
      status.textContent = '';
      const allTitle = document.querySelector('.projects-all-title');
      if (grid.children.length === 0 && allTitle) allTitle.hidden = true;
    }
    loading = false;
  };

  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && loadPage()),
    { rootMargin: '400px 0px' }
  );
  io.observe(sentinel);
}

export function init() {
  renderHighlights();
  initRepoGrid();
  window.addEventListener('langchange', () => renderHighlights({ revealNow: true }));
}
