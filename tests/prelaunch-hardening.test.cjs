const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8');
const crypto=require('node:crypto').webcrypto;
function backup(){
 const ctx=vm.createContext({window:{},TextEncoder,crypto});
 vm.runInContext(source('module-data'),ctx);ctx.JornadaModuleData=ctx.window.JornadaModuleData;
 vm.runInContext(source('backup'),ctx);return ctx.window.BackupService;
}
const symbol={id:'symbol-123',label:'Água " < >',emoji:'🥤',category:'comer'};
const full={symbolsData:[symbol],guardians:[{id:1,name:'Mãe',phone:'11900000000',isPrimary:true}],history:[{id:2,text:'Água',emojis:'🥤',symbols:[symbol],timestamp:'21/12/2026'}],myCommunicationData:{phrases:[{id:'phrase-1',text:'Quero água',category:'Geral'}],trash:[],categories:['Geral'],favoriteSymbols:[symbol.id]}};
const file=data=>{const raw=JSON.stringify(data);return {size:Buffer.byteLength(raw),text:async()=>raw}};
test('backup válido mantém texto livre; rejeita identificadores hostis, nulos e estruturas inválidas antes da restauração',async()=>{
 const api=backup();
 assert.equal((await api.readAndValidate(file({data:full}))).data.symbolsData[0].label,symbol.label);
 for(const change of [{symbolsData:[null]},{symbolsData:[{...symbol,id:'x" onfocus="marker'}]},{symbolsData:[symbol,symbol]},
  {history:[null]},{history:[{...full.history[0],id:'1" onfocus="marker'}]},{history:[{...full.history[0],symbols:[null]}]},
  {myCommunicationData:{phrases:[null]}},{myCommunicationData:{categories:{}}},{myCommunicationData:{favoriteSymbols:null}},
  {guardians:[null]},{predictivePhraseData:{a:null}},{predictorData:{sequences:[null]}},{symbolUsage:{a:'5'}},
  {moduleData:{jornadaBiaEmotionHistoryV1:'[null]'}},{moduleData:{'bia-routine-sakura-v1':'{}'}},{moduleData:{'bia_sakura_activity_habits_v92':'[null]'}}]){
  await assert.rejects(api.readAndValidate(file({data:{...full,...change}})));
 }
 await assert.rejects(api.readAndValidate(file({type:'configuration',data:{symbolsData:[null]}})));
});
test('PIN cresce após reiniciar contexto e zera depois de autenticação correta',async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 let now=1000000;
 const make=()=>{const ctx=vm.createContext({window:{},localStorage:storage,sessionStorage:storage,crypto,TextEncoder,btoa,atob,Date:{now:()=>now}});vm.runInContext(source('security'),ctx);return ctx.window.SecurityService;};
 let api=make();await api.setPin('1234');
 for(let cycle=1;cycle<=3;cycle++){
  for(let i=0;i<5;i++){const result=await api.verifyPin('0000');assert.equal(result.reason,i===4?'locked':'wrong');}
  const delay=30000*2**(cycle-1);assert.equal(JSON.parse(map.get('jornadaGuardianAttempts')).lockUntil,now+delay);
  now+=delay-1;api=make();assert.equal((await api.verifyPin('1234')).reason,'locked');now++;
 }
 assert.equal((await api.verifyPin('1234')).ok,true);
 assert.equal(JSON.parse(map.get('jornadaGuardianAttempts')).count,0);
});
test('modo calmo suprime vibração e efeitos sem suprimir a voz explícita',()=>{
 const app=source('app'),vibrations=[];
 const ctx=vm.createContext({sensoryModeActive:true,currentPage:'sensory-crisis',navigator:{vibrate:p=>vibrations.push(p)}});
 vm.runInContext(app.slice(app.indexOf('        let audioContext = null;'),app.indexOf('        let onlineVoiceEnabled = false;')),ctx);
 ctx.vibrateFeedback(10);ctx.playClickSound();ctx.playSuccessSound();ctx.playErrorSound();assert.deepEqual(vibrations,[]);
 ctx.stopFeedback();assert.deepEqual(vibrations,[0]);ctx.sensoryModeActive=false;ctx.currentPage='home';
 ctx.vibrateFeedback(10);assert.deepEqual(vibrations,[0,10]);
 assert.match(app,/function speakSensory\(text\)\s*\{\s*speakText\(text, true\)/);
});
test('HTML e templates não interpolam handlers inline',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),app=source('app');
 assert.doesNotMatch(html,/\son\w+\s*=/i);
 assert.doesNotMatch(app,/\sonclick="/i);
 assert.match(app,/data-id="\$\{escapeHtml\(item.id\)\}"/);
});
