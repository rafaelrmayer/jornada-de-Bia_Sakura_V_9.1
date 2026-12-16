const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const site = process.env.BIA_TEST_SITE || 'http://127.0.0.1:8178/';
const password = 'senha-teste-historico';

async function run(browser, fallback) {
  const context = await browser.newContext();
  const errors = [];
  if (fallback) await context.addInitScript(() => Object.defineProperty(navigator, 'locks', {value: undefined}));
  async function open() {
    const p = await context.newPage();
    p.on('pageerror', e => errors.push(e.message));
    p.on('dialog', d => d.accept(d.type() === 'prompt' ? password : undefined));
    await p.goto(site);
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.evaluate(() => setGuardianMode(true));
    return p;
  }
  const a = await open();
  await context.setOffline(true);
  const b = await open();
  const save = (p, id) => p.evaluate(async id => {
    JBPictogramBridge.add(id);
    await saveMessage();
  }, id);
  const read = p => p.evaluate(() => JSON.parse(localStorage.symbolHistory || '[]'));
  const ids = items => items.map(item => item.symbols[0].id);
  const visible = (p, count) => p.waitForFunction(n =>
    document.querySelectorAll('#historyList2 .history-item').length === n &&
    document.getElementById('totalMessages').textContent === String(n), count, {timeout:5000});

  await Promise.all([save(a,'board-eu'), save(b,'board-quero')]);
  const first = await read(a);
  assert.deepEqual(ids(first).sort(), ['board-eu','board-quero']);
  assert.equal(new Set(first.map(m => m.id)).size, 2);
  await Promise.all([visible(a,2), visible(b,2)]);
  await b.evaluate(() => clearHistory());
  await visible(a,0);

  // Uma aba sem notificações precisa reler o armazenamento ao salvar e exportar.
  await a.evaluate(() => window.addEventListener('storage', e => e.stopImmediatePropagation(), true));
  await save(b,'modifier-more');
  await save(a,'board-eu');
  assert.deepEqual(ids(await read(a)), ['board-eu','modifier-more']);
  await b.evaluate(() => clearHistory());
  await save(b,'board-quero');
  const [download] = await Promise.all([a.waitForEvent('download'), a.evaluate(() => exportBackup()),require('./fill-backup-password.cjs')(a,password)]);
  const file = JSON.parse(await fs.readFile(await download.path(),'utf8'));
  assert.equal(file.encrypted,true);
  const snapshot = await a.evaluate(async ({file,password}) =>
    (await BackupCrypto.decrypt(file,password)).data.history, {file,password});
  assert.deepEqual(ids(snapshot), ['board-quero']);
  await save(a,'modifier-no');
  await visible(b,2);
  const before = await read(b);
  assert.deepEqual(ids(before), ['modifier-no','board-quero']);

  await b.evaluate(() => {
    window.originalWrite = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key,value) {
      if (key === 'symbolHistory') throw new DOMException('Teste','QuotaExceededError');
      return window.originalWrite.call(this,key,value);
    };
  });
  await save(b,'board-eu');
  assert.match(await b.locator('.toast-message').innerText(), /Não foi possível salvar/);
  assert.deepEqual(await read(b),before);
  await b.evaluate(() => clearHistory());
  assert.match(await b.locator('.toast-message').innerText(), /Não foi possível apagar/);
  assert.deepEqual(await read(b),before);
  await visible(b,2);
  assert.deepEqual(await b.evaluate(() => JBPictogramBridge.snapshot().selected.map(s => s.id)), ['board-eu']);
  await b.evaluate(() => { Storage.prototype.setItem = window.originalWrite; return saveMessage(); });
  assert.equal(await b.evaluate(() => JBPictogramBridge.snapshot().selected.length),0);
  await b.reload();
  await visible(b,3);
  assert.deepEqual(ids(await read(b)),['board-eu','modifier-no','board-quero']);
  // A lista muda entre a captura e a autorização do download.
  await b.evaluate(() => {
    const encrypt = BackupCrypto.encrypt;
    window.BackupCrypto = {...BackupCrypto, encrypt: async (...args) => {
      const result = await encrypt(...args);
      await new Promise(resolve => { window.finishBackup = resolve; });
      return result;
    }};
    window.pendingBackup = exportBackup();
  });
  await require('./fill-backup-password.cjs')(b,password);
  await b.waitForFunction(() => typeof window.finishBackup === 'function');
  await a.evaluate(() => clearHistory());
  let downloaded = false;
  b.on('download', () => { downloaded = true; });
  await b.evaluate(() => { window.finishBackup(); return window.pendingBackup; });
  assert.match(await b.locator('#backupLocalStatus').innerText(), /histórico mudou/);
  assert.equal(downloaded,false);
  await visible(b,0);

  // Uma lista cheia só descarta a mensagem mais antiga após a gravação.
  await a.evaluate(() => {
    const list = Array.from({length:50}, (_,i) => ({
      id:50-i, text:'Teste '+i, symbols:[], timestamp:'', emojis:''
    }));
    localStorage.setItem('symbolHistory', JSON.stringify(list));
  });
  await save(b,'board-eu');
  const full = await read(b);
  assert.equal(full.length,50);
  assert.equal(full[0].symbols[0].id,'board-eu');
  assert.equal(full.at(-1).id,2);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('OK',fallback ? 'IndexedDB' : 'Web Locks');
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH || undefined});
  try {
    await run(browser,false);
    await run(browser,true);
  } finally { await browser.close(); }
})();
