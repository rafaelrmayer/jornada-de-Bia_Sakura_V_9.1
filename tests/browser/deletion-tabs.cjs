const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.BIA_CHROMIUM_PATH || undefined});
  const site = process.env.BIA_TEST_SITE || 'http://127.0.0.1:8176';
  try {
    for (const mode of ['normal', 'suspended', 'missed-event']) {
      const context = await browser.newContext();
      const errors = [];
      context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
      const a = await context.newPage();
      const b = await context.newPage();
      a.on('dialog', dialog => dialog.accept());
      await a.goto(site);
      await a.evaluate(() => {
        localStorage.medicalData = JSON.stringify({allergies:['Teste76']});
        localStorage.childProfile = JSON.stringify({name:'Perfil76'});
        localStorage.guardians = JSON.stringify([{id:99,name:'Contato76',phone:'11900000000'}]);
        localStorage.unrelated = 'preservar';
      });
      if (mode === 'missed-event') {
        // Simula a gravação antes do processamento das notificações de exclusão.
        await b.addInitScript(() => {
          for (const type of ['storage','visibilitychange','pageshow']) {
            window.addEventListener(type, e => e.stopImmediatePropagation(), true);
          }
        });
      }
      await Promise.all([a.reload(), b.goto(site)]);
      for (const page of [a,b]) {
        await page.evaluate(() => { setGuardianMode(true); showPage('medical'); });
        assert.equal(await page.inputValue('#medAllergies'), 'Teste76');
      }
      const session = await context.newCDPSession(b);
      const lifecycle = state => session.send('Page.setWebLifecycleState', {state});
      if (mode === 'normal') {
        // Segura a leitura do arquivo até que a outra aba apague a ficha.
        await b.setInputFiles('#medicalBackupFile', {
          name:'teste.json', mimeType:'application/json', buffer:Buffer.from('{}')
        });
        await b.evaluate(() => {
          BackupService.readHealth = () => new Promise(resolve => {
            window.finishRead = () => resolve({allergies:['Backup76']});
          });
          document.getElementById('medicalBackupPassword').value = 'senha-teste';
          document.querySelector('#medicalBackupForm [value=restore]').click();
        });
        await b.waitForFunction(() => typeof window.finishRead === 'function');
      }
      if (mode === 'suspended') await lifecycle('frozen');
      await a.evaluate(() => document.getElementById('medicalEraseBtn').click());
      await a.waitForFunction(() => !localStorage.medicalData);
      if (mode === 'suspended') await lifecycle('active');
      if (mode === 'missed-event') await b.click('#medicalSaveBtn');
      await b.waitForFunction(() => document.getElementById('medAllergies').value === '');
      if (mode === 'normal') {
        await b.evaluate(() => window.finishRead());
        await b.waitForFunction(() => !document.getElementById('medicalBackupControls').disabled);
      }
      assert.equal(await b.evaluate(() => localStorage.medicalData), undefined);
      assert.deepEqual(await b.evaluate(() => [JSON.parse(localStorage.childProfile).name,guardians.length,guardianUnlocked]), ['Perfil76',1,true]);
      await b.fill('#medAllergies','Nova76');
      await b.click('#medicalSaveBtn');
      await a.waitForFunction(() => localStorage.medicalData?.includes('Nova76'));
      if (mode === 'suspended') await lifecycle('frozen');
      const reloaded = Promise.all([a.waitForNavigation(),b.waitForNavigation()]);
      await a.evaluate(() => { showPage('settings'); document.getElementById('clearAllDataBtn').click(); });
      await a.waitForFunction(() => localStorage["jornadaBia:resetVersion"]);
      if (mode === 'suspended') await lifecycle('active');
      if (mode === 'missed-event') await b.click('#medicalSaveBtn');
      await reloaded;
      assert.ok(await b.evaluate(() => !SecurityService.isUnlocked() && !guardians.length && currentPage === "home"));
      for (const page of [a,b]) {
        await page.reload();
        assert.deepEqual(await page.evaluate(() => [
          guardianUnlocked, localStorage.unrelated, document.getElementById('medAllergies').value,
          Object.values(localStorage).some(v => /Teste76|Nova76|Perfil76|Contato76/.test(v))
        ]), [false,'preservar','',false]);
      }
      assert.deepEqual(errors, []);
      console.log('OK',mode);
      await context.close();
    }
  } finally { await browser.close(); }
})();
