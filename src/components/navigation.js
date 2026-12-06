/**
 * Controla el encabezado sticky, el menú hamburguesa móvil, el resaltado de
 * sección activa, el selector de imágenes reales en la portada y las animaciones
 * suaves de aparición al hacer scroll.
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
  function closeMobileMenu() {
    if (!menuToggle || !mainNav) return;
    menuToggle.classList.remove('is-open');
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menú de navegación');
    document.body.classList.remove('is-locked');
  }

  function toggleMobileMenu() {
    if (!menuToggle || !mainNav) return;
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.classList.toggle('is-open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute(
      'aria-label',
      isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'
    );
    document.body.classList.toggle('is-locked', isOpen);
  }

  menuToggle?.addEventListener('click', toggleMobileMenu);

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMobileMenu();
    });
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
            link.classList.toggle(
              'is-active',
              link.getAttribute('href') === `#${id}`
            );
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
    if (!nextSrc) return;

    heroThumbsContainer
      .querySelectorAll('.hero-thumb')
      .forEach((el) => el.classList.remove('is-active'));
    thumb.classList.add('is-active');

    heroBg.classList.add('is-fading');
    const preload = new Image();
    preload.onload = () => {
      heroBg.src = nextSrc;
      if (heroCaption) heroCaption.textContent = nextCaption;
      heroBg.classList.remove('is-fading');
    };
    preload.src = nextSrc;
  });

  // Animaciones suaves de entrada (.reveal)
  initRevealAnimations();
}

export function initRevealAnimations() {
  const revealEls = document.querySelectorAll('.reveal:not(.is-visible)');
  if (!revealEls.length) return;

  if (!('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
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

  revealEls.forEach((el) => observer.observe(el));
}
