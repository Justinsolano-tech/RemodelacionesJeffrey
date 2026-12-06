import { initServices } from './components/services.js';
import { initBeforeAfter } from './components/beforeAfter.js';
import { initGallery } from './components/gallery.js';
import { initWhatsAppSystem } from './components/whatsapp.js';
import { initNavigationAndUI, initRevealAnimations } from './components/navigation.js';

document.addEventListener('DOMContentLoaded', () => {
  initServices();
  initBeforeAfter();
  initGallery();
  initWhatsAppSystem();
  initNavigationAndUI();
  initRevealAnimations();
});
