const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
(async()=>{
 const site=process.env.BIA_TEST_SITE||'http://127.0.0.1:8179';
 const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:320,height:600}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(site).origin)errors.push('externo');});
  await page.goto(site);
  await page.evaluate(()=>{
   setGuardianMode(true);showPage('settings');
   document.getElementById('support-account').open=true;
   localStorage.symbolUsage='{"agua":9}';
   localStorage.phraseUsage='{"Frase privada":1}';
   window.received=[];
   window.mode='cancel';
   Object.defineProperty(navigator,'canShare',{value:()=>mode!=='unsupported'});
   Object.defineProperty(navigator,'share',{value:async payload=>{
    if(!navigator.userActivation.isActive||Object.keys(payload).join()!=='files'||payload.files.length!==1)throw Error('payload');
    const f=payload.files[0];
    received.push([f.name,await f.text()]);
    if(mode==='cancel')throw new DOMException('','AbortError');
    if(mode==='fail')throw new Error();
   }});
  });
  async function prepare(mode,full=false){
   await page.evaluate(m=>window.mode=m,mode);
   await page.click('#openBackupShare');
   if(full){
    await page.selectOption('#shareKind','full');
    page.once('dialog',d=>d.accept());
   }
   await page.fill('#sharePassword','senha fictícia');
   await page.click('#prepareShare button');
   await page.waitForSelector('#shareActions');
   assert.equal(await page.inputValue('#sharePassword'),'');
   assert.equal(await page.locator('#backupShare').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  }
  await prepare('cancel');
  await page.click('#sendBackup');
  await page.waitForFunction(()=>document.querySelector('#shareNotice').textContent.includes('cancelado'));
  await page.evaluate(()=>window.mode='fail');
  await page.click('#sendBackup');
  await page.waitForFunction(()=>document.querySelector('#shareNotice').textContent.includes('upload'));
  await page.evaluate(()=>window.mode='ok');
  await page.click('#sendBackup');
  await page.waitForFunction(()=>document.querySelector('#shareActions').hidden);
  const result=await page.evaluate(async()=>{
   const [name,text]=received.at(-1);
   const plain=await BackupCrypto.decrypt(JSON.parse(text),'senha fictícia');
   return [name,received.length,plain.type,plain.data.model.agua,text.includes('senha fictícia'),JSON.stringify(plain).includes('privada')];
  });
  assert.deepEqual(result,['copia-protegida.json',3,'learning',5,false,false]);
  await page.click('#dismissShare');
  await prepare('unsupported',true);
  assert.equal(await page.isVisible('#sendBackup'),false);
  const downloaded=page.waitForEvent('download');
  await page.click('#downloadPrepared');
  const file=JSON.parse(await fs.readFile(await (await downloaded).path(),'utf8'));
  assert.equal(file.encrypted,true);
  assert.equal(await page.evaluate(async f=>(await BackupCrypto.decrypt(f,'senha fictícia')).type,file),'full');
  await page.evaluate(()=>{setGuardianMode(false);document.getElementById('sendBackup').click();});
  assert.equal(await page.isVisible('#backupShare'),false);
  assert.equal(await page.evaluate(()=>received.length),3);
  assert.deepEqual(errors,[]);
  console.log('OK — compartilhamento simulado, cancelamento, falha, nova tentativa, download e bloqueio.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
