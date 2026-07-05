import { CONFIG } from '../config.js';

export const PER_PAGE = 9;
const CACHE_KEY = 'gh-repos-v1';

// Busca uma página de repos públicos (forks removidos), com cache por sessão.
// Retorna { repos, done } — done indica que não há mais páginas.
export async function fetchRepoPage(page = 1) {
  const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}');
  if (cached[page]) return cached[page];

  const url =
    `https://api.github.com/users/${CONFIG.githubUsername}/repos` +
    `?sort=updated&per_page=${PER_PAGE}&page=${page}`;
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);

  const raw = await res.json();
  const result = {
    done: raw.length < PER_PAGE,
    repos: raw
      .filter((r) => !r.fork)
      .map((r) => ({
        name: r.name,
        description: r.description,
        url: r.html_url,
        language: r.language,
        stars: r.stargazers_count,
        updatedAt: r.updated_at,
      })),
  };
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...cached, [page]: result }));
  } catch {
    /* sessionStorage cheio/indisponível: segue sem cache */
  }
  return result;
}
