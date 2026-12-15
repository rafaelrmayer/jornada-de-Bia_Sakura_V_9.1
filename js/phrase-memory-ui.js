(()=>{
    const el=id=>document.getElementById(id);
    const memory=window.BiaMemory;
    const unlocked=()=>window.SecurityService.isUnlocked();
    const list=el('memoryList'), status=el('memoryStatus');
    function refresh(){
        list.replaceChildren();
        el('memoryPause').textContent=memory.paused()?'Retomar aprendizado':'Pausar aprendizado';
        el('memoryHelp').checked=memory.assisted();
        el('memoryControls').disabled=!unlocked();
        el('memoryNotice').textContent=memory.paused()?'Aprendizado de frases pausado.':memory.assisted()?'Prática com ajuda. As escolhas não entram no aprendizado.':'';
        status.textContent=unlocked()?'':'Desbloqueie a administração em Apoio para revisar.';
        if(!unlocked()||!el('memoryDetails').open)return;
        const rows=memory.summary(contextBrain.environment,contextBrain.timeBucket());
        for(const [id,row] of rows){
            const phrase=predictiveEngine.data[id]?.text;
            if(!phrase)continue;
            const option=document.createElement('option');
            option.value=id;
            option.textContent=phrase+' · '+row.days.size+' dia(s) de uso';
            list.append(option);
        }
        el('memoryForget').disabled=!list.length;
        if(!list.length)status.textContent='Ainda não há padrões de frases para revisar.';
    }
    function update(){
        refresh();
        contextBrain.render();
        renderPredictivePhrases();
        renderMaybeSuggestions();
    }
    el('memoryDetails').addEventListener('toggle',refresh);
    el('memoryPause').onclick=()=>{
        if(!unlocked())return refresh();
        if(!memory.pause(!memory.paused())){status.textContent='Não foi possível salvar a preferência.';return;}
        update();
    };
    el('memoryHelp').onchange=event=>{
        if(!unlocked())return refresh();
        memory.help(event.target.checked);
        update();
    };
    el('memoryForget').onclick=()=>{
        if(!unlocked()||!list.value)return refresh();
        if(!confirm('Apagar os padrões dos últimos 90 dias desta sequência? Os demais históricos e cartões serão preservados.'))return;
        if(!memory.forget(list.value)){status.textContent='Não foi possível apagar.';return;}
        update();
        status.textContent='Padrões da sequência apagados.';
    };
    window.addEventListener('storage',event=>{
        if(event.key?.startsWith('jornadaBia:phrase'))update();
    });
    document.addEventListener('bia:memory-refresh',refresh);
    refresh();
})();
