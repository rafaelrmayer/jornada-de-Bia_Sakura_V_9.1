const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.BIA_CHROMIUM_PATH || undefined });
    try {
        const site = process.env.BIA_TEST_SITE || 'http://127.0.0.1:8151';
        const page = await browser.newPage({viewport:{width:360,height:780}, serviceWorkers:'block'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', r => new URL(r.request().url()).origin === new URL(site).origin ? r.continue() : r.abort());
        await page.goto(site);
        assert.deepEqual(await page.evaluate(() => [
            '(55) 90000-0000', '055900000000', '+55 55 90000-0000', '5555900000000',
            '(11) 3000-0000', '+351 912345678', '---', '00', '00900000000', 'abc11900000000', '55900000'
        ].map(contactNumber)), [
            '5555900000000','5555900000000','5555900000000','5555900000000',
            '551130000000','351912345678','','','','',''
        ]);
        await page.evaluate(() => {
            window.spoken = [];
            speakText = text => spoken.push(text);
            document.getElementById('sosBtn').click();
        });
        assert.match(await page.innerText('#helpStatus'), /Sem telefone válido/);
        await page.click('#helpRepeat');
        assert.equal(await page.evaluate(() => spoken.length), 2);
        await page.keyboard.press('Escape');
        await page.evaluate(() => {
            setGuardianMode(true);
            openAddGuardian();
            guardianName.value = 'Teste';
            guardianRelationship.value = 'Familiar';
            guardianPhone.value = '---';
            saveGuardian();
        });
        assert.match(await page.innerText('#guardianError'), /DDD/);
        await page.evaluate(() => {
            const original = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key,value) {
                if (window.blocked && key.endsWith('guardians')) throw new DOMException('Quota', 'QuotaExceededError');
                original.call(this,key,value);
            };
            window.blocked = true;
            guardianPhone.value = '(55) 90000-0000';
            saveGuardian();
        });
        assert.match(await page.innerText('#guardianError'), /possível salvar/);
        assert.deepEqual(await page.evaluate(() => [guardians.length,guardianModal.classList.contains('active'),guardianName.value]),[0,true,'Teste']);
        await page.evaluate(() => {
            blocked = false;
            const now = Date.now;
            Date.now = () => 1700000000000;
            saveGuardian();
            openAddGuardian();
            guardianName.value = 'Outro';
            guardianRelationship.value = 'Familiar';
            guardianPhone.value = '11900000000';
            guardianPrimary.checked = true;
            saveGuardian();
            Date.now = now;
        });
        const before = await page.evaluate(() => guardians);
        assert.equal(before.length,2);
        assert.notEqual(before[0].id, before[1].id);
        await page.evaluate(() => {
            blocked = true;
            window.confirm = () => true;
            openEditGuardian(guardians[0].id);
            guardianName.value = 'Mudança';
            guardianPrimary.checked = true;
            saveGuardian();
            closeGuardianModal();
            togglePrimary(guardians[0].id);
            deleteGuardian(guardians[1].id);
        });
        assert.deepEqual(await page.evaluate(() => guardians),before);
        await page.reload();
        assert.deepEqual(await page.evaluate(() => guardians),before);
        await page.evaluate(() => {
            childProfile.name = 'PerfilPrivado';
            guardians.unshift({phone:'---',name:'Antigo'});
            document.getElementById('sosBtn').click();
        });
        assert.equal(await page.locator('#helpContacts a').count(),4);
        const helpText = await page.locator('#helpContacts a:last-child').evaluate(a=>new URL(a.href).searchParams.get('text'));
        assert.doesNotMatch(helpText, /PerfilPrivado/);
        assert.match(helpText, /Preciso de ajuda agora/);
        assert.equal(await page.locator('#helpContacts a').first().getAttribute('href'),'tel:+5511900000000');
        assert.match(await page.locator('#helpContacts a').last().getAttribute('href'), /^https:\/\/wa\.me\/5555900000000\?text=/);
        assert.equal(await page.evaluate(() => helpDialog.scrollWidth <= helpDialog.clientWidth),true);
        await page.evaluate(() => {
            const link = document.querySelector('#helpContacts a:last-child');
            link.addEventListener('click', e => e.preventDefault());
            link.click();
        });
        assert.match(await page.innerText('#helpStatus'), /Confirme o envio/);
        await page.keyboard.press('Escape');
        await page.context().setOffline(true);
        await page.evaluate(() => emergencyHelp());
        assert.match(await page.innerText('#helpStatus'), /Sem internet/);
        await page.keyboard.press('Escape');
        await page.context().setOffline(false);
        await page.reload();
        await page.evaluate(() => {
            setGuardianMode(true);
            window.confirm = () => true;
            openEditGuardian(guardians[0].id);
            guardianName.value = 'Editado';
            saveGuardian();
            togglePrimary(guardians[0].id);
            deleteGuardian(guardians[1].id);
        });
        await page.reload();
        assert.deepEqual(await page.evaluate(() => guardians.map(g => [g.name,g.isPrimary])),[['Editado',true]]);
        assert.deepEqual(errors,[]);
        console.log('OK — responsáveis, gravação, telefones e SOS');
    } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
