(function () {
  'use strict';

  const nav = document.getElementById('portail-nav');
  const slides = Array.from(document.querySelectorAll('#hero-media .portail-slide'));
  const points = Array.from(document.querySelectorAll('#hero-points .portail-hero-point'));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentSlide = 0;
  let slideTimer = null;

  function showSlide(index) {
    if (!slides.length) return;
    currentSlide = (index + slides.length) % slides.length;
    slides.forEach(function (slide, position) {
      slide.classList.toggle('actif', position === currentSlide);
    });
    points.forEach(function (point, position) {
      const active = position === currentSlide;
      point.classList.toggle('actif', active);
      point.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function stopSlider() {
    window.clearInterval(slideTimer);
    slideTimer = null;
  }

  function startSlider() {
    stopSlider();
    if (slides.length > 1 && !prefersReducedMotion && !document.hidden) {
      slideTimer = window.setInterval(function () {
        showSlide(currentSlide + 1);
      }, 5000);
    }
  }

  points.forEach(function (point) {
    point.addEventListener('click', function () {
      showSlide(Number(point.dataset.i) || 0);
      startSlider();
    });
  });
  document.getElementById('slider-previous')?.addEventListener('click', function () {
    showSlide(currentSlide - 1);
    startSlider();
  });
  document.getElementById('slider-next')?.addEventListener('click', function () {
    showSlide(currentSlide + 1);
    startSlider();
  });
  document.querySelectorAll('#hero-media img').forEach(function (image) {
    image.addEventListener('error', function () {
      image.closest('.portail-slide')?.classList.add('erreur-image');
      image.hidden = true;
    });
  });
  document.addEventListener('visibilitychange', startSlider);
  startSlider();

  window.addEventListener('scroll', function () {
    nav?.classList.toggle('flottante', window.scrollY > 8);
  }, { passive: true });

  const themeButton = document.getElementById('btn-theme');
  function updateThemeIcons() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    const moon = themeButton?.querySelector('.ico-lune');
    const sun = themeButton?.querySelector('.ico-soleil');
    if (moon) moon.style.display = dark ? 'none' : '';
    if (sun) sun.style.display = dark ? '' : 'none';
  }
  themeButton?.addEventListener('click', function () {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (dark) {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    try {
      window.localStorage.setItem('sges-theme', dark ? 'light' : 'dark');
    } catch (error) {}
    updateThemeIcons();
  });
  updateThemeIcons();

  const searchNav = document.getElementById('portail-nav-recherche');
  const searchInput = document.getElementById('portail-recherche');
  document.getElementById('btn-recherche')?.addEventListener('click', function () {
    nav?.classList.add('recherche-ouverte');
    searchInput?.focus();
  });
  function closeSearch() {
    nav?.classList.remove('recherche-ouverte');
  }
  document.getElementById('btn-recherche-fermer')?.addEventListener('click', closeSearch);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeSearch();
  });
  searchInput?.addEventListener('input', function () {
    const query = searchInput.value.trim().toLocaleLowerCase('fr');
    document.querySelectorAll('.portail-service').forEach(function (service) {
      service.hidden = query !== '' && !service.textContent.toLocaleLowerCase('fr').includes(query);
    });
    if (query && document.getElementById('services')) {
      document.getElementById('services').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  });
  searchNav?.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') event.preventDefault();
  });

  const year = document.getElementById('current-year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
