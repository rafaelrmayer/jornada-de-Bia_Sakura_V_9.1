const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
function env(initial={}){const values=new Map(Object.entries(initial));const storage={get length(){return values.size;},key:i=>[...values.keys()][i],getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};const ctx=vm.createContext({window:{},localStorage:storage,sessionStorage:storage});for(const file of ['module-data','storage'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/'+file+'.js'),'utf8'),ctx);return {ctx,storage,values,api:ctx.window.JornadaModuleData};}
test('backup adicional inclui rotina, emoções, avaliação, voz e preferências sem credenciais',()=>{const e=env({'bia-routine-sakura-v1':'{"items":[]}',jornadaBiaEmotionHistoryV1:'[]','jornadaBia:rfEvaluationData':'[]',selectedVoice:'default',guardianPinHash:'segredo',jornadaGuardianUnlocked:'true',unrelated:'preservar'});const captured=e.api.snapshot(e.storage);assert.equal(Object.keys(captured).length,4);assert.equal(captured.guardianPinHash,undefined);const restored=env();e.api.restore(restored.storage,captured);assert.equal(restored.storage.getItem('jornadaBiaEmotionHistoryV1'),'[]');});
test('restauração valida todo o conjunto antes de escrever e rejeita chaves de sessão',()=>{const e=env();assert.throws(()=>e.api.restore(e.storage,{'bia-routine-sakura-v1':'{"items":[]}',jornadaGuardianUnlocked:'true'}));assert.equal(e.storage.length,0);assert.throws(()=>e.api.restore(e.storage,{'bia-routine-sakura-v1':{}}));});
test('limpeza geral alcança módulos adicionais e preserva dados de outros aplicativos',()=>{const e=env({'bia-routine-sakura-v1':'{"items":[]}',jornadaBiaEmotionHistoryV1:'[]','bia-experience-v1':'{}','bia-card-api-url':'https://api.example',unrelated:'preservar'});assert.equal(e.ctx.window.StorageService.clear(),true);assert.deepEqual([...e.values.entries()],[['unrelated','preservar']]);});
test('cache inicial cobre todos os scripts e folhas locais referenciados no HTML',()=>{const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8').split("self.addEventListener")[0];for(const [,asset] of html.matchAll(/(?:src|href)="((?:js|css)\/[^\"]+)"/g)){assert.ok(sw.includes("'./"+asset+"'"),asset);assert.ok(fs.existsSync(path.join(root,asset.split(/[?#]/,1)[0])),asset);}});
function backupService(){const e=env();e.ctx.JornadaModuleData=e.api;vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/backup.js'),'utf8'),e.ctx);return e.ctx.window.BackupService;}
test('leitura continua aceitando backup legado sem módulos adicionais',async()=>{const service=backupService();const text=JSON.stringify({type:'full',backupVersion:3,data:{symbolsData:[],guardians:[]}});const result=await service.readAndValidate({size:text.length,text:async()=>text});assert.equal(result.backupVersion,3);assert.equal(result.data.moduleData,undefined);});
test('backup de configuração não restaura campos pessoais nem dados de módulos extras',async()=>{const service=backupService();const text=JSON.stringify({type:'configuration',backupVersion:4,data:{symbolsData:[],theme:'blue',guardians:[{name:'teste'}],moduleData:{jornadaGuardianUnlocked:'true'}}});const result=await service.readAndValidate({size:text.length,text:async()=>text});assert.equal(result.data.theme,'blue');assert.equal(result.data.guardians,undefined);assert.equal(result.data.moduleData,undefined);});
test('preferência de voz guiada entra no backup protegido e na limpeza geral',()=>{
 const value=JSON.stringify({enabled:true,focus:false,rate:0.9,volume:0.8,voice:''});
 const e=env({'bia-guided-voice-v1':value,unrelated:'preservar'});
 assert.equal(e.api.snapshot(e.storage)['bia-guided-voice-v1'],value);
 e.ctx.window.StorageService.clear();
 assert.equal(e.storage.getItem('bia-guided-voice-v1'),null);
 assert.equal(e.storage.getItem('unrelated'),'preservar');
});

test('backup legado não transporta saúde para a restauração',async()=>{
 const service=backupService(),text=JSON.stringify({type:'full',backupVersion:3,data:{symbolsData:[],guardians:[],medicalData:{allergies:['teste']}}});
 const result=await service.readAndValidate({size:text.length,text:async()=>text});assert.equal(result.data.medicalData,undefined);
});
test('exportação completa exclui saúde mesmo se o chamador a fornecer',async()=>{
 const e=env();Object.assign(e.ctx,{JornadaModuleData:e.api,TextEncoder,crypto:require('node:crypto').webcrypto,Blob,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},setTimeout(){},document:{createElement:()=>({click(){}})},BackupCrypto:{encrypt:async p=>({encrypted:true})}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/backup.js'),'utf8'),e.ctx);
 const payload=await e.ctx.window.BackupService.export({symbolsData:[],guardians:[],medicalData:{gesture:'privado'}},{password:'test-only-password'});
 assert.equal(payload.data.medicalData,undefined);assert.equal(payload.data.symbolsData.length,0);
});

test('ficha desativada não expõe funções de backup médico',()=>{const e=env();vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/backup.js'),'utf8'),e.ctx);for(const key of ['exportHealth','readHealth','selectHealthFields']) assert.equal(key in e.ctx.window.BackupService,false);});

test('exclusão dos dados de saúde preserva preferências e relatos de outros módulos', () => {
 const e = env({medicalData: '{}', theme: 'dark', 'jb_word_goals_v2': '{}', 'jornadaBia:myCommunicationData': '{}'});
 assert.equal(e.ctx.window.StorageService.removeItem('medicalData'), true);
 assert.deepEqual([...e.values.keys()], ['theme', 'jb_word_goals_v2', 'jornadaBia:myCommunicationData']);
});

test('backup em processamento não baixa arquivo se a sessão foi bloqueada',async()=>{
 const e=env();let downloads=0,allowed=true;
 Object.assign(e.ctx,{JornadaModuleData:e.api,TextEncoder,crypto:require('node:crypto').webcrypto,Blob,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},setTimeout(){},document:{createElement:()=>({click(){downloads++}})},BackupCrypto:{encrypt:async()=>{allowed=false;return {encrypted:true}}}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/backup.js'),'utf8'),e.ctx);
 const result=await e.ctx.window.BackupService.export({symbolsData:[],guardians:[]},{password:'senha-ficticia-teste',canDownload:()=>allowed});
 assert.equal(result,null);assert.equal(downloads,0);
});

test('backup geral ignora perfil e limita contatos, inclusive em arquivos antigos',async()=>{
 const service=backupService();
 const contact={id:1,name:'Mãe',phone:'11900000000',isPrimary:true};
 const data={symbolsData:[],childProfile:{name:'Privado',photo:'Foto'},medicalData:{allergies:['Leite']},
   guardians:[{...contact,email:'antigo',relationship:'antigo',observations:'antigo'}]};
 const text=JSON.stringify({type:'full',backupVersion:3,data});
 const file={size:text.length,text:async()=>text};
 const loaded=await service.readAndValidate(file);
 assert.deepEqual(JSON.parse(JSON.stringify(loaded.data)),{symbolsData:[],guardians:[contact]});
});

test('aprendizado protegido rejeita formatos antigos, texto, dados extras e frequências exatas fora das faixas',()=>{
 const {api}=env();
 const key='jornadaBia:cardPracticeBkt:v1:water';
 const safe={model:{agua:5},progress:{[key]:[true,false]}};
 api.validateLearning(safe);
 for(const data of [
   {...safe,name:'Ana'}, {...safe,progress:{[key]:['Ana']}},
   {...safe,progress:{[key]:Array(51).fill(true)}},
   {...safe,progress:{jb_word_goals_v2:'{}'}},
   ...[{agua:7},{agua:'5'},{'agua|medico':1},{'board-quero|Ana':1},{phraseUsage:'{}'},{predictorData:'{}'}].map(model=>({...safe,model}))
 ])assert.throws(()=>api.validateLearning(data));
});

test('aprendizado não exporta apenas textos ou cartões privados e não preenche cartão renomeado',()=>{
 const cards=[{id:'agua',category:'comer',label:'Beber água',emoji:'🥤'}];
 const {api,storage}=env({symbolsData:JSON.stringify([{...cards[0],label:'Ana'}]),symbolUsage:'{"agua":15}',phraseUsage:'{"Ana":20}'});
 const empty=api.learningSnapshot(storage,cards);
 assert.equal(Object.keys(empty.model).length,0);
 assert.throws(()=>api.validateLearning(empty));
 const writes=api.learningWrites(storage,cards,{model:{agua:10},progress:{}});
 assert.equal(Object.keys(writes.values).length,0);
});
