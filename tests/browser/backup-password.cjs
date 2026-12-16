const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:320,height:640}});
  p.setDefaultTimeout(8000);
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message));
  p.on('download',()=>issues.push('download'));
  p.on('dialog',async d=>{issues.push(d.type());await d.dismiss();});
  await p.goto(process.env.BIA_TEST_SITE||'http://127.0.0.1:8179');
  await p.evaluate(()=>{
   setGuardianMode(true);showPage('settings');
   document.getElementById('support-account').open=true;
   StorageService.setJSON('rfEvaluationData',[{kind:'manual-test',version:2,choice:'privado',contextPrediction:'privado'}]);
  });
  assert.equal(await p.locator('#rfTestExport').count(),0);
  const key='jornadaBia:rfEvaluationData';
  const copy=await p.evaluate(k=>collectBackupData().moduleData[k],key);
  assert.doesNotMatch(copy,/privado|choice/);
  assert.equal(JSON.parse(copy)[0].version,3);
  assert.match(await p.evaluate(k=>localStorage.getItem(k),key),/privado/);
  for(const action of ['cancel','escape','lock']){
   await p.click('#exportConfigBtn');
   const field=p.locator('#backupPasswordField');
   assert.equal(await field.getAttribute('type'),'password');
   await field.fill('curta');
   await p.click('#backupPasswordForm [type=submit]');
   assert.equal(await field.isVisible(),true);
   await field.fill('exemplo fictício');
   if(action==='lock')await p.evaluate(()=>setGuardianMode(false));
   if(action==='cancel')await p.click('#backupPasswordCancel');
   if(action==='escape')await p.keyboard.press('Escape');
   await p.waitForSelector('#backupPasswordDialog',{state:'hidden'});
   assert.equal(await field.inputValue(),'');
  }
  assert.deepEqual(issues,[]);
  console.log('OK — senha mascarada, cancelamento, Escape, bloqueio e resumo de registros antigos.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
