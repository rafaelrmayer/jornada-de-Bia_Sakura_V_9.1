/* Avaliação manual local: previsão congelada antes da escolha, sem treino com o teste. */
(function(global){
  'use strict';
  class JornadaRFEvaluation {
    constructor(){this.pending=null;}
    // Comparação experimental. Nunca dispara fala ou seleção.
    static decide(contextual,forest,neural){
      const labels=[contextual,forest,neural];
      if(labels.some(v=>typeof v!=='string'||!v.trim()))return {state:'missing',text:null};
      if(new Set(labels.map(v=>v.trim())).size!==1)return {state:'split',text:null};
      return {state:'agree',text:contextual.trim()};
    }
    // Manter as métricas sem registrar frases, ambiente, período ou horário.
    static summaries(trials){
      return trials.filter(t=>t?.kind==='manual-test' && (t.version===3||typeof t.choice==='string')).slice(-200).map(t=>{
        const item={kind:'manual-test',version:3};
        if(t.version!==2 && t.version!==3 || t.legacy===true)return {...item,legacy:true};
        const counts=t.version===3?t:this.comparison([t]);
        for(const key of ['paired','missing','split','agree','contextHits','rfHits','nnHits','baselineHits','consensusHits']){
          item[key]=Number(counts[key]===1);
        }
        return item;
      });
    }
    static comparison(trials){
      const current=trials.filter(t=>t.version===2);
      const counts={total:current.length,paired:0,missing:0,split:0,agree:0,
        contextHits:0,rfHits:0,nnHits:0,baselineHits:0,consensusHits:0};
      for(const t of current){
        const choice=t.choice;
        const {state}=this.decide(t.contextPrediction,t.rfPrediction,t.nnPrediction);
        if(state==='missing'||!t.baselinePrediction){counts.missing++;continue;}
        counts.paired++;
        counts[state]++;
        if(t.contextPrediction===choice)counts.contextHits++;
        if(t.rfPrediction===choice)counts.rfHits++;
        if(t.nnPrediction===choice)counts.nnHits++;
        if(t.baselinePrediction===choice)counts.baselineHits++;
        if(state==='agree'&&t.contextPrediction===choice)counts.consensusHits++;
      }
      for(const t of trials){
        if(t.version!==3||t.legacy)continue;
        counts.total++;
        for(const key of Object.keys(counts))if(key!=='total'&&t[key]===1)counts[key]++;
      }
      return counts;
    }
    begin(records, context){
      if(this.pending)throw new Error('Finalize ou cancele o teste atual.');
      const all=global.JornadaContextRecords.trainingRecords(records);
      const prepared=Object.fromEntries(Object.entries(all).filter(([,r])=>
        r.contextKey.split('|').slice(2).join('|')==='frase-personalizada|none'));
      const rows=Object.values(prepared);
      const counts=new Map();rows.forEach(row=>counts.set(row.text,(counts.get(row.text)||0)+row.count));
      const baseline=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]||null;
      const key=[context.environment,context.time,'frase-personalizada','none'].join('|');
      const now=Date.now();
      const candidates=rows.filter(r=>r.contextKey===key).map(r=>({
        text:r.text,score:global.BiaLearning.rank(r.count,r.lastUsed,now)
      })).sort((a,b)=>b.score-a.score);
      // Se houver empate em primeiro lugar, não há preferência contextual.
      const contextual=candidates[0]?.score>0 && candidates[0].score!==candidates[1]?.score
        ?candidates[0].text:null;
      let prediction=null, neural=null;
      if(rows.length>=8&&counts.size>=2){
        try{
          const net=new global.JornadaNeuralAssistant();
          if(net.train(prepared).ready)neural=net.predict(key)?.text||null;
        }catch{neural=null;}
        const model=new global.JornadaRandomForest({trees:21,seed:731});
        if(model.train(prepared).ready)prediction=model.predict(key)?.text||null;
      }
      const decision=JornadaRFEvaluation.decide(contextual,prediction,neural);
      this.pending={version:2,contextPrediction:contextual,nnPrediction:neural,decision,configuration:{trees:21,seed:731,task:'personal-phrase'},context:{environment:context.environment,time:context.time,intent:'frase-personalizada',sequence:'none'},rfPrediction:prediction,baselinePrediction:baseline,trainingRows:rows.length};
      return {trainingRows:rows.length,rfAvailable:prediction!==null};
    }
    complete(text){
      if(!this.pending||typeof text!=='string'||!text.trim())return null;
      const result={...this.pending,choice:text.trim(),kind:'manual-test'};
      this.pending=null;return result;
    }
    cancel(){this.pending=null;}
    static metrics(trials){
      const paired=trials.filter(t=>typeof t.rfPrediction==='string'&&typeof t.baselinePrediction==='string');
      return {total:trials.length,paired:paired.length,rfCorrect:paired.filter(t=>t.rfPrediction===t.choice).length,baselineCorrect:paired.filter(t=>t.baselinePrediction===t.choice).length,unavailable:trials.length-paired.length};
    }
  }
  global.JornadaRFEvaluation=JornadaRFEvaluation;
})(window);
