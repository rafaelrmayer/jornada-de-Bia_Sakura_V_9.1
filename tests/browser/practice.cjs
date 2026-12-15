const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:360,height:780}});
  p.setDefaultTimeout(4500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.BIA_TEST_SITE||'http://127.0.0.1:8151');
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  await p.reload();
  await p.evaluate(()=>showPage('word-goals'));
  const click=id=>p.locator('#'+id).click();
  const select=id=>p.locator('#practiceTopic').selectOption(id);
  const answer=label=>p.locator('#cardPracticeChoices button').filter({hasText:label}).click();
  const attempts=id=>p.evaluate(id=>StorageService.getJSON('cardPracticeBkt:v1:'+id,[]),id);
  const history=()=>p.evaluate(()=>[contextBrain.learnedCount(),predictor.interactions,localStorage.phraseUsage]);
  const before=await history();
  await p.locator('#cardPracticeBkt summary').first().click();
  for(const [id,label] of Object.entries({water:'Água',music:'Música',color:'Azul',shape:'Triângulo',phrase:'comer',sequence:'Enxaguar',words:'Feliz'})){
   await select(id);
   await click('cardPracticeStart');
   assert.equal(await p.locator('#cardPracticeChoices button').count(),3);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await answer(label);
   assert.deepEqual(await attempts(id),[true]);
  }
  await select('water');
  await click('cardPracticeStart');await click('cardPracticeHint');await answer('Água');
  await click('cardPracticeStart');await click('cardPracticeCancel');
  await click('practicePrivate');await click('cardPracticeStart');await answer('Música');await click('practicePrivate');
  await p.evaluate(()=>BiaMemory.pause(true));await click('cardPracticeStart');await answer('Água');
  await p.evaluate(()=>{BiaMemory.pause(false);BiaMemory.help(true);});
  await click('cardPracticeStart');await answer('Água');
  await p.evaluate(()=>BiaMemory.help(false));
  assert.deepEqual(await attempts('water'),[true]);
  for(let i=0;i<3;i++){await click('cardPracticeStart');await answer('Música');}
  await select('music');await click('practiceReview');
  assert.equal(await p.locator('#practiceTopic').inputValue(),'water');
  await p.locator('#practiceReport summary').click();
  const results=p.locator('#practiceResults');
  await p.waitForFunction(()=>document.querySelector('#practiceResults').textContent.includes('Desbloqueie'));
  await p.evaluate(()=>setGuardianMode(true));
  assert.match(await results.innerText(),/1\/4/);
  await p.evaluate(()=>setGuardianMode(false));
  assert.doesNotMatch(await results.innerText(),/1\/4/);
  assert.deepEqual(await history(),before);
  await p.evaluate(()=>BiaLearning.clear(localStorage,'practice'));
  assert.deepEqual(await attempts('water'),[]);
  assert.deepEqual(await attempts('music'),[]);
  assert.deepEqual(errors,[]);
  console.log('OK — 7 atividades, pausa, prática com ajuda, privacidade e revisão offline');
 }finally{await browser.close();}
})();
