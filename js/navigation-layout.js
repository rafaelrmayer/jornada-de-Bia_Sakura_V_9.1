/* Reserva espaço para a navegação fixa e para o aviso opcional de instalação. */
(() => {
  'use strict';
  const nav = document.querySelector('.visual-bottom-nav');
  const banner = document.getElementById('installBanner');
  function update() {
    document.documentElement.style.setProperty('--bia-bottom-nav-height', (nav?.getBoundingClientRect().height || 0) + 'px');
    document.documentElement.style.setProperty('--bia-install-banner-height', (banner?.getBoundingClientRect().height || 0) + 'px');
  }
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(update);
    if (nav) observer.observe(nav);
    if (banner) observer.observe(banner);
  }
  window.addEventListener('resize', update);
  // Ao navegar por Tab, mantenha o foco acima dos atalhos e da barra fixa.
  document.addEventListener("focusin", ({target}) => {
    if (target.tabIndex < 0 || !target.matches(":focus-visible") || target.closest("dialog, [role=dialog], #quickContactFab, #installBanner, #sosBtn, .visual-bottom-nav")) return;
    const limit = (banner?.offsetHeight ? banner : nav)?.getBoundingClientRect().top ?? innerHeight;
    const rect = target.getBoundingClientRect();
    if (rect.bottom > limit - 84 || rect.top < 0) {
      target.scrollIntoView({block:"center", inline:"nearest", behavior:"instant"});
    }
  });
  update();
  document.addEventListener('bia:pagechange', ({detail}) => {
    nav?.querySelectorAll('[data-page]').forEach(button => {
      if (button.dataset.page === detail.page) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
  });
})();
