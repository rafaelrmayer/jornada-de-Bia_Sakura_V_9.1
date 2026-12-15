(function(root){
    const day = 86400000;
    function rank(count, last, now=Date.now()){
        const age = Number.isFinite(last) ? Math.max(0,now-last) : Infinity;
        return Math.log2(1+Math.max(0,Number(count)||0)) * (1+2*Math.pow(0.5,age/(14*day)));
    }
    function recent(data, limit){
        const entries=Object.entries(data);
        if(entries.length<=limit)return data;
        return Object.fromEntries(entries.sort((a,b)=>(b[1]?.lastUsed||0)-(a[1]?.lastUsed||0)).slice(0,limit));
    }
    function adjust(score, votes, key, now=Date.now()){
        const vote=votes?.[key];
        if(!vote)return score;
        const weight=Math.pow(0.5,Math.max(0,now-vote.time)/(7*day));
        return score*(1+(vote.like?0.5:-0.9)*weight);
    }
    const groups={
        patterns:['jornadaBia:phraseMemoryV2'],
        symbols:['predictorData','symbolUsage'],
        phrases:['jornadaBia:phraseMemoryV2','predictivePhraseData','phraseUsage','predictorData'],
        context:['contextBrainData'],
        votes:['aiFeedback'],
        practice:['water','music','color','shape','phrase','sequence','words'].map(id=>'jornadaBia:cardPracticeBkt:v1:'+id),
        evaluation:['jornadaBia:rfEvaluationData'],
        habits:['bia_sakura_activity_habits_v92'],
        routine:['bia-routine-sakura-v1']
    };
    function clear(storage,group){
        const keys=group==='all'?Object.values(groups).flat():groups[group];
        const changes=[...new Set(keys)].map(key=>{
            const original=storage.getItem(key);
            if(key==='predictorData'&&original&&group!=='all'){
                const data=JSON.parse(original);
                if(group==='phrases')data.phraseUsage={};
                else {data.frequency={};data.sequences=[];}
                data.interactions=0;
                return [key,original,JSON.stringify(data)];
            }
            if(key!==groups.routine[0]||!original)return [key,original,null];
            const routine=JSON.parse(original);
            if(!routine||typeof routine!=='object'||Array.isArray(routine))throw Error('Rotina inválida');
            routine.completions=[];
            return [key,original,JSON.stringify(routine)];
        });
        const write=(key,value)=>value===null?storage.removeItem(key):storage.setItem(key,value);
        const done=[];
        try{
            for(const [key,original,value] of changes){
                write(key,value);
                done.push([key,original]);
                if(storage.getItem(key)!==value)throw Error('Falha na exclusão');
            }
        }catch(error){
            for(const [key,original] of done.reverse())write(key,original);
            throw error;
        }
    }
    root.BiaLearning={rank,recent,adjust,clear,sharedKeys:new Set(Object.values(groups).flat())};
})(window);
