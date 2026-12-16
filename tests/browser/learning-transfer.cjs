const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const site=process.env.BIA_TEST_SITE||'http://127.0.0.1:8179';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
 try{
  const external=[];
  async function device(){
   const page=await browser.newPage();
   page.setDefaultTimeout(6000);
   page.on('pageerror',e=>external.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(site))external.push(new URL(r.url()).origin);});
   await page.goto(site);
   assert.equal(await page.locator('#dataAccountTitle,#dataSharingConnect,script[src*=google-access]').count(),0);
   await page.evaluate(()=>{
    setGuardianMode(true);showPage('settings');
    document.getElementById('support-account').open=true;
    window.confirm=()=>true;
   });
   return page;
  }
  const a=await device(),b=await device();
  await a.evaluate(()=>{
   for(const id of ['water','music','color','shape','phrase','sequence','words'])
    localStorage.setItem('jornadaBia:cardPracticeBkt:v1:'+id,'[true,false]');
   localStorage.symbolsData=JSON.stringify(defaultSymbols.map(c=>c.id==='pizza'?{...c,label:'Maria'}:c));
   localStorage.symbolUsage=JSON.stringify({agua:17,pizza:3,medico:8,musica:7,Maria:12});
   localStorage.predictorData=JSON.stringify({frequency:{'board-quero|agua':9,'comer|pizza':7,'agua|Maria':8},phraseUsage:{'Maria 11999999999':8},sequences:[{timestamp:123456789}]});
   localStorage.phraseUsage=JSON.stringify({'Quero brincar':7});
   localStorage.jb_word_goals_v2=JSON.stringify({goals:[{word:'brincar',logs:[]}],capture:true,notes:{'2026-01-01':'privado'}});
   localStorage.guardians='[{"name":"privado"}]';
   localStorage.symbolHistory='[{"symbols":[{"label":"privado"}]}]';
   localStorage.guardianPinHash='privado';
   localStorage.jornadaBiaEmotionHistoryV1='["privado"]';
  });
  assert.equal(await a.evaluate(()=>collectBackupData().moduleData['jornadaBia:cardPracticeBkt:v1:music']),'[true,false]');
  const download=a.waitForEvent('download');
  await a.click('#exportLearningBtn');
  await require('./fill-backup-password.cjs')(a,'senha fictícia de teste');
  const bytes=await fs.readFile(await (await download).path());
  assert.equal(JSON.parse(bytes).encrypted,true);
  assert.doesNotMatch(bytes.toString(),/privado|brincar/);
  const plain=await a.evaluate(x=>BackupCrypto.decrypt(x,'senha fictícia de teste'),JSON.parse(bytes));
  assert.deepEqual(plain.data.model,{agua:10,musica:5,'board-quero|agua':5});
  assert.equal(Object.keys(plain.data.progress).length,7);
  for(const attempts of Object.values(plain.data.progress))assert.deepEqual(attempts,[true,false]);
  assert.doesNotMatch(JSON.stringify(plain),/Maria|privado|medico|pizza|11999999999|123456789|Quero brincar|exportedAt|2026-01-01|jb_word_goals/);
  const file={name:'aprendizado.json',mimeType:'application/json',buffer:bytes};
  await b.evaluate(async text=>{
   const blob=new Blob([text]);
   const p=await BackupService.readAndValidate(blob,()=> 'senha fictícia de teste');
   if(JSON.stringify(p).includes('privado'))throw Error('dado extra');
   if(Object.keys(p.data.progress).filter(k=>k.includes('cardPractice')).length!==7)throw Error('tentativas ausentes');
   const full=collectBackupData();
   if(full.moduleData['jornadaBia:cardPracticeBkt:v1:water'])throw Error('destino já tinha exercícios');
   const bad={...p.data,model:{guardianPinHash:'{}'}};
   let rejected=false;
   try{JornadaModuleData.validateLearning(bad);}catch{rejected=true;}
   if(!rejected)throw Error('chave indevida');
   rejected=false;
   try{await BackupService.readAndValidate(blob,()=> 'senha incorreta');}catch{rejected=true;}
   if(!rejected)throw Error('senha incorreta aceita');
   localStorage.jb_word_goals_v2=JSON.stringify({goals:[],notes:{'2026-01-01':'destino'}});
   localStorage.symbolUsage='{"musica":2}';
   localStorage.setItem('jornadaBia:cardPracticeBkt:v1:music','[false]');
   localStorage.phraseUsage='{"antigo":2}';
   localStorage.guardians='[]';
  },bytes.toString());
  const reload=b.waitForNavigation();
  await b.setInputFiles('#importDataInput',file);
  await require('./fill-backup-password.cjs')(b,'senha fictícia de teste');
  await reload;
  assert.deepEqual(await b.evaluate(()=>JSON.parse(localStorage.symbolUsage)),{agua:10,musica:2});
  assert.deepEqual(await b.evaluate(()=>JSON.parse(localStorage.predictorData).frequency),{'board-quero|agua':5});
  assert.equal(await b.evaluate(()=>localStorage.getItem('jornadaBia:cardPracticeBkt:v1:music')),'[false]');
  assert.deepEqual(await b.evaluate(()=>[localStorage.phraseUsage,localStorage.guardians,localStorage.getItem('jornadaBia:cardPracticeBkt:v1:words')]),['{"antigo":2}','[]','[true,false]']);
  const garden=await b.evaluate(()=>JSON.parse(localStorage.jb_word_goals_v2));
  assert.deepEqual(garden.goals,[]);

  assert.equal(garden.notes['2026-01-01'],'destino');
  assert.deepEqual(external,[]);
  console.log('OK — transferência criptografada em dois perfis, sem conta, senha incorreta, preservação do destino e isolamento.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
