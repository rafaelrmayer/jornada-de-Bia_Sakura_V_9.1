const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
function setup(){const ctx=vm.createContext({window:{}});for(const file of ['learning','neural-assistant','context-records','random-forest','rf-evaluation'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/'+file+'.js'),'utf8'),ctx);return ctx.window;}
function records(lib){const rows={};for(let i=0;i<16;i++)lib.JornadaContextRecords.record(rows,i%2?'casa|tarde|frase-personalizada':'escola|manhã|frase-personalizada','s'+i,i%2?'Quero ler.':'Quero desenhar.',123);return rows;}
test('previsões são congeladas antes do resultado e nenhum dado de treino é alterado',()=>{
 const lib=setup();const rows=records(lib);const before=JSON.stringify(rows);const model=new lib.JornadaRFEvaluation();model.begin(rows,{environment:'casa',time:'tarde'});const rf=model.pending.rfPrediction;const base=model.pending.baselinePrediction;assert.equal(JSON.stringify(rows),before);
 Object.values(rows).forEach(r=>r.text='Resposta posterior.');const result=model.complete('Quero dormir.');assert.equal(result.rfPrediction,rf);assert.equal(result.baselinePrediction,base);assert.equal(result.choice,'Quero dormir.');assert.equal(model.complete('segunda escolha'),null);
});
test('testes sem modelo suficiente são contados à parte e não entram nos percentuais pareados',()=>{
 const lib=setup();const engine=new lib.JornadaRFEvaluation();engine.begin({}, {environment:'auto',time:'noite'});const unavailable=engine.complete('Quero dormir.');assert.equal(unavailable.rfPrediction,null);
 const paired={rfPrediction:'A',baselinePrediction:'B',choice:'A'};const m=lib.JornadaRFEvaluation.metrics([unavailable,paired]);assert.equal(m.total,2);assert.equal(m.paired,1);assert.equal(m.rfCorrect,1);assert.equal(m.baselineCorrect,0);assert.equal(m.unavailable,1);
});
test('não sobrescreve teste pendente e cancelar não produz resultado',()=>{
 const lib=setup();const engine=new lib.JornadaRFEvaluation();engine.begin({}, {environment:'casa',time:'tarde'});assert.throws(()=>engine.begin({},{}));engine.cancel();assert.equal(engine.complete('A'),null);
});
test('regra simples usa contagens anteriores ao teste e preserva o legado',()=>{
 const lib=setup();const rows={'casa|tarde|quero|1':{text:'Antiga',count:90}};for(let i=0;i<3;i++)lib.JornadaContextRecords.record(rows,'casa|tarde|frase-personalizada','none','Atual',123);
 const engine=new lib.JornadaRFEvaluation();engine.begin(rows,{environment:'casa',time:'tarde'});assert.equal(engine.pending.baselinePrediction,'Atual');assert.equal(rows['casa|tarde|quero|1'].count,90);
});
test('escolha de teste é falada sem entrar no aprendizado ou contador geral',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');const calls=[];const ctx=vm.createContext({window:{JornadaRFEvaluationUI:{consume:()=>true}},speakText:t=>calls.push(t),recordPhraseUse:()=>{throw Error('não deve registrar');},contextBrain:{learn:()=>{throw Error('não deve treinar');}}});vm.runInContext(source.slice(source.indexOf('        function communicatePersonalPhrase('),source.indexOf('        function speakNaturalMessage(')),ctx);ctx.communicatePersonalPhrase('Quero ler.');assert.deepEqual(calls,['Quero ler.']);
});
test('acordo não comprova acerto e divergências ou ausências impedem decisão',()=>{
 const E=setup().JornadaRFEvaluation;
 assert.equal(E.decide('A','A','A').text,'A');
 assert.equal(E.decide('A','A','B').text,null);
 assert.equal(E.decide(null,'A','A').text,null);
 const base={version:2,choice:'B',baselinePrediction:'B',contextPrediction:'A',rfPrediction:'A',nnPrediction:'A'};
 const m=E.comparison([base,{...base,nnPrediction:'B'},{...base,rfPrediction:null},{choice:'B'}]);
 assert.equal(m.total,3);assert.equal(m.paired,2);assert.equal(m.split,1);
 assert.equal(m.agree,1);assert.equal(m.consensusHits,0);assert.equal(m.missing,1);
 assert.equal(m.baselineHits,2);assert.equal(m.nnHits,1);assert.equal(m.rfHits,0);
});
test('treino comparável usa só frases pessoais e congela os três resultados antes da escolha',()=>{
 const lib=setup(),engine=new lib.JornadaRFEvaluation(),rows={};
 const record=(env,period,text)=>lib.JornadaContextRecords.record(rows,env+'|'+period+'|frase-personalizada','none',text,100);
 for(const period of ['manhã','almoco','tarde','noite']){
   record('casa',period,'A');record('escola',period,'B');
 }
 for(let i=0;i<20;i++)lib.JornadaContextRecords.record(rows,'casa|tarde|quero','1,2','Outra',100);
 engine.begin(rows,{environment:'casa',time:'tarde'});
 assert.equal(engine.pending.trainingRows,8);
 assert.equal(engine.pending.contextPrediction,'A');
 assert.ok(engine.pending.nnPrediction);assert.ok(engine.pending.rfPrediction);
 assert.notEqual(engine.pending.baselinePrediction,'Outra');
 const before=JSON.stringify(engine.pending);
 record('casa','tarde','B');
 assert.equal(JSON.stringify(engine.pending),before);
 engine.complete('B');
 engine.begin(rows,{environment:'casa',time:'tarde'});
 assert.equal(engine.pending.contextPrediction,null);
 assert.equal(engine.pending.decision.state,'missing');
});

test('resumos preservam métricas e eliminam texto e contexto de avaliações antigas',()=>{
 const api=setup().JornadaRFEvaluation;
 const trial={version:2,kind:'manual-test',choice:'Nome fictício',contextPrediction:'Nome fictício',rfPrediction:'Nome fictício',nnPrediction:'Nome fictício',baselinePrediction:'Outra',time:1234567};
 const trials=[trial,{...trial,nnPrediction:'Outra'},{...trial,nnPrediction:null}];
 const compact=api.summaries(trials);
 assert.deepEqual(api.comparison(compact),api.comparison(trials));
 assert.deepEqual(api.summaries(compact),compact);
 assert.doesNotMatch(JSON.stringify(compact),/Nome|Outra|1234567|choice|Prediction/);
 assert.equal(api.summaries(Array(201).fill(trial)).length,200);
});
