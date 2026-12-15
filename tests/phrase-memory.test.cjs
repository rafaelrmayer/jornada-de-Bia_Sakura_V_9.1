const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/phrase-memory.js'),'utf8'),{window});
const {matches,valid,score,summarize}=window.BiaMemoryRules;
const now=Date.UTC(2026,6,10,12),day=86400000,ctx={env:'casa',period:'tarde',activity:'game'};
const event=days=>({...ctx,id:'a|b',time:now-days*day});
const row=(days,context=ctx)=>summarize(days.map(event),context,now).get('a|b');
test('memória imediata só completa prefixo exato, sem repetir sequência pronta',()=>{
 assert.ok(matches(['1','2'],[1]));
 assert.ok(!matches(['1','2'],[2]));
 assert.ok(!matches(['1','2'],[1,2]));
});
test('recência decai e repetições no mesmo dia não consolidam preferência',()=>{
 assert.ok(row([1]).recent>row([5]).recent);
 assert.equal(row([7]).recent,0);
 assert.equal(row([0,0,0]).days.size,1);
 assert.match(score(row([1,8,30])).reason,/3 dias/);
 assert.doesNotMatch(score(row([0,0,0])).reason,/3 dias/);
});
test('contexto separa atividade, ambiente e horário e não infere localização',()=>{
 assert.ok(score(row([1,2])).bonus>score(row([1,2],{...ctx,activity:'draw'})).bonus);
 assert.equal(row([0],{...ctx,env:'escola'}).matches.size,0);
 assert.equal(row([0],{...ctx,period:'noite'}).matches.size,0);
 assert.doesNotMatch(score(row([0])).reason,/atividade/);
});
test('limite de eventos, datas inválidas, dados futuros e janela de 90 dias',()=>{
 assert.equal(valid([null,{},event(-1),event(90),event(89)],now).length,1);
 assert.equal(valid(Array.from({length:260},()=>event(0)),now).length,240);
});
