/* Dados adicionais de módulos. Lista explícita, sem PIN ou sessão administrativa. */
(function(global){
  'use strict';
  const practice=['water','music','color','shape','phrase','sequence','words'].map(id=>'jornadaBia:cardPracticeBkt:v1:'+id);
  const keys=Object.freeze([
    ...practice,
    'jornadaBia:phraseMemoryV2','bia-routine-sakura-v1','jornadaBiaEmotionHistoryV1','bia-experience-v1',
    'bia_sakura_activity_habits_v92','bia_sakura_activity_preferences_v92',
    'bia-guided-voice-v1','bia-a11y-v929-Large','bia-a11y-v929-Contrast','bia-a11y-v929-Touch','bia-a11y-v929-Calm','bia-a11y-v929-Confirm',
    'bia-card-api-url','bia-card-suggestion-mode','jornadaBia:rfEvaluationData','selectedVoice','jb_word_goals_v2','jb_word_goals_v1','jb_word_summary_note_v1'
  ]);
  function validate(data){
    if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Dados adicionais inválidos');
    for(const [key,value] of Object.entries(data)){
      if(!keys.includes(key)||typeof value!=='string'||value.length>200000)throw new Error('Campo adicional inválido');
    }
    for(const key of practice){
      if(!Object.hasOwn(data,key)) continue;
      const attempts=JSON.parse(data[key]);
      if(!Array.isArray(attempts)||attempts.length>50||attempts.some(v=>typeof v!=='boolean'))throw new Error('Tentativas inválidas');
    }
    return true;
  }
  function snapshot(storage){
    const data={};for(const key of keys){const value=storage.getItem(key);if(value!==null)data[key]=value;}
    return summarizeTests(data);
  }
  function summarizeTests(source){
    const data={...source};
    const evaluation='jornadaBia:rfEvaluationData';
    if(data[evaluation]!==undefined){
      const trials=JSON.parse(data[evaluation]);
      if(!Array.isArray(trials))throw Error('Avaliação inválida');
      if(trials.length)data[evaluation]=JSON.stringify(global.JornadaRFEvaluation.summaries(trials));
    }
    validate(data);return data;
  }
  function restore(storage,data){validate(data);for(const [key,value] of Object.entries(data))storage.setItem(key,value);}
  // O catálogo portátil é fechado. Nunca inferir um cartão a partir de texto.
  const cards=['agua','brincar','comer','musica','passear','pizza','suco'];
  const patterns=['board-quero|agua','board-quero|brincar','board-quero|musica','comer|pizza','comer|agua','comer|suco','brincar|musica','passear|brincar'];
  const levels=[20,10,5,1];
  function allowedCards(storage,defaults){
    const saved=JSON.parse(storage.getItem('symbolsData')??'null')??defaults;
    const allowed=new Set(cards.filter(id=>{
      const rows=saved.filter(row=>row.id===id);
      const original=defaults.find(row=>row.id===id);
      if(!original||rows.length!==1)return false;
      const fields=['id','label','category','emoji'];
      return Object.keys(rows[0]).length===fields.length &&
        fields.every(field=>rows[0][field]===original[field]);
    }));
    if(!saved.some(row=>row.id==='board-quero'))allowed.add('board-quero');
    return allowed;
  }
  function readObject(storage,key){
    const value=JSON.parse(storage.getItem(key)??'{}');
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Memória inválida');
    return value;
  }
  function learningSnapshot(storage,defaults){
    const allowed=allowedCards(storage,defaults);
    const usage=readObject(storage,'symbolUsage');
    const frequency=readObject(storage,'predictorData').frequency||{};
    const model={},progress={};
    // A ordem fixa evita revelar a ordem de uso. Nunca copiar objetos do modelo.
    for(const key of [...cards,...patterns]){
      if(!key.split('|').every(id=>allowed.has(id)))continue;
      const count=(cards.includes(key)?usage:frequency)[key];
      const level=levels.find(n=>Number.isSafeInteger(count)&&count>=n);
      if(level)model[key]=level;
    }
    for(const key of practice){
      const raw=storage.getItem(key);
      if(raw===null)continue;
      validate({[key]:raw});
      const attempts=JSON.parse(raw);
      if(attempts.length)progress[key]=attempts;
    }
    return {model,progress};
  }
  function validateLearning(data){
    const invalid=()=>new Error('Use uma nova cópia de aprendizado protegido.');
    const record=v=>v && typeof v==='object' && !Array.isArray(v);
    if(!record(data)||Object.keys(data).length!==2||!record(data.model)||!record(data.progress))throw invalid();
    for(const [key,value] of Object.entries(data.model)){
      if((!cards.includes(key)&&!patterns.includes(key))||!levels.includes(value))throw invalid();
    }
    for(const [key,list] of Object.entries(data.progress)){
      if(!practice.includes(key)||!Array.isArray(list)||!list.length||list.length>50||
         list.some(v=>typeof v!=='boolean'))throw invalid();
    }
    if(!Object.keys(data.model).length&&!Object.keys(data.progress).length)throw invalid();
  }
  function learningWrites(storage,defaults,data){
    validateLearning(data);
    const allowed=allowedCards(storage,defaults);
    const usage=readObject(storage,'symbolUsage'), predictor=readObject(storage,'predictorData');
    const values={},progress={};
    for(const [key,count] of Object.entries(data.model)){
      if(!key.split('|').every(id=>allowed.has(id)))continue;
      const single=cards.includes(key);
      const target=single?usage:(predictor.frequency??={});
      if(typeof target!=='object'||Array.isArray(target))throw Error('Memória inválida');
      if(!Object.hasOwn(target,key)||target[key]===0){
        target[key]=count;
        values[single?'symbolUsage':'predictorData']=JSON.stringify(single?usage:predictor);
      }
    }
    for(const [key,list] of Object.entries(data.progress)){
      const prior=storage.getItem(key);
      if(prior===null||prior==='[]')progress[key]=JSON.stringify(list);
    }
    return {values,progress};
  }
  global.JornadaModuleData={keys,snapshot,validate,restore,summarizeTests,learningSnapshot,validateLearning,learningWrites};
})(window);
