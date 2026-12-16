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
    assert.equal(await page.locator('#voiceSelect').getAttribute('data-local-only'), 'true');
    assert.equal(await page.locator('#voiceSelect option[value="edge-francisca"]').count(),0);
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
    await page.evaluate(async () => {
      setGuardianMode(true);
      for (const el of document.querySelectorAll('[id^=page-]')) {
        showPage(el.id.slice(5));
        await new Promise(requestAnimationFrame);
      }
      showPage('home');
    });
    const notice = page.getByRole('link',{name:'Privacidade e contato'});
    assert.ok(await notice.isVisible());
    await context.setOffline(true);
    await notice.click();
    await page.waitForURL('**/privacy.html');
    await page.reload();
    assert.equal(await page.locator('a[href^="mailto:"]').getAttribute('href'),'mailto:rafael10mayer@gmail.com');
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
