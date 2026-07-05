import { CONFIG } from '../config.js';
import { current, t } from '../lib/i18n.js';

function placeholder(grid) {
  grid.innerHTML = '';
  const el = document.createElement('p');
  el.className = 'sticker yt-placeholder';
  el.dataset.i18n = 'youtube.comingSoon';
  el.textContent = t('youtube.comingSoon');
  grid.appendChild(el);
}

function videoCard(video) {
  const card = document.createElement('button');
  card.className = 'yt-card';
  card.type = 'button';

  const thumb = document.createElement('div');
  thumb.className = 'yt-thumb halftone';
  const img = document.createElement('img');
  img.src = video.thumbnail;
  img.alt = '';
  img.loading = 'lazy';
  const play = document.createElement('span');
  play.className = 'yt-play';
  play.setAttribute('aria-hidden', 'true');
  play.textContent = '▶';
  thumb.append(img, play);

  const info = document.createElement('div');
  info.className = 'yt-info';
  const title = document.createElement('h4');
  title.textContent = video.title;
  const time = document.createElement('time');
  time.dateTime = video.published;
  time.textContent = new Intl.DateTimeFormat(current(), { dateStyle: 'medium' }).format(
    new Date(video.published)
  );
  info.append(title, time);

  card.append(thumb, info);

  // embed leve: o iframe só existe depois do clique
  card.addEventListener('click', () => {
    const frame = document.createElement('div');
    frame.className = 'yt-frame';
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`;
    iframe.title = video.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    frame.appendChild(iframe);
    card.replaceWith(frame);
  });

  return card;
}

export async function init() {
  const grid = document.getElementById('youtube-grid');
  if (!grid) return;

  if (!CONFIG.workerUrl) {
    placeholder(grid);
    return;
  }

  try {
    const res = await fetch(`${CONFIG.workerUrl}/api/youtube`);
    const { videos } = await res.json();
    if (!videos?.length) {
      placeholder(grid);
      return;
    }
    grid.innerHTML = '';
    videos.slice(0, 6).forEach((v) => grid.appendChild(videoCard(v)));
  } catch (err) {
    console.warn('YouTube indisponível:', err.message);
    placeholder(grid);
  }
}
