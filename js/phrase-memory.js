// Only confirmed symbol sequences. No label, free text or device location.
(function(root){
    'use strict';
    const day=86400000, limit=240;
    const activities=['draw','game','sounds','garden','colors'];
    function localDay(time){
        const date=new Date(time);
        return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/day;
    }
    function valid(events,now){
        return (Array.isArray(events)?events:[]).filter(e=>
            typeof e?.id==='string' && e.id.length>0 && e.id.length<=256 &&
            typeof e.env==='string' && e.env.length<=32 && typeof e.period==='string' && e.period.length<=16 &&
            Number.isFinite(e.time) && e.time<=now && now-e.time<90*day
        ).slice(-limit);
    }
    function summarize(events,context,now){
        const result=new Map();
        for(const e of valid(events,now)){
            let row=result.get(e.id);
            if(!row){
                row={explicit:context.env!=='auto',recent:0,days:new Set(),matches:new Set(),activities:new Set()};
                result.set(e.id,row);
            }
            const age=now-e.time, date=localDay(e.time);
            row.days.add(date);
            if(age<7*day)row.recent+=Math.pow(0.5,age/(2*day));
            if(e.period===context.period && e.env===context.env)row.matches.add(date);
            if(context.activity && context.activity===e.activity)row.activities.add(date);
        }
        return result;
    }
    function score(row,prefix){
        const reasons=[];
        let bonus=0;
        if(prefix)reasons.push('Começa com os símbolos escolhidos');
        if(row){
            if(row.recent>0){bonus+=Math.min(5,row.recent*2);reasons.push('Uso nos últimos 7 dias');}
            if(row.days.size>=3){bonus+=Math.min(6,row.days.size);reasons.push('Uso em '+row.days.size+' dias');}
            if(row.matches.size){bonus+=Math.min(4,row.matches.size*(row.explicit?2:1));reasons.push(row.explicit?'Mesmo período e ambiente':'Mesmo período');}
            if(row.activities.size>=2){bonus+=4;reasons.push('Mesma atividade em dias diferentes');}
        }
        return {bonus,reason:reasons.join(' · ')};
    }
    function matches(sequence,prefix){
        return sequence.length>=2 && prefix.length<sequence.length &&
            prefix.every((id,index)=>String(id)===sequence[index]);
    }
    root.BiaMemoryRules={valid,summarize,score,matches};
    if(!root.document)return;
    const key='phraseMemoryV2', pauseKey='phraseLearningPaused';
    let activity='', selectedAt=0, assisted=false;
    const paused=()=>root.StorageService.getItem(pauseKey)==='yes';
    document.addEventListener('bia:activity-selected',event=>{
        if(assisted||paused())return;
        activity=activities.includes(event.detail?.tab)?event.detail.tab:'';
        selectedAt=Date.now();
    });
    function snapshot(env,period,now){
        return {env,period,activity:now>=selectedAt&&now-selectedAt<15*60000?activity:''};
    }
    const read=()=>root.StorageService.getJSON(key,[]);
    function prune(){
        const events=read();
        if(!Array.isArray(events))return;
        const kept=valid(events,Date.now());
        if(kept.length!==events.length)root.StorageService.setJSON(key,kept);
    }
    prune();
    root.BiaMemory={
        paused,
        blocked:()=>paused()||assisted,
        assisted:()=>assisted,
        help(value){assisted=value;activity='';},
        pause(value){
            activity='';
            return root.StorageService.setItem(pauseKey,value?'yes':'no');
        },
        record(id,env,period){
            if(this.blocked())return;
            const time=Date.now();
            const events=valid(read(),time);
            events.push({id,time,...snapshot(env,period,time)});
            return root.StorageService.setJSON(key,valid(events,time));
        },
        summary(env,period){
            const now=Date.now();
            return summarize(read(),snapshot(env,period,now),now);
        },
        forget(id){
            return root.StorageService.setJSON(key,valid(read(),Date.now()).filter(e=>e.id!==id));
        }
    };
})(window);
