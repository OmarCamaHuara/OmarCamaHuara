// Fontes (self-hosted via @fontsource — nada de Google Fonts em runtime)
import '@fontsource/sedgwick-ave-display';
import '@fontsource/bangers';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';

// Estilos (ordem importa: tokens → base → efeitos → seções)
import './styles/tokens.css';
import './styles/base.css';
import './styles/effects.css';
import './styles/sections.css';

import { initLangSwitcher } from './lib/i18n.js';
import { initReveal, initScrollspy } from './lib/scroll.js';
import * as hero from './sections/hero.js';
import * as about from './sections/about.js';
import * as skills from './sections/skills.js';
import * as projects from './sections/projects.js';
import * as chat from './sections/chat.js';
import * as aiInsights from './sections/ai-insights.js';
import * as youtube from './sections/youtube.js';
import * as contact from './sections/contact.js';

initLangSwitcher();

[hero, about, skills, projects, chat, aiInsights, youtube, contact].forEach((section) => {
  try {
    section.init();
  } catch (err) {
    console.warn('seção falhou ao iniciar:', err);
  }
});

initReveal();
initScrollspy();
