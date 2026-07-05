// O conteúdo do hero vive no HTML (SEO). Aqui só mantemos o data-text do
// glitch sincronizado caso o nome mude no markup.
export function init() {
  const name = document.querySelector('.hero-name');
  if (name) name.dataset.text = name.textContent.trim();
}
