const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const release = read('js/release-privacy.js');
function environment(host, flag, pilot, store=false) {
  const element = () => ({ hidden:true, inert:true, removed:false, remove(){this.removed=true;},removeAttribute(){this.inert=false;} });
  const account=element(),sharing=element(),lab=element();
  const window={location:{hostname:host},__BIA_ENABLE_ACCOUNT_TESTS__:flag};
  const document={querySelector:sel=>sel==='.support-sharing'?sharing:account,documentElement:{dataset:{releasePilot:String(pilot),releaseStore:String(store)}},getElementById:()=>lab};
  vm.runInNewContext(release,{window,document});
  return {account,sharing,lab,window};
}
test('conta, compartilhamento e laboratório não ficam disponíveis em produção',()=>{
  for (const [host,flag,pilot] of [['jornada-de-bia-piloto.onrender.com',true,true],['rafaelrmayer.github.io',true,false],['localhost',false,false],['127.0.0.1',true,true],['localhost',undefined,false]]) {
    const {account,sharing,lab,window}=environment(host,flag,pilot);
    assert.equal(window.JBReleasePrivacy.development,false);
    for(const el of [account,sharing,lab])assert.equal(el.removed,true);
  }
});
test('teste explícito em loopback preserva a interface experimental sem ativá-la no piloto',()=>{
  const {account,sharing,lab,window}=environment('127.0.0.1',true,false);
  assert.equal(window.JBReleasePrivacy.development,true);
  assert.equal(account.hidden,false);
  assert.equal(sharing.hidden,false);
  assert.equal(lab.hidden,true);
  assert.equal(lab.inert,false);
});
test('candidato de loja não habilita laboratório nem conta mesmo em loopback',()=>{
  const {account,sharing,lab,window}=environment('127.0.0.1',true,false,true);
  assert.equal(window.JBReleasePrivacy.development,false);
  for(const el of [account,sharing,lab]) assert.equal(el.removed,true);
});
test('política e termos são públicos e incluídos no cache e build piloto',()=>{
  const html=read('index.html'),sw=read('sw.js'),pilot=read('scripts/build-render-pilot.py'),privacy=read('privacy.html');
  for (const file of ['privacy.html','terms.html']) {
    assert.match(html,new RegExp('href="'+file+'"'));
    assert.ok(sw.includes("'./"+file+"'"));
    assert.ok(pilot.includes('"'+file+'"'));
  }
  assert.match(privacy,/rafael10mayer@gmail\.com/);
  assert.match(privacy,/ARASAAC/);
  assert.match(privacy,/edge-tts/);
  assert.match(privacy,/AES-GCM/);
  assert.doesNotMatch(html,/Nada é apagado da conta|dados da conta na nuvem permanecem/);
});
test('a limpeza inclui os registros de tentativas do PIN e as permissões legadas da voz online',()=>{
  const storage=new Map([['guardianPinHash','x'],['jornadaGuardianAttempts','x'],['jornadaBia:onlineVoiceAllowedV1','true'],['medicalData','x'],['childProfile','x'],['jornadaBia:biometricCredential','x'],['outraAplicacao','x']]);
  const localStorage={get length(){return storage.size},key:i=>[...storage.keys()][i],removeItem:k=>storage.delete(k)};
  const window={};vm.runInNewContext(read('js/storage.js'),{window,localStorage});
  assert.equal(window.StorageService.clear(),true);
  assert.deepEqual([...storage],[['outraAplicacao','x']]);
});

test('links informativos externos ficam bloqueados sem PIN, sem afetar os links de ajuda',()=>{
  const source=read('js/app.js'),from=source.indexOf('        function guardInformationalLinks('),to=source.indexOf("        document.addEventListener('click', guardInformationalLinks",from);
  let blocked=0,unlockRequests=0,allowed=false;
  const ctx={guardianUnlocked:false,SecurityService:{isUnlocked:()=>allowed},window:{requestGuardianUnlock:()=>{unlockRequests++;return Promise.resolve(false);}},showToast(){}};
  vm.runInNewContext(source.slice(from,to),ctx);
  const evt=(link,type='click')=>({type,target:{closest:()=>link},preventDefault(){blocked++;},stopImmediatePropagation(){}});
  ctx.guardInformationalLinks(evt(null));
  assert.equal(blocked,0);
  ctx.guardInformationalLinks(evt({}));
  assert.equal(blocked,1);
  assert.equal(unlockRequests,1);
  ctx.guardInformationalLinks(evt({},'auxclick'));
  assert.equal(blocked,2);
  assert.equal(unlockRequests,1);
  ctx.guardianUnlocked=true;allowed=true;
  ctx.guardInformationalLinks(evt({}));
  assert.equal(blocked,2);
});

test('páginas legais não oferecem atalhos clicáveis para serviços externos',()=>{
  for(const file of ['privacy.html','terms.html'])assert.doesNotMatch(read(file),/<a[^>]+href="(?:https?:|mailto:)/i);
  const html=read('index.html');
  for(const match of html.matchAll(/<a[^>]+href="(?:https?:|mailto:)[^"]+"[^>]*>/gi))assert.match(match[0],/data-parental-link/);
});
test('voz online não mantém autorização persistente e encerra a sessão administrativa',()=>{
  const source=read('js/app.js');
  assert.match(source,/let onlineVoiceEnabled = false/);
  assert.match(source,/if \(!unlocked\) endOnlineVoice\(\)/);
  assert.match(source,/addEventListener\('pagehide', endOnlineVoice\)/);
});

test('política e termos identificam fornecedores, armazenamento e limites da voz',()=>{
  for(const file of ['privacy.html','terms.html']){
    const html=read(file);
    for(const ref of ['Microsoft Edge TTS','Francisca Neural','ARASAAC','Espanha','WhatsApp']) assert.ok(html.includes(ref),file+' '+ref);
    assert.match(html,/locais|localmente|dispositivo|aparelho/i);
  }
  const policy=read('privacy.html');
  assert.match(policy,/API intermediária.*Render \(Oregon, Estados Unidos\)/);
  assert.match(policy,/texto pode conter informações que a identifiquem/);
  assert.match(policy,/retenção, os logs/);
});
