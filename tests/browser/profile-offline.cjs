const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
    const site = (process.env.BIA_TEST_SITE || 'http://127.0.0.1:8151').replace(/\/?$/, '/');
    const browser = await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH || undefined});
    try {
        const context = await browser.newContext();
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', err => errors.push(err.message));
        await context.route('**/*', route => route.request().url().startsWith(site) ? route.continue() : route.abort());
        await page.goto(site);
        await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
        await page.evaluate(() => {
            localStorage.setItem('guardians', JSON.stringify([{id:1,name:'Um'},{id:1,name:'Dois'}]));
        });
        await page.reload();
        await page.evaluate(() => {
            setGuardianMode(true);
            window.confirm = () => true;
            deleteGuardian(guardians[0].id);
            childName.value = 'Teste';
            childGreetingInput.value = 'Olá';
            saveChildProfile();
        });
        await page.reload();
        assert.deepEqual(await page.evaluate(() => guardians.map(g => g.name)), ['Dois']);
        const saved = {name:'Teste', greeting:'Olá', photo:''};
        assert.deepEqual(await page.evaluate(() => childProfile),saved);
        await page.evaluate(() => {
            setGuardianMode(true);
            const write = Storage.prototype.setItem;
            window.blocked = true;
            Storage.prototype.setItem = function(k,v) {
                if (blocked && k === 'childProfile') throw new DOMException('Quota','QuotaExceededError');
                write.call(this,k,v);
            };
            childName.value = 'Rascunho';
            childGreetingInput.value = 'Oi';
            saveChildProfile();
            resetChildProfile();
        });
        const photo = {name:'teste.png',mimeType:'image/png',buffer:await page.screenshot({clip:{x:0,y:0,width:5,height:5}})};
        await page.evaluate(() => document.querySelector('.toast-message')?.remove());
        await page.setInputFiles('#childPhotoInput',photo);
        await page.waitForFunction(() => document.querySelector('.toast-message')?.textContent.includes('Não foi possível salvar'));
        assert.deepEqual(await page.evaluate(() => [childProfile,JSON.parse(localStorage.childProfile)]),[saved,saved]);
        await page.evaluate(() => { blocked = false; });
        await page.setInputFiles('#childPhotoInput',photo);
        await page.waitForFunction(() => childProfile.photo.startsWith('data:image/png'));
        assert.deepEqual(await page.evaluate(() => [childName.value,childGreetingInput.value]),['Rascunho','Oi']);
        await page.evaluate(() => saveChildProfile());
        await context.setOffline(true);
        for (const path of ['?origem=teste','index.html?novo=1#inicio','']) {
            assert.equal((await page.goto(site+path)).status(),200);
            assert.deepEqual(await page.evaluate(() => [childProfile.name,childProfile.greeting,!!childProfile.photo]),['Rascunho','Oi',true]);
        }
        await assert.rejects(page.goto(site+'pagina-inexistente'), /ERR_/);
        assert.deepEqual(errors,[]);
        console.log('OK — perfil, foto, IDs antigos e navegação offline');
    } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode=1;});
