const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH || undefined});
  try {
    const site = new URL(process.env.BIA_TEST_SITE || 'http://127.0.0.1:8189/');
    const context = await browser.newContext({viewport:{width:320,height:568}});
    const external = new Set();
    context.on('request', req => {
      const url = new URL(req.url());
      if (/^https?:$/.test(url.protocol) && url.origin !== site.origin) external.add(url.origin);
    });
    const page = await context.newPage();
    await page.goto(site.href);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    assert.equal(await page.locator('#childName,#page-medical,[data-page=medical]').count(),0);
    // Mesmo quando o navegador disponibiliza a instalação da PWA,
    // o piloto não exibe um convite automático nem dispara o prompt.
    assert.equal(await page.locator('#installBanner,#installBtn,#installClose').count(),0);
    assert.equal(await page.evaluate(()=>{
      const event = new Event('beforeinstallprompt',{cancelable:true});
      window.dispatchEvent(event);
      return event.defaultPrevented;
    }),true);

    assert.equal(await page.evaluate(async()=>{
      const url = new URL('privacy.html?teste=ficticio',location.href);
      if (!(await fetch(url)).ok) throw Error('Falha ao carregar política');
      return Boolean(await caches.match(url));
    }),false);
    assert.equal(await page.locator('html').getAttribute('data-release-pilot'), 'true');
    assert.equal(await page.locator('#voiceSelect option[value="edge-francisca"]').count(),1);
    assert.notEqual(await page.locator('#voiceSelect').inputValue(),'edge-francisca');
    assert.equal(await page.locator('#dataAccountTitle,#dataSharingConnect,#experimentalCardsAdmin').count(),0);
    // O corte dos recursos exclusivos da conta não pode deixar o rodapé
    // de Apoio visível nas outras páginas do piloto.
    assert.equal(await page.locator('#mainContent > #page-my-communication').count(),1);
    const finalOptions = page.locator('#page-settings .settings-container');
    assert.deepEqual(await finalOptions.evaluate(el=>Array.from(el.children).slice(-3).map(item=>item.id||item.className)),
      ['supportMoreOptions','supportDanger','sakura-support-contact']);
    for (const destination of ['home','my-communication','routine','settings']) {
      await page.evaluate(p=>showPage(p),destination);
      for (const selector of ['#supportMoreOptions','#supportDanger','.sakura-support-contact']) {
        assert.equal(await page.locator(selector).isVisible(),destination==='settings',selector+' em '+destination);
      }
    }
    // Regressão visual: alto contraste precisa prevalecer sobre cada paleta.
    // Compara a cor efetivamente pintada (inclusive text-fill-color) com o fundo.
    const contrastResults = () => page.evaluate(() => {
      const luminance = color => {
        const rgb = color.match(/[\d.]+/g).slice(0,3).map(Number);
        return rgb.map(channel => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        }).reduce((sum,value,index) => sum + value * [0.2126,0.7152,0.0722][index],0);
      };
      const selectors = [
        '#page-my-communication .sakura-board-hero h2',
        '#pictogramBoardTitle','#pictogramOpenReady','#pictogramClear',
        '#pictogramManageFavorites','#mainContent > p.settings-group',
        '#mainContent > p.settings-group a','.visual-bottom-nav .nav-item.active small'
      ];
      return selectors.map(selector => {
        const el = document.querySelector(selector);
        const style = getComputedStyle(el);
        let parent = el;
        let background = style.backgroundColor;
        while (background === 'rgba(0, 0, 0, 0)' && parent.parentElement) {
          parent = parent.parentElement;
          background = getComputedStyle(parent).backgroundColor;
        }
        const text = luminance(style.webkitTextFillColor || style.color);
        const bg = luminance(background);
        return {selector, ratio:(Math.max(text,bg)+0.05)/(Math.min(text,bg)+0.05)};
      });
    });
    for (const theme of ['light','blue','dark','dark-blue']) {
      await page.evaluate(theme => {
        setTheme(theme);
        showPage('my-communication');
      },theme);
      const before = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--friendly-ink'));
      await page.evaluate(() => document.getElementById('biaA11yContrast').click());
      for (const {selector,ratio} of await contrastResults()) {
        assert.ok(ratio >= 4.5, `Contraste ${theme} ${selector}: ${ratio.toFixed(2)}:1`);
      }
      await page.evaluate(() => document.getElementById('biaA11yContrast').click());
      assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--friendly-ink')),before);
    }
    // Texto maior não pode ser recortado no cabeçalho em tela estreita ou desktop.
    await page.evaluate(() => {
      setTheme('light');
      document.getElementById('biaA11yLarge').click();
    });
    for (const width of [320,360,844,1363]) {
      await page.setViewportSize({width,height:936});
      const intact = await page.locator('.header-brand-title strong').evaluate(el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const box = el.closest('button').getBoundingClientRect();
        return Array.from(range.getClientRects()).every(rect =>
          rect.left >= Math.max(0, box.left) - 1 && rect.right <= Math.min(innerWidth, box.right) + 1 &&
          rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1);
      });
      assert.ok(intact,'Título cortado com fonte maior em '+width+'px');
    }
    await page.evaluate(() => document.getElementById('biaA11yLarge').click());
    // Controles apontados na auditoria com altura mínima de toque de 44 px.
    for (const width of [320,1363]) {
      await page.setViewportSize({width,height:936});
      await page.evaluate(() => {
        showPage('settings');
        document.getElementById('support-appearance').open = true;
      });
      for (const selector of ['[data-sakura-color="pink"]','[data-sakura-color="blue"]','#biaA11yReset','label[for="biaA11yContrast"]']) {
        const box = await page.locator(selector).boundingBox();
        assert.ok(box && box.width >= 44 && box.height >= 44,selector+' em '+width+'px');
      }
      await page.evaluate(() => showPage('activities'));
      await page.locator('[data-bia-activity="draw"]').click();
      for (const selector of ['#biaDrawColor','#biaDrawSize','#biaArtTool','#biaArtBackground']) {
        const box = await page.locator(selector).boundingBox();
        assert.ok(box && box.width >= 44 && box.height >= 44,selector+' em '+width+'px');
      }
      await page.evaluate(() => showPage('my-communication'));
      for (const selector of ['.my-comm-bulk-clear > summary:not([id])','#myCommTrashSummary']) {
        const box = await page.locator(selector).boundingBox();
        assert.ok(box && box.height >= 44,selector+' em '+width+'px');
      }
    }
    await page.setViewportSize({width:320,height:568});
    await page.evaluate(async () => {
      setGuardianMode(true);
      for (const el of document.querySelectorAll('[id^=page-]')) {
        showPage(el.id.slice(5));
        await new Promise(requestAnimationFrame);
      }
      showPage('home');
    });
    const notice = page.locator('#mainContent > p.settings-group').getByRole('link',{name:'Política de Privacidade',exact:true});
    assert.ok(await page.locator('#mainContent > p.settings-group').getByRole('link',{name:'Termos de Uso',exact:true}).isVisible());
    assert.ok(await notice.isVisible());
    await context.setOffline(true);
    await notice.click();
    await page.waitForURL('**/privacy.html');
    await page.reload();
    assert.match(await page.locator('main').innerText(),/rafael10mayer@gmail\.com/);
    assert.equal(await page.locator('a[href^="mailto:"]').count(),0);
    assert.match(await page.locator('main').innerText(),/Use somente dados fictícios/);
    assert.ok(await page.evaluate(async () => {
      const font = await fetch('assets/fonts/nunito-latin.woff2');
      return font.ok && (await font.arrayBuffer()).byteLength > 1000;
    }));
    await page.locator('a[href="#direitos"]').click();
    assert.ok(await page.locator('#direitos').isVisible());
    for (const width of [320,360,844]) {
      await page.setViewportSize({width,height:568});
      await page.evaluate(() => document.documentElement.style.fontSize='200%');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual([...external],[]);
    console.log('OK — aviso do piloto, navegação local, política offline, contato e ampliação.');
  } finally { await browser.close(); }
})();
