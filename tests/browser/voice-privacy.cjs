// Executar na versão completa com serviços externos interceptados.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const site = new URL(process.env.BIA_TEST_SITE || 'http://127.0.0.1:8177/');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH || undefined});
  try {
    const context = await browser.newContext({serviceWorkers:'block'});
    const external = [], speech = [];
    await context.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (url.origin === site.origin) return route.continue();
      if (url.hostname === 'servi-o-edge-tts.onrender.com' && req.method() === 'POST') {
        speech.push(req.postDataJSON().text);
      } else external.push(url.origin);
      return route.abort();
    });
    const p = await context.newPage();
    await p.addInitScript(() => {
      localStorage.selectedVoice = 'edge-francisca';
      window.spoken = [];
      const local = {name:'Local',lang:'pt-BR',localService:true};
      const remote = {name:'Remota',lang:'pt-BR',localService:false,default:true};
      window.SpeechSynthesisUtterance = class {constructor(text) {this.text=text;}};
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[remote,local], cancel(){}, resume(){}, addEventListener(){},
        speak(u){ window.spoken.push([u.text,u.voice?.name]); }
      }});
    });
    await p.goto(site.href);
    const choose = () => p.locator('#voiceSelect').selectOption('edge-francisca',{force:true});
    const checkLocal = async () => {
      assert.equal(await p.inputValue('#voiceSelect'),'default');
      assert.equal(await p.locator('#voiceSelect option[value=Remota]').count(),0);
      await p.evaluate(()=>speakText('Texto fictício'));
      assert.deepEqual(await p.evaluate(()=>spoken.at(-1)),['Texto fictício','Local']);
    };
    await checkLocal();
    await p.evaluate(()=>showPage('settings'));
    await choose();
    await checkLocal();
    await p.evaluate(()=>setGuardianMode(true));
    p.once('dialog', d=>d.dismiss());
    await choose();
    await checkLocal();
    assert.deepEqual(speech,[]);
    p.once('dialog', d=>d.accept());
    const requested = p.waitForRequest(r=>r.url().includes('servi-o-edge-tts') && r.method()==='POST',{timeout:5000});
    await choose();
    assert.equal(await p.inputValue('#voiceSelect'),'edge-francisca');
    const request = await requested;
    assert.deepEqual(Object.keys(request.postDataJSON()).sort(),['pitch','rate','text','voice']);
    assert.equal(request.headers().referer,undefined);
    assert.equal(request.headers().cookie,undefined);
    await p.evaluate(()=>{
      edgeAudioCache.set('Exemplo',new Blob(['teste']));
      setGuardianMode(false);
    });
    assert.deepEqual(await p.evaluate(()=>[onlineVoiceEnabled,edgeAudioCache.size]),[false,0]);
    await checkLocal();
    await p.evaluate(()=>setGuardianMode(true));
    p.once('dialog', d=>d.accept());
    const next=p.waitForRequest(r=>r.url().includes('servi-o-edge-tts') && r.method()==='POST');
    await choose();
    await next;
    await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    await checkLocal();
    await p.reload();
    await checkLocal();
    assert.equal(speech.length,2);
    assert.deepEqual(external,[]);
    console.log('OK — voz local, preferência antiga, bloqueio, recusa, confirmação e recarga.');
  } finally { await browser.close(); }
})();
