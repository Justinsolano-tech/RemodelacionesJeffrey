import { initServices } from './components/services.js';
import { initBeforeAfter } from './components/beforeAfter.js';
import { initGallery } from './components/gallery.js';
import { initWhatsAppSystem } from './components/whatsapp.js';
import { initNavigationAndUI } from './components/navigation.js';
import { observeRevealElements } from './utils/reveal.js';

document.documentElement.classList.add('js-enabled');

document.addEventListener('DOMContentLoaded', () => {
  initWhatsAppSystem();
  initServices();
  initBeforeAfter();
  initGallery();
  initNavigationAndUI();
  observeRevealElements();
});
