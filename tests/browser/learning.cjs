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
  const result=await page.evaluate(()=>{
    speakText=()=>{};
    autoSpeak=true;
    addSymbol(symbolsData[0]);addSymbol(symbolsData[1]);
    const before=[predictor.interactions,contextBrain.learnedCount(),Object.keys(symbolUsage).length];
    document.querySelector('#speakBtn').click();
    const after=[predictor.interactions,contextBrain.learnedCount(),Object.keys(symbolUsage).length];
    selectedSymbols=[symbolsData[0],symbolsData[2]];
    confirmSymbols('Alternativa');
    clearMessage();
    const first=contextBrain.lastPrediction;
    const evidence=document.querySelector('#adaptiveInsight').textContent;
    document.querySelector('#aiDislikeBtn').click();
    const second=contextBrain.lastPrediction;
    for(let i=0;i<10;i++)contextBrain.learn('Teste '+i,{standalone:true});
    contextBrain.render();
    return {before,after,first,second,evidence};
  });
  console.log(result,errors);
  assert.deepEqual(result.before,[0,0,0]);
  assert.deepEqual(result.after,[1,1,2]);
  assert.notEqual(result.first,result.second);
  assert.doesNotMatch(result.evidence,/%/);
  await page.waitForFunction(()=>document.querySelector('#biaAssistantSummary').textContent.startsWith('Em observação'),null,{timeout:5000});
  await page.evaluate(()=>{
    window.SecurityService.isUnlocked=()=>true;
    document.querySelector('#rfTestStart').click();
  });
  await page.waitForFunction(()=>!document.querySelector('#rfTestCancel').disabled,null,{timeout:5000});
  await page.evaluate(()=>{
    window.confirm=()=>true;
    document.querySelector('#learningScope').value='all';
    document.querySelector('#biaAiClear').click();
  });
  await page.waitForFunction(()=>typeof contextBrain!=='undefined'&&contextBrain.learnedCount()===0,null,{timeout:5000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('aiFeedback')),null);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})()
