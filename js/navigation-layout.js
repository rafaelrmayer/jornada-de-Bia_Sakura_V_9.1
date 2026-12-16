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
})();

/* Menu secundário: mantém os destinos existentes e o foco previsível. */
(() => {
  'use strict';
  const toggle = document.getElementById('biaMoreToggle');
  const menu = document.getElementById('biaMoreMenu');
  const close = document.getElementById('biaMoreClose');
  if (!toggle || !menu || !close) return;
  function setOpen(open, restoreFocus = false) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('button[data-page]')?.focus();
    else if (restoreFocus) toggle.focus();
  }
  toggle.addEventListener('click', () => setOpen(menu.hidden, !menu.hidden));
  close.addEventListener('click', () => setOpen(false, true));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) setOpen(false, true);
  });
  document.addEventListener('click', event => {
    if (!menu.hidden && !menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('bia:pagechange', event => {
    setOpen(false);
    const page = event.detail.page;
    toggle.classList.toggle('active', !!menu.querySelector('[data-page="' + page + '"]'));
    document.querySelectorAll('.visual-bottom-nav [data-page], #biaMoreMenu [data-page]').forEach(button => {
      if (button.dataset.page === page) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  });
})();
