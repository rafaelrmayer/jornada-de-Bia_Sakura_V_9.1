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
    validate(data);return data;
  }
  function restore(storage,data){validate(data);for(const [key,value] of Object.entries(data))storage.setItem(key,value);}
  // Lista independente da cópia completa. Nunca aceitar chaves arbitrárias.
  const model=['predictorData','predictivePhraseData','symbolUsage','phraseUsage','aiFeedback','contextBrainData'];
  const progress=[...practice,'jornadaBia:phraseMemoryV2','jb_word_goals_v2'];
  function learningSnapshot(storage){
    const read=list=>Object.fromEntries(list.filter(k=>storage.getItem(k)!==null).map(k=>[k,storage.getItem(k)]));
    const data={model:read(model),progress:read(progress)};
    const raw=storage.getItem('jb_word_goals_v2')??storage.getItem('jb_word_goals_v1');
    if(raw!==null){
      const {goals}=global.JBWordPractice.normalize(JSON.parse(raw));
      data.progress.jb_word_goals_v2=JSON.stringify({goals});
    }
    return data;
  }
  function validateLearning(data){
    const invalid=()=>new Error('Arquivo de aprendizado inválido');
    if(!data || Object.keys(data).length!==2 || !data.model || !data.progress)throw invalid();
    for(const [part,allowed] of [[data.model,model],[data.progress,progress]]){
      if(typeof part!=='object'||Array.isArray(part))throw invalid();
      for(const [key,raw] of Object.entries(part)){
        if(!allowed.includes(key)||typeof raw!=='string')throw invalid();
        const parsed=JSON.parse(raw);
        if(key==='jb_word_goals_v2'){
          if(Object.keys(parsed).length!==1)throw invalid();
          global.JBWordPractice.normalize(parsed);
        }
        const list=practice.includes(key)||key==='jornadaBia:phraseMemoryV2';
        if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)!==list)throw invalid();
        if(key==='predictorData' && parsed.sequences!==undefined && !Array.isArray(parsed.sequences))throw invalid();
        if(key==='phraseUsage' && Object.values(parsed).some(n=>!Number.isSafeInteger(n)||n<0))throw invalid();
      }
    }
    validate(data.progress);
    if(!Object.keys(data.model).length&&!Object.keys(data.progress).length)throw invalid();
  }
  global.JornadaModuleData={keys,snapshot,validate,restore,learningSnapshot,validateLearning};
})(window);
