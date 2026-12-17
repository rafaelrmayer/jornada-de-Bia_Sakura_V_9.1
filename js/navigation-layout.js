/* Reserva espaço para a navegação fixa. */
(() => {
  'use strict';
  const nav = document.querySelector('.visual-bottom-nav');
  function update() {
    document.documentElement.style.setProperty('--bia-bottom-nav-height', (nav?.getBoundingClientRect().height || 0) + 'px');
  }
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(update);
    if (nav) observer.observe(nav);
  }
  window.addEventListener('resize', update);
  update();

  document.addEventListener('bia:pagechange', ({detail}) => {
    nav?.querySelectorAll('[data-page]').forEach(button => {
      if (button.dataset.page === detail.page) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
  });
})();
