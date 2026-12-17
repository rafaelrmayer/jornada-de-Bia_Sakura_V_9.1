const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
    const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
    try {
        const site=process.env.BIA_TEST_SITE||'http://127.0.0.1:8151';
        const p=await browser.newPage({serviceWorkers:'block'});
        await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
        await p.goto(site);
        const nav=p.locator('.visual-bottom-nav');
        const pages=['home','my-communication','routine','activities','word-goals','medical','sensory-crisis','settings'];
        assert.deepEqual(await nav.locator('button').evaluateAll(list=>list.map(e=>e.dataset.page)),pages);
        assert.equal(await p.locator('#biaMoreMenu,#biaMoreToggle').count(),0);
        for(const width of [320,360,390,768,1280]){
            await p.setViewportSize({width,height:780});
            for(const large of [true,false]){
                await p.evaluate(value=>document.documentElement.classList.toggle('bia-a11y-large',value),large);
                assert.ok(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1));
            }
        }
        await p.setViewportSize({width:360,height:780});
        for(const name of pages){
            await nav.locator('[data-page="'+name+'"]').click();
            const target=name==='medical'?'settings':name;
            assert.equal(await p.locator('.page-section.active').getAttribute('id'),'page-'+target);
            assert.equal(await nav.locator('[aria-current="page"]').getAttribute('data-page'),target);
        }
        for(const name of ['emotions','about']){
            await nav.locator('[data-page=settings]').click();
            await p.locator('.support-links [data-page="'+name+'"]').click();
            assert.equal(await p.locator('.page-section.active').getAttribute('id'),'page-'+name);
        }
        console.log('PASS: oito atalhos, texto ampliado, página ativa, Saúde bloqueada, Emoções e Sobre.');
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
