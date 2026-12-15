/* O teste usa exclusivamente o clique em falar de uma frase personalizada. */
(function(root){
  'use strict';
  const el=id=>document.getElementById(id);
  if(!el('rfTestStart'))return;
  const engine=new root.JornadaRFEvaluation();
  const KEY='rfEvaluationData';
  let trials=[], preparing=false;
  function readTrials(){
    trials=[];
    try{
      const saved=JSON.parse(StorageService.getItem(KEY)||'[]');
      if(Array.isArray(saved))trials=saved.filter(t=>t?.kind==='manual-test'&&typeof t.choice==='string').slice(-200);
    }catch{}
  }
  readTrials();
  const status=text=>el('rfTestStatus').textContent=text;
  function unlocked(){return !!root.SecurityService?.isUnlocked?.();}
  function render(){
    el('rfTestPendingNotice').hidden=!engine.pending;
    el('biaAssistantSummary').hidden=!!engine.pending;
    const m=root.JornadaRFEvaluation.comparison(trials);
    const fraction=(hits,n)=>n?hits+'/'+n:'sem dados';
    el('rfTestMetrics').textContent=[
      'Testes da Etapa 3 — '+m.total,
      'Com todas as previsões — '+m.paired,
      'Dados insuficientes — '+m.missing,
      'Contexto — '+fraction(m.contextHits,m.paired),
      'Random Forest — '+fraction(m.rfHits,m.paired),
      'Rede neural — '+fraction(m.nnHits,m.paired),
      'Frase mais frequente — '+fraction(m.baselineHits,m.paired),
      'Divergências — '+m.split,
      'Acordos dos três — '+m.agree,
      'Acertos entre acordos — '+fraction(m.consensusHits,m.agree),
      'Testes anteriores separados — '+(trials.length-m.total)
    ].join(' · ');
    if(!unlocked())el('rfTestLast').textContent='';
    el('rfTestStart').disabled=preparing||!!engine.pending;
    el('rfTestCancel').disabled=!engine.pending;
    el('rfTestEnvironment').disabled=preparing||!!engine.pending;el('rfTestTime').disabled=preparing||!!engine.pending;
    el('rfTestExport').disabled=!trials.length;el('rfTestClear').disabled=!trials.length;
  }
  let job=null;
  function cancelTest(message){
    const running=job;
    job=null;
    preparing=false;
    running?.worker.terminate();
    running?.abort?.();
    engine.cancel();
    el('rfTestLast').textContent='';
    status(message);
    render();
  }
  function endSession(){
    cancelTest('Teste encerrado. Inicie outro teste após desbloquear.');
  }
  document.addEventListener('bia:admin-locked',endSession);
  document.addEventListener('jornadaBia:sessionExpired',endSession);
  root.addEventListener('pagehide',endSession);
  root.addEventListener('storage',event=>{
    if(event.storageArea!==localStorage)return;
    if(event.key===null||event.key==='jornadaBia:'+KEY){
      readTrials();
      cancelTest('Avaliação atualizada em outra aba.');
    }else if((event.key==='contextBrainData'&&event.newValue===null)||
             (event.key==='jornadaBia:phraseLearningPaused'&&event.newValue==='yes')){
      cancelTest('Teste encerrado após mudança no aprendizado.');
    }
  });
  root.addEventListener('pageshow',event=>{if(event.persisted){readTrials();render();}});
  el('rfTestStart').addEventListener('click',async ()=>{
    if(!unlocked()){status('Desbloqueie a administração em Apoio para iniciar um teste.');return;}
    if(preparing||engine.pending)return;
    if(root.BiaMemory.blocked()){status('Retome o aprendizado e encerre a prática com ajuda para testar.');return;}
    let task;
    preparing=true;
    render();
    status('Preparando teste. Aguarde antes de escolher uma frase.');
    try{
      const context={environment:el('rfTestEnvironment').value,time:el('rfTestTime').value};
      const worker=new Worker('js/learning-worker.js');
      task={worker};
      job=task;
      const {info,pending}=await new Promise((resolve,reject)=>{
        task.abort=()=>reject(Error('Cancelado'));
        worker.onmessage=event=>resolve(event.data);
        worker.onerror=reject;
        worker.postMessage({evaluation:context,records:contextBrain.stats});
      });
      if(job!==task)return;
      if(!unlocked()||root.BiaMemory.blocked())throw Error('Sessão encerrada');
      engine.pending=pending;
      el('rfTestLast').textContent='As previsões ficam ocultas até a escolha, para não influenciar o teste.';
      status(`Teste iniciado: ambiente ${el('rfTestEnvironment').selectedOptions[0].textContent}, período ${el('rfTestTime').selectedOptions[0].textContent}. ${info.rfAvailable?'Previsões guardadas.':'RF sem dados suficientes para comparação.'} Abra Minha Comunicação e toque no botão de falar de uma frase. Esse clique não será usado no aprendizado normal.`);
      render();
    }catch{if(!task||job===task)status('Não foi possível iniciar o teste. O uso normal das frases continua disponível.');}
    finally{
      task?.worker.terminate();
      if(job===task||!task){job=null;preparing=false;render();}
    }
  });
  el('rfTestOpen').addEventListener('click',()=>root.showPage('my-communication'));
  el('rfTestCancel').addEventListener('click',()=>{cancelTest('Teste cancelado. As próximas escolhas voltam ao uso normal.');});
  el('rfTestCancelFromCommunication').addEventListener('click',()=>{cancelTest('Teste cancelado. As próximas escolhas voltam ao uso normal.');});
  el('rfTestClear').addEventListener('click',()=>{
    if(!unlocked()){status('Desbloqueie a administração para apagar os resultados de teste.');return;}
    if(!confirm('Apagar somente os resultados desta avaliação manual? O aprendizado e as frases serão preservados.'))return;
    if(StorageService.setItem(KEY,'[]')===false){status('Não foi possível apagar os resultados.');return;}
    trials=[];cancelTest('Resultados de teste apagados. Aprendizado e frases preservados.');
  });
  el('rfTestExport').addEventListener('click',()=>{
    if(!unlocked()){status('Desbloqueie a administração para exportar os resultados.');return;}
    readTrials();
    const blob=new Blob([JSON.stringify({version:2,kind:'manual-test',trials,metrics:root.JornadaRFEvaluation.comparison(trials)},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='avaliacao-random-forest-testes.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  root.JornadaRFEvaluationUI={consume(phrase){
    if(!engine.pending)return false;
    if(root.BiaMemory.blocked()){engine.cancel();status('Teste cancelado durante a pausa.');render();return true;}
    if(!unlocked()){engine.cancel();status('Teste cancelado porque a administração foi bloqueada. Essa escolha não foi usada no aprendizado.');render();return true;}
    const trial=engine.complete(phrase);if(!trial)return false;
    readTrials();
    trials=[...trials,trial].slice(-200);
    const saved=StorageService.setItem(KEY,JSON.stringify(trials));
    const label={missing:'dados insuficientes',split:'divergência',agree:'acordo dos três'};
    el('rfTestLast').textContent=[
      'Escolha — '+trial.choice,
      'Contexto — '+(trial.contextPrediction||'indisponível'),
      'Random Forest — '+(trial.rfPrediction||'indisponível'),
      'Rede neural — '+(trial.nnPrediction||'indisponível'),
      'Mais frequente — '+(trial.baselinePrediction||'indisponível'),
      'Resultado — '+label[trial.decision.state]
    ].join(' · ');
    status(saved===false?'Teste comparado nesta sessão, mas não foi possível salvar o resultado. A escolha não entrou no aprendizado.':'Teste concluído e salvo neste aparelho. A escolha não entrou no aprendizado. As próximas escolhas voltam ao uso normal.');
    render();return true;
  }};
  document.addEventListener('bia:memory-refresh',()=>{
    if((job||engine.pending)&&(!unlocked()||root.BiaMemory.blocked()))endSession();
    else render();
  });
  render();
})(window);
