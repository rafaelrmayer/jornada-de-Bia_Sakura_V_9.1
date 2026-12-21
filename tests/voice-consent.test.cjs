const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');
function setup({production=false, available=true, localOnly=false}={}) {
  function element(initial={}) {
    const handlers = new Map();
    return {...initial, addEventListener(name, fn) {handlers.set(name, fn);},
      emit(name) {handlers.get(name)?.({preventDefault(){}});}};
  }
  const dialog = element({open:false, showModal(){this.open=true;}, close(){this.open=false;}});
  const check = element({checked:false});
  const activate = element({disabled:true});
  const cancel = element();
  const form = element();
  const notice = element({hidden:false});
  const status = {hidden:false};
  const voiceSelect = element({value:'default',dataset:{localOnly:String(localOnly)}});
  const els = {onlineVoiceConsentDialog:dialog, onlineVoiceConsentCheck:check,
    onlineVoiceActivate:activate, onlineVoiceCancel:cancel, onlineVoiceConsentForm:form,
    onlineVoiceTestNotice:notice, biaVoiceNotice:status};
  const previews = [], saved = [], window = element();
  const ctx = vm.createContext({
    voiceSelect, available, unlocked:false, guardianAccessRevision:0,
    onlineVoiceEnabled:false, currentVoice:'default', edgeAudioCache:new Map(),
    document:{getElementById:id=>els[id],documentElement:{dataset:{releaseProduction:String(production)}}},window,
    StorageService:{setItem:(...v)=>saved.push(v)},
    loadVoices(){voiceSelect.value=ctx.onlineVoiceEnabled?'edge-francisca':'default';},
    requireAdminAccess(){return ctx.unlocked;}, updateVoiceQuality(){},
    previewVoice(){previews.push([ctx.onlineVoiceEnabled,voiceSelect.value]);}, playClickSound(){},
    stopCurrentSpeech(){},
  });
  if (!available) dialog.showModal = undefined;
  vm.runInContext(source.slice(source.indexOf("        const voiceConsentDialog ="), source.indexOf("        voiceRateInput.addEventListener('input'")),ctx);
  vm.runInContext(source.slice(source.indexOf('        function endOnlineVoice()'),source.indexOf('        function setGuardianMode(')),ctx);
  return {ctx, dialog, check, activate, cancel, form, notice, voiceSelect, previews, saved, window,
    choose(value='edge-francisca'){voiceSelect.value=value;voiceSelect.emit('change');},
    authorize(){check.checked=true;check.emit('change');}, unlock(){ctx.unlocked=true;ctx.guardianAccessRevision++;},
    lock(){ctx.endOnlineVoice();ctx.unlocked=false;ctx.guardianAccessRevision++;}};
}

test('bloqueio, cancelamento e envio sem checkbox não ativam a voz online',()=>{
  const app = setup();
  app.choose();
  assert.equal(app.dialog.open,false);
  assert.equal(app.ctx.onlineVoiceEnabled,false);
  app.unlock();app.choose();
  assert.equal(app.dialog.open,true);
  assert.equal(app.voiceSelect.value,'default');
  assert.equal(app.check.checked,false);
  assert.equal(app.activate.disabled,true);
  app.form.emit('submit'); // submissão forçada, mesmo sem a validação HTML
  assert.equal(app.ctx.onlineVoiceEnabled,false);
  assert.equal(app.dialog.open,false);
  app.choose();app.authorize();app.cancel.emit('click');
  assert.equal(app.dialog.open,false);
  assert.equal(app.ctx.onlineVoiceEnabled,false);
  app.choose();app.authorize();app.dialog.emit('cancel');
  assert.equal(app.dialog.open,false);
  assert.deepEqual(app.previews,[]);
});

test('consentimento destacado só é válido na sessão atual e não é persistido',()=>{
  const app = setup({production:true});app.unlock();app.choose();
  assert.equal(app.notice.hidden,true);
  app.authorize();assert.equal(app.activate.disabled,false);
  app.form.emit('submit');
  assert.equal(app.ctx.onlineVoiceEnabled,true);
  assert.equal(app.voiceSelect.value,'edge-francisca');
  assert.deepEqual(app.previews,[[true,'edge-francisca']]);
  assert.deepEqual(app.saved,[]);
  app.ctx.edgeAudioCache.set('frase','audio');
  app.choose('default');
  assert.equal(app.ctx.onlineVoiceEnabled,false);
  assert.equal(app.ctx.edgeAudioCache.size,0);
  assert.deepEqual(app.saved,[['selectedVoice','default']]);
  app.choose();assert.equal(app.check.checked,false);
  app.authorize();app.form.emit('submit');app.window.emit('pagehide');
  assert.equal(app.ctx.onlineVoiceEnabled,false);
  assert.equal(app.voiceSelect.value,'default');
});

test('bloqueio e mudança de sessão invalidam autorização ainda pendente',()=>{
  const app = setup();app.unlock();app.choose();
  assert.equal(app.notice.hidden,false);
  app.authorize();app.lock();
  assert.equal(app.dialog.open,false);assert.equal(app.check.checked,false);
  app.unlock();app.form.emit('submit');assert.equal(app.ctx.onlineVoiceEnabled,false);
  app.choose();app.authorize();app.ctx.guardianAccessRevision++;
  app.form.emit('submit');assert.equal(app.ctx.onlineVoiceEnabled,false);
  assert.deepEqual(app.previews,[]);
});

test('sem diálogo disponível ou em modo local exclusivo, não há ativação externa',()=>{
  for(const opts of [{available:false},{localOnly:true}]) {
    const app = setup(opts);app.unlock();app.choose();
    assert.equal(app.dialog.open,false);assert.equal(app.ctx.onlineVoiceEnabled,false);
    assert.deepEqual(app.previews,[]);
  }
});
