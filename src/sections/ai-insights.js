import data from '../data/ai-generated.json';
import { current, pick, t } from '../lib/i18n.js';

function render() {
  const container = document.getElementById('insights-content');
  if (!container) return;

  const date = new Intl.DateTimeFormat(current(), { dateStyle: 'long' }).format(
    new Date(data.generatedAt)
  );
  const meta = t('insights.generatedBy')
    .replace('{model}', data.model)
    .replace('{date}', date);

  container.innerHTML = '';

  const headline = document.createElement('p');
  headline.className = 'insights-headline';
  headline.textContent = pick(data.headline);

  const summary = document.createElement('p');
  summary.className = 'insights-summary';
  summary.textContent = pick(data.summary);

  const list = document.createElement('ul');
  list.className = 'insights-list';
  (data.highlights || []).forEach((h) => {
    const li = document.createElement('li');
    li.textContent = pick(h);
    list.appendChild(li);
  });

  const metaEl = document.createElement('p');
  metaEl.className = 'insights-meta';
  metaEl.textContent = meta;

  container.append(headline, summary, list, metaEl);
}

export function init() {
  render();
  window.addEventListener('langchange', render);
}
