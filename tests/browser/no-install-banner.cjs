const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
    const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
    try {
        const site=process.env.BIA_TEST_SITE||'http://127.0.0.1:8151';
        const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:360,height:780}});
        await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
        for(let session=0;session<2;session++){
            const page=await context.newPage();
            await page.goto(site);
            for(let visit=0;visit<2;visit++){
                if(visit)await page.reload();
                assert.equal(await page.evaluate(()=>{
                    const event=new Event('beforeinstallprompt',{cancelable:true});
                    window.dispatchEvent(event);
                    return event.defaultPrevented;
                }),true);
                assert.equal(await page.locator('#installBanner,#installBtn,.install-banner').count(),0);
                await page.locator('.visual-bottom-nav [data-page=routine]').click();
                assert.ok(await page.locator('#page-routine').isVisible());
            }
            await page.close();
        }
        console.log('PASS: sem aviso ao abrir, recarregar ou reabrir.');
    } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
