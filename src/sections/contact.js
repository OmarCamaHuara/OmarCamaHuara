import profile from '../data/profile.json';

const ICONS = {
  LinkedIn: '💼',
  GitHub: '🐙',
  Instagram: '📸',
  Telegram: '✈️',
  Facebook: '👥',
};

export function init() {
  const container = document.getElementById('contact-links');
  if (!container) return;

  const email = document.createElement('a');
  email.className = 'contact-email';
  email.href = `mailto:${profile.email}`;
  email.textContent = profile.email;
  container.parentElement.insertBefore(email, container);

  profile.social.forEach((s) => {
    const a = document.createElement('a');
    a.className = 'sticker';
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `${ICONS[s.label] ?? '🔗'} ${s.label}`;
    container.appendChild(a);
  });
}
