const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BIA_CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    await page.goto(process.env.BIA_TEST_SITE || 'http://127.0.0.1:8151');
    const pages = await page.evaluate(() => {
      setGuardianMode(true);
      return Array.from(document.querySelectorAll('[id^="page-"]'), el => el.id.slice(5));
    });
    assert.deepEqual(pages.sort(), 'home sensory-crisis edit-symbols history guardians word-goals routine activities assistant settings about my-communication emotions'.split(' ').sort());
    for (const [width, height] of [[320,568],[360,780],[390,844],[768,1024],[844,390]]) {
      await page.setViewportSize({ width, height });
      for (const size of [100, 200]) {
        const context = width + 'px a ' + size + '%';
        await page.evaluate(size => {
          document.documentElement.style.setProperty('font-size', size + '%', 'important');
          showPage('home');
        }, size);
        await page.waitForFunction(() => {
          const root = getComputedStyle(document.documentElement);
          return Math.abs(parseFloat(root.getPropertyValue('--bia-bottom-nav-height')) -
            document.querySelector('.visual-bottom-nav').getBoundingClientRect().height) < 1;
        });
        // Toque nas coordenadas reais sem a rolagem automática de locator.click().
        async function tap(id) {
          await page.waitForFunction(id => {
            const el = document.querySelector(id);
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
          }, id, {timeout:3000});
          await page.waitForTimeout(300);
          console.log(context,id);
          const box = await page.locator(id).boundingBox();
          assert.ok(box && box.width >= 44 && box.height >= 44, id + context);
          await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        }
        await tap('#sosBtn');
        await page.locator('#helpDialog').waitFor({state:'visible', timeout:3000});
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.activeElement.id === 'sosBtn', null, {timeout:2000});
        await tap('#fabMain');
        await page.locator('#fabOptions button').first().waitFor({state:'visible', timeout:3000});
        await tap('#fabMain');
        assert.equal(await page.locator('#fabMain').getAttribute('aria-expanded'), 'false', context);
        for (const name of pages) {
          const overflow = await page.evaluate(async name => {
            showPage(name);
            await new Promise(requestAnimationFrame);
            return document.documentElement.scrollWidth - innerWidth;
          }, name);
          assert.ok(overflow <= 1, name + ' ' + context);
        }
      }
    }
    await page.setViewportSize({width:360,height:780});
    await page.evaluate(() => {
      document.documentElement.style.removeProperty('font-size');
      showPage('history');
    });
    assert.ok(await page.locator('#historyList2 > [role=listitem]').count());
    await page.evaluate(() => showPage('home'));
    await page.waitForTimeout(350);
    const fab = page.locator('#fabMain');
    const options = page.locator('#fabOptions');
    await page.evaluate(() => {
      JBPictogramBridge.clear();
      JBPictogramBridge.add('board-eu');
      JBPictogramBridge.add('board-quero');
    });
    await fab.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    assert.ok(await options.evaluate(el => el.contains(document.activeElement)));
    await page.keyboard.press('Escape');
    assert.equal(await fab.getAttribute('aria-expanded'), 'false');
    assert.ok(await options.isHidden());
    assert.equal(await page.evaluate(() => document.activeElement.id), 'fabMain');
    assert.deepEqual(await page.evaluate(() => JBPictogramBridge.snapshot().selected.map(s => s.id)),
      ["board-eu", "board-quero"]);
    await page.evaluate(() => JBPictogramBridge.clear());

    await fab.tap();
    assert.ok(await options.isVisible());
    await page.locator('.visual-bottom-nav [data-page="routine"]').tap();
    await page.locator('#page-routine:focus').waitFor({timeout:3000});
    assert.ok(await options.isHidden());
    assert.equal(await fab.getAttribute('aria-expanded'), 'false');
    await page.evaluate(() => showPage('home'));
    await page.locator('#sosBtn').focus();
    for (let i = 0; i < 38; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      const hidden = await page.evaluate(() => {
        const el = document.activeElement;
        if (el === document.body) return;
        // Links que ocupam duas linhas têm dois retângulos distintos.
        const visible = Array.from(el.getClientRects()).some(r =>
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)));
        if (!visible) return el.id || el.textContent.trim();
      });
      assert.equal(hidden, undefined);
    }
  } finally {
    await browser.close();
  }
})();
