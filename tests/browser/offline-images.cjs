// Para reproduzir o Render, sirva os PNG com Vary: Accept, Accept-Encoding e Cache-Control: no-store.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage();
  await p.goto(process.env.BIA_TEST_SITE||'http://127.0.0.1:8151');
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  const paths=await p.evaluate(async()=>{
    const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('jornada-bia-sakura-')));
    const entries=(await cache.keys()).filter(r=>r.url.includes('/assets/arasaac/')&&r.url.endsWith('.png'));
    return entries.map(r=>r.url);
  });
  assert.equal(paths.length,12);
  await p.context().setOffline(true);
  await p.reload();
  const failed=await p.evaluate(async urls=>{
    const failures=[];
    for(const url of urls){
      const image=new Image();image.src=url;
      try{await image.decode();if(!image.naturalWidth)failures.push(url);}catch{failures.push(url);}
    }
    return failures;
  },paths);
  assert.deepEqual(failed,[]);
  console.log('OK — 12 pictogramas offline após recarga');
 }finally{await browser.close();}
})();
