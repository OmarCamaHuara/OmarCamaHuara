export function initReveal() {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.15 }
  );
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

export function initScrollspy() {
  const links = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  const map = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const link = map.get(e.target.id);
        if (link) link.classList.toggle('is-active', e.isIntersecting);
      }),
    { rootMargin: '-45% 0px -45% 0px' }
  );
  document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));
}
