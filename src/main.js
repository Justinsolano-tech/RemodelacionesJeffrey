import { initServices } from './components/services.js';
import { initBeforeAfter } from './components/beforeAfter.js';
import { initGallery } from './components/gallery.js';
import { initWhatsAppSystem } from './components/whatsapp.js';
import { initNavigationAndUI, observeRevealElements } from './components/navigation.js';

document.addEventListener('DOMContentLoaded', () => {
  initWhatsAppSystem();
  initServices();
  initBeforeAfter();
  initGallery();
  initNavigationAndUI();
  observeRevealElements();
});
