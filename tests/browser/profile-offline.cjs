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
        const health = {supportLevel:'Nível 2',allergies:['Leite']};
        await page.evaluate(health => {
            localStorage.guardians = JSON.stringify([
                {id:1,name:'Um',phone:'11900000000',email:'antigo',relationship:'antigo'},
                {id:1,name:'Dois',phone:'11900000001',isPrimary:true,observations:'antigo'}
            ]);
            localStorage.childProfile = JSON.stringify({name:'Nome antigo',photo:'Foto antiga'});
            localStorage.medicalData = JSON.stringify({...health,care:'antigo',sensoryPreferences:{sound:true}});
        },health);
        await page.reload();
        assert.equal(await page.locator('#childName,#childPhotoInput,#childGreetingInput,#guardianEmail,#guardianRelationship,#guardianObservations').count(),0);
        assert.equal(await page.inputValue('#oldDataText'),'');
        assert.equal(await page.locator('#reviewOldData').isVisible(),false);
        assert.doesNotMatch(await page.locator('body').innerText(),/Nome antigo/);
        await page.evaluate(() => { setGuardianMode(true); showPage('settings'); });
        const backup = await page.evaluate(() => collectBackupData());
        assert.ok(!('childProfile' in backup) && !('medicalData' in backup));
        assert.doesNotMatch(JSON.stringify(backup.guardians),/antigo/);
        assert.equal(new Set(backup.guardians.map(g=>g.id)).size,2);
        await page.evaluate(() => {document.querySelector('#support-family').open=true;});
        await page.click('#reviewOldData',{timeout:4000});
        assert.match(await page.inputValue('#oldDataText'),/Nome antigo/);
        await page.evaluate(() => setGuardianMode(false));
        assert.equal(await page.inputValue('#oldDataText'),'');
        await page.evaluate(() => {
            setGuardianMode(true);
            document.querySelector('#reviewOldData').click();
            window.confirm = () => false;
        });
        await page.click('#removeOldData');
        assert.ok(await page.evaluate(()=>localStorage.childProfile));
        await page.evaluate(() => {
            window.confirm = () => true;
            const original = Storage.prototype.setItem;
            Storage.prototype.setItem = function(k,v) {
                if (k === 'guardians' && window.blocked) throw new DOMException('Quota','QuotaExceededError');
                return original.call(this,k,v);
            };
            window.blocked = true;
        });
        await page.click('#removeOldData');
        await page.waitForFunction(()=>document.getElementById('oldDataStatus').textContent);
        assert.ok(await page.evaluate(()=>localStorage.childProfile && JSON.parse(localStorage.medicalData).care));
        await page.evaluate(()=>{window.blocked=false;});
        await page.click('#removeOldData');
        await page.waitForFunction(()=>!localStorage.childProfile);
        assert.equal(await page.evaluate(()=>localStorage.getItem('medicalData')),null);
        assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.guardians)),backup.guardians);
        await page.evaluate(()=>deleteGuardian(guardians[0].id));
        assert.deepEqual(await page.evaluate(()=>guardians.map(g=>g.name)),['Dois']);
        await context.setOffline(true);
        for (const path of ['?origem=teste','index.html?novo=1#inicio','']) {
            assert.equal((await page.goto(site+path)).status(),200);
            assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('medicalData'),guardians[0].phone]),[null,'11900000001']);
            assert.equal(await page.evaluate(()=>localStorage.getItem('childProfile')),null);
        }
        await assert.rejects(page.goto(site+'pagina-inexistente'), /ERR_/);
        assert.deepEqual(errors,[]);
        console.log('OK — remoção controlada, cancelamento, falha, IDs antigos e navegação offline');
    } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode=1;});
