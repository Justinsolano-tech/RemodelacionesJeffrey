import { trapTabFocus } from '../utils/dom.js';

/**
 * Instancia única (singleton) de IntersectionObserver para elementos `.reveal`.
 * Permite registrar tanto elementos estáticos iniciales como nodos creados
 * dinámicamente por componentes sin duplicar observers.
 */
let revealObserver = null;

/**
 * Registra elementos `.reveal` pendientes de observar dentro de `root`.
 * @param {ParentNode} [root=document]
 */
export function observeRevealElements(root = document) {
  const revealEls = root.querySelectorAll('.reveal:not(.is-visible)');
  if (!revealEls.length) return;

  if (!('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
  }

  revealEls.forEach((el) => revealObserver.observe(el));
}

/**
 * Controla el encabezado sticky, el menú hamburguesa móvil accesible (teclado,
 * Escape y devolución de foco), el resaltado de sección activa y el selector
 * interactivo de fotografías reales en la portada.
 */
export function initNavigationAndUI() {
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const mainNav = document.getElementById('main-nav');
  const navLinks = document.querySelectorAll('.nav-link');
  const yearEl = document.getElementById('current-year');

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Efecto sticky al desplazarse
  const handleScroll = () => {
    if (!header) return;
    if (window.scrollY > 36) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // Menú móvil hamburguesa
  function closeMobileMenu({ restoreFocus = false } = {}) {
    if (!menuToggle || !mainNav || !mainNav.classList.contains('is-open')) return;
    menuToggle.classList.remove('is-open');
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menú de navegación');
    document.body.classList.remove('is-locked');
    if (restoreFocus) {
      menuToggle.focus();
    }
  }

  function toggleMobileMenu() {
    if (!menuToggle || !mainNav) return;
    const willOpen = !mainNav.classList.contains('is-open');
    if (!willOpen) {
      closeMobileMenu({ restoreFocus: true });
      return;
    }

    mainNav.classList.add('is-open');
    menuToggle.classList.add('is-open');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Cerrar menú de navegación');
    document.body.classList.add('is-locked');

    const firstLink = mainNav.querySelector('.nav-link');
    firstLink?.focus();
  }

  menuToggle?.addEventListener('click', toggleMobileMenu);

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMobileMenu();
    });
  });

  // Cerrar menú con Escape y mantener el foco dentro del encabezado móvil abierto
  document.addEventListener('keydown', (e) => {
    if (!mainNav?.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMobileMenu({ restoreFocus: true });
      return;
    }
    if (header) {
      trapTabFocus(e, header);
    }
  });

  // Cerrar menú al hacer clic fuera o cambiar a pantalla grande
  document.addEventListener('click', (e) => {
    if (
      mainNav?.classList.contains('is-open') &&
      !mainNav.contains(e.target) &&
      !menuToggle?.contains(e.target)
    ) {
      closeMobileMenu();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024 && mainNav?.classList.contains('is-open')) {
      closeMobileMenu();
    }
  });

  // Resaltar enlace activo según la sección visible
  const sections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window && sections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            const isMatch = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('is-active', isMatch);
            if (isMatch) {
              link.setAttribute('aria-current', 'location');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        });
      },
      { rootMargin: '-38% 0px -52% 0px' }
    );

    sections.forEach((sec) => spyObserver.observe(sec));
  }

  // Selector interactivo de fotografías reales en portada (Hero)
  const heroBg = document.getElementById('hero-bg-img');
  const heroCaption = document.getElementById('hero-caption');
  const heroThumbsContainer = document.getElementById('hero-thumbs');

  heroThumbsContainer?.addEventListener('click', (e) => {
    const thumb = e.target.closest('.hero-thumb');
    if (!thumb || !heroBg || thumb.classList.contains('is-active')) return;

    const nextSrc = thumb.dataset.heroSrc;
    const nextCaption = thumb.dataset.heroCaption || '';
    const nextW = thumb.dataset.heroWidth;
    const nextH = thumb.dataset.heroHeight;
    if (!nextSrc) return;

    heroThumbsContainer.querySelectorAll('.hero-thumb').forEach((el) => {
      el.classList.remove('is-active');
      el.setAttribute('aria-pressed', 'false');
    });
    thumb.classList.add('is-active');
    thumb.setAttribute('aria-pressed', 'true');

    heroBg.classList.add('is-fading');
    const preload = new Image();
    preload.onload = () => {
      heroBg.src = nextSrc;
      if (nextW && nextH) {
        heroBg.setAttribute('width', nextW);
        heroBg.setAttribute('height', nextH);
      }
      if (heroCaption) heroCaption.textContent = nextCaption;
      heroBg.classList.remove('is-fading');
    };
    preload.src = nextSrc;
  });
}
