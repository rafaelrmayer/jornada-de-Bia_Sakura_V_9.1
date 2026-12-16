const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:360,height:780}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.BIA_TEST_SITE||'http://127.0.0.1:8151');
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  await p.reload();
  await p.evaluate(()=>{
   setGuardianMode(true);showPage('assistant');window.spoken=[];speakText=t=>spoken.push(t);
   for(const period of ['manhã','almoco','tarde','noite']){
    for(const env of ['casa','escola']){
     JornadaContextRecords.record(contextBrain.stats,env+'|'+period+'|frase-personalizada','none',env==='casa'?'Ler':'Brincar');
    }
   }
   contextBrain.save();
   document.querySelector('#rfTestEnvironment').value='casa';
   document.querySelector('#rfTestTime').value='tarde';
   document.querySelector('#rfTestStart').click();
  });
  await p.waitForFunction(()=>!document.querySelector('#rfTestCancel').disabled,null,{timeout:6000});
  assert.ok(await p.locator('#biaAssistantSummary').isHidden());
  assert.equal(await p.locator('#rfTestLast').textContent(),'As previsões ficam ocultas até a escolha, para não influenciar o teste.');
  const result=await p.evaluate(()=>{
   communicatePersonalPhrase('Escolha diferente');
   return {trial:StorageService.getJSON('rfEvaluationData',[])[0],spoken,count:contextBrain.learnedCount()};
  });
  assert.equal(result.count,8);assert.deepEqual(result.spoken,['Escolha diferente']);
  assert.equal(result.trial.version,3);assert.equal(result.trial.paired,1);assert.equal(result.trial.contextHits,0);
  assert.doesNotMatch(JSON.stringify(result.trial),/Ler|Escolha diferente|Brincar|casa|tarde/);assert.equal(await p.locator('#rfTestExport').count(),0);
  assert.match(await p.locator('#rfTestMetrics').textContent(),/Rede neural — 0\/1/);
  await p.evaluate(()=>setGuardianMode(false));
  assert.equal(await p.locator('#rfTestLast').textContent(),'');
  assert.deepEqual(errors,[]);
  console.log('OK — três previsões offline, escolha preservada, treino separado e bloqueio');
 }finally{await browser.close();}
})();
