import { SITE_CONFIG, resolveImageAsset } from '../data/config.js';
import { createEl, setBackgroundInert, trapTabFocus } from '../utils/dom.js';

/**
 * Controla el encabezado sticky, el menú hamburguesa móvil accesible (teclado,
 * Escape, backdrop, bloqueo `inert` del resto del documento y devolución de foco),
 * el resaltado de sección activa y el selector interactivo de fotografías en portada.
 */
export function initNavigationAndUI() {
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const mainNav = document.getElementById('main-nav');
  const navBackdrop = document.getElementById('nav-backdrop');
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

  // Menú móvil hamburguesa con bloqueo de fondo (`inert`) y backdrop
  function closeMobileMenu({ restoreFocus = false } = {}) {
    if (!menuToggle || !mainNav || !mainNav.classList.contains('is-open')) return;
    menuToggle.classList.remove('is-open');
    mainNav.classList.remove('is-open');
    navBackdrop?.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menú de navegación');
    document.body.classList.remove('is-locked');
    if (header) {
      setBackgroundInert(header, false);
    }
    if (restoreFocus) {
      menuToggle.focus({ preventScroll: true });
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
    navBackdrop?.classList.add('is-open');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Cerrar menú de navegación');
    document.body.classList.add('is-locked');
    if (header) {
      setBackgroundInert(header, true);
    }

    const firstLink = mainNav.querySelector('.nav-link');
    firstLink?.focus({ preventScroll: true });
  }

  menuToggle?.addEventListener('click', toggleMobileMenu);
  navBackdrop?.addEventListener('click', () => closeMobileMenu({ restoreFocus: true }));

  // Cerrar el cajón móvil al pulsar cualquier enlace o botón dentro del menú (incluido el CTA de WhatsApp)
  mainNav?.addEventListener('click', (e) => {
    const interactive = e.target.closest('a, button');
    if (interactive && mainNav.classList.contains('is-open')) {
      closeMobileMenu({ restoreFocus: false });
    }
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
      closeMobileMenu({ restoreFocus: false });
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024 && mainNav?.classList.contains('is-open')) {
      closeMobileMenu({ restoreFocus: false });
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

  // Selector interactivo de fotografías reales en portada (Hero) desde fuente centralizada
  const heroBg = document.getElementById('hero-bg-img');
  const heroCaption = document.getElementById('hero-caption');
  const heroThumbsContainer = document.getElementById('hero-thumbs');

  if (heroThumbsContainer && !heroThumbsContainer.querySelector('.hero-thumb')) {
    const thumbButtons = SITE_CONFIG.heroSlides.map((slide, idx) => {
      const asset = resolveImageAsset(slide.file);
      const isActive = idx === 0;
      return createEl(
        'button',
        {
          type: 'button',
          className: `hero-thumb ${isActive ? 'is-active' : ''}`.trim(),
          'aria-pressed': String(isActive),
          dataset: {
            heroSrc: asset.src,
            heroSrcset: asset.srcset,
            heroWidth: asset.width,
            heroHeight: asset.height,
            heroCaption: slide.caption,
            heroAlt: slide.heroAlt,
          },
          'aria-label': `Ver fotografía: ${slide.caption}`,
        },
        [
          createEl('img', {
            src: asset.thumb,
            width: asset.thumbWidth,
            height: asset.thumbHeight,
            alt: slide.thumbAlt,
            decoding: 'async',
          }),
        ]
      );
    });
    heroThumbsContainer.replaceChildren(...thumbButtons);
  }

  heroThumbsContainer?.addEventListener('click', (e) => {
    const thumb = e.target.closest('.hero-thumb');
    if (!thumb || !heroBg || thumb.classList.contains('is-active')) return;

    const nextSrc = thumb.dataset.heroSrc;
    const nextSrcset = thumb.dataset.heroSrcset;
    const nextCaption = thumb.dataset.heroCaption || '';
    const nextAlt = thumb.dataset.heroAlt;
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
      if (nextSrcset) {
        heroBg.setAttribute('srcset', nextSrcset);
      }
      heroBg.src = nextSrc;
      if (nextAlt) {
        heroBg.alt = nextAlt;
      }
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
