const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
    const browser=await chromium.launch({executablePath:process.env.BIA_CHROMIUM_PATH||undefined});
    try{
        const ctx=await browser.newContext({viewport:{width:360,height:780}});
        const errors=[];
        async function open(){
            const page=await ctx.newPage();
            page.on('pageerror',e=>errors.push(e.message));
            await page.goto(process.env.BIA_TEST_SITE||'http://127.0.0.1:8151');
            await page.waitForFunction(()=>navigator.serviceWorker.controller);
            await page.evaluate(()=>{speakText=()=>{};});
            return page;
        }
        const a=await open();
        await a.evaluate(()=>{
            setGuardianMode(true);
            selectedSymbols=symbolsData.slice(0,2);
            confirmSymbols('Registro anterior');
            document.dispatchEvent(new CustomEvent('bia:activity-selected',{detail:{tab:'garden'}}));
            StorageService.setJSON('rfEvaluationData',[{kind:'manual-test',choice:'Registro anterior'}]);
        });
        const b=await open();
        await ctx.setOffline(true);
        const draft=await b.evaluate(()=>{
            selectedSymbols=symbolsData.slice(2,4);
            updateFeedback();
            return selectedSymbols.map(s=>s.id);
        });
        assert.equal(await b.evaluate(()=>contextBrain.learnedCount()),1);
        async function clear(group){
            await a.evaluate(group=>{
                setGuardianMode(true);
                showPage('assistant');
                document.querySelector('#learningScope').value=group;
            },group);
            a.once('dialog',dialog=>dialog.accept());
            await Promise.all([a.waitForNavigation(),a.locator('#biaAiClear').click()]);
        }
        await clear('context');
        await b.waitForFunction(()=>contextBrain.learnedCount()===0);
        assert.equal(await b.evaluate(()=>Object.keys(predictiveEngine.data).length),1);
        await clear('all');
        await b.waitForFunction(()=>Object.keys(predictiveEngine.data).length===0&&predictor.interactions===0);
        assert.deepEqual(await b.evaluate(()=>selectedSymbols.map(s=>s.id)),draft);
        await b.evaluate(()=>{
            confirmSymbols('Registro novo');
            document.dispatchEvent(new CustomEvent('bia:activity-selected',{detail:{tab:'draw'}}));
        });
        await a.reload();
        assert.deepEqual(await a.evaluate(()=>Object.values(contextBrain.stats).map(r=>r.text)),['Registro novo']);
        assert.equal(await a.evaluate(()=>JSON.stringify(localStorage).includes('Registro anterior')),false);
        assert.deepEqual(await a.evaluate(()=>JSON.parse(localStorage.bia_sakura_activity_habits_v92).map(e=>e.tab)),['draw']);

        // Simula uma aba suspensa que ainda não processou o evento de armazenamento.
        await b.evaluate(()=>{
            window.addEventListener('storage',e=>e.stopImmediatePropagation(),true);
        });
        await clear('all');
        await b.evaluate(()=>{selectedSymbols=symbolsData.slice(4,6);confirmSymbols('Registro atual');});
        assert.equal(await a.evaluate(()=>JSON.stringify(localStorage).includes('Registro novo')),false);

        const start=async()=>{
            await b.evaluate(()=>{
                setGuardianMode(true);
                showPage('assistant');
                document.querySelector('#rfTestStart').click();
            });
            await b.waitForFunction(()=>!document.querySelector('#rfTestCancel').disabled);
        };
        for(const mode of ['manual','timeout','pagehide']){
            await start();
            const result=await b.evaluate(mode=>{
                if(mode==='manual')setGuardianMode(false);
                if(mode==='timeout'){
                    sessionStorage.setItem('jornadaBia:guardianSessionAt',String(Date.now()-JornadaBiaSecurity.timeoutMs-100));
                    document.dispatchEvent(new Event('visibilitychange'));
                }
                if(mode==='pagehide')window.dispatchEvent(new Event('pagehide'));
                const locked=!SecurityService.isUnlocked();
                setGuardianMode(true);
                const before=contextBrain.learnedCount();
                communicatePersonalPhrase('Mensagem '+mode);
                return {locked,delta:contextBrain.learnedCount()-before,
                    trials:StorageService.getJSON('rfEvaluationData',[]).length,
                    idle:document.querySelector('#rfTestCancel').disabled};
            },mode);
            if(mode!=='pagehide')assert.equal(result.locked,true);
            assert.equal(result.delta,1);
            assert.equal(result.trials,0);
            assert.equal(result.idle,true);
        }
        await b.evaluate(()=>{
            window.Worker=class {
                postMessage(){window.delayed=this;}
                terminate(){this.terminated=true;}
            };
            document.querySelector('#rfTestStart').click();
            setGuardianMode(false);
            setGuardianMode(true);
            delayed.onmessage({data:{info:{rfAvailable:true},pending:{rfPrediction:'Tardia'}}});
        });
        assert.ok(await b.evaluate(()=>delayed.terminated&&document.querySelector('#rfTestCancel').disabled));
        assert.deepEqual(errors,[]);
        console.log('OK — duas abas offline, exclusão seletiva e total, evento atrasado, bloqueio, expiração e worker cancelado');
    }finally{await browser.close();}
})();
