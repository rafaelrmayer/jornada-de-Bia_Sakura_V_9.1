const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(){const ctx=vm.createContext({window:{},crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,btoa,atob});vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/backup-crypto.js'),'utf8'),ctx);return ctx.window.BackupCrypto;}
test('backup grande com Unicode faz ida e volta sem exceder limite de argumentos',async()=>{
 const service=setup(),payload={text:'Comunicação 🌸 '.repeat(35000)},encrypted=await service.encrypt(payload,'senha-teste-grande');
 assert.ok(encrypted.ciphertext.length>500000);
 const restored=await service.decrypt(encrypted,'senha-teste-grande');assert.equal(restored.text,payload.text);
 await assert.rejects(service.decrypt(encrypted,'outra-senha'));
});

test('backup criptografado maior que 5 MiB pode ser reaberto e limites não geram arquivo inválido',async()=>{
 const password='senha-apenas-teste';
 let file,downloads=0;
 const ctx=vm.createContext({
  window:{},crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,btoa,atob,
  Blob,URL:{createObjectURL:blob=>{file=blob;return 'blob:test';},revokeObjectURL(){}},
  document:{createElement:()=>({click(){downloads++;}})},setTimeout(){},prompt:()=>password
 });
 ctx.BackupCrypto=setup();
 ctx.window.BackupCrypto=ctx.BackupCrypto;
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/backup.js'),'utf8'),ctx);
 const api=ctx.window.BackupService,mb=1024*1024;
 const largeHistory=n=>Array.from({length:50},(_,i)=>({id:i+1,text:'🌸'.repeat(n),emojis:'',symbols:[],timestamp:'21/12/2026'}));
 const data={symbolsData:[],guardians:[],history:largeHistory(21000)};
 await api.export(data,{password});
 assert.ok(file.size>5*mb&&file.size<7*mb);
 const copy=await api.readAndValidate(file,()=>password);
 assert.equal(copy.data.history[0].text,data.history[0].text);
 data.history=largeHistory(31500);
 await assert.rejects(api.export(data,{password}),{code:'BACKUP_TOO_LARGE'});
 assert.equal(downloads,1);
 await assert.rejects(api.readAndValidate({size:7*mb+1}),{code:'BACKUP_TOO_LARGE'});
 await assert.rejects(api.readAndValidate(new Blob([JSON.stringify({type:'full',data})])),{code:'BACKUP_TOO_LARGE'});
});
