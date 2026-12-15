const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:360,height:780}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.BIA_TEST_SITE||'http://127.0.0.1:8151');
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.reload();
  const enter=()=>page.evaluate(()=>{showPage('assistant');document.querySelector('#memoryDetails').open=true;});
  await enter();
  const click=id=>page.locator('#'+id).click({timeout:4000});
  assert.ok(await page.locator('#memoryPause').isDisabled());
  await page.evaluate(()=>{setGuardianMode(true);window.speechCount=0;speakText=()=>window.speechCount++;});
  await click('memoryHelp');
  const speak=()=>page.evaluate(()=>{
    selectedSymbols=symbolsData.slice(0,2);
    document.getElementById('speakBtn').click();
    return [window.speechCount,contextBrain.learnedCount(),predictor.interactions,StorageService.getJSON('phraseMemoryV2',[]).length];
  });
  assert.deepEqual(await speak(),[1,0,0,0]);
  await click('memoryHelp');
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('bia:activity-selected',{detail:{tab:'game'}})));
  assert.deepEqual(await speak(),[2,1,1,1]);
  assert.equal(await page.evaluate(()=>StorageService.getJSON('phraseMemoryV2',[])[0].activity),'game');
  await click('memoryPause');
  assert.deepEqual(await speak(),[3,1,1,1]);
  await page.reload();
  await enter();
  assert.ok(await page.evaluate(()=>BiaMemory.paused()));
  await page.evaluate(()=>setGuardianMode(true));
  await click('memoryPause');
  assert.equal(await page.locator('#memoryList option').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  page.once('dialog',dialog=>dialog.accept());
  await click('memoryForget');
  assert.equal(await page.evaluate(()=>StorageService.getJSON('phraseMemoryV2',[]).length),0);
  assert.equal(await page.evaluate(()=>contextBrain.learnedCount()),1);
  const ranking=await page.evaluate(()=>{
    selectedSymbols=[symbolsData[0]];
    const entries=[1,2].map(i=>[selectedSymbols[0].id,symbolsData[i].id].join('|'));
    predictiveEngine.data=Object.fromEntries(entries.map((id,i)=>[id,{count:1,text:'Opção '+i,hours:[]}]));
    const order=()=>predictiveEngine.suggest(selectedSymbols,3).map(r=>r.text);
    const before=order();
    BiaMemory.record(entries[1],contextBrain.environment,contextBrain.timeBucket());
    const after=order();
    BiaMemory.forget(entries[1]);
    return [before,after,order()];
  });
  assert.deepEqual(ranking,[['Opção 0','Opção 1'],['Opção 1','Opção 0'],['Opção 0','Opção 1']]);
  await page.evaluate(()=>setGuardianMode(false));
  assert.ok(await page.locator('#memoryPause').isDisabled());
  assert.deepEqual(errors,[]);
  console.log('OK — revisão, bloqueio, pausa persistente, atividade, ajuda, fala, exclusão e uso offline');
 }finally{await browser.close();}
})();
