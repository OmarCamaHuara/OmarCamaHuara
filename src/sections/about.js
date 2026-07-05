import profile from '../data/profile.json';
import { pick } from '../lib/i18n.js';

function render() {
  const bio = document.getElementById('about-bio');
  const funFact = document.getElementById('about-funfact');
  if (bio) bio.textContent = pick(profile.bio);
  if (funFact) funFact.textContent = pick(profile.funFact);
}

export function init() {
  render();
  window.addEventListener('langchange', render);
}
