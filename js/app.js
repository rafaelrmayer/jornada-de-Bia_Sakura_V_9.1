
        // ============================================
        // SEGURANÇA: SANITIZAÇÃO DE TEXTO PARA HTML
        // ============================================
        // Qualquer texto vindo de campos livres (nome de responsável, rótulo
        // de símbolo, observações, etc.) passa por aqui antes de entrar em
        // innerHTML ou em atributos, evitando HTML/JS injetado no app.
        function escapeHtml(value) {
            if (value === null || value === undefined) return '';
            return String(value).replace(/[&<>"']/g, (ch) => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[ch]));
        }

        SecurityService.migrateLegacyPin();

        // ============================================
        // DADOS DOS SÍMBOLOS (PADRÃO)
        // ============================================
        const defaultSymbols = [
            { id: 'comer', emoji: '🍽️', label: 'Comer', category: 'comer' },
            { id: 'agua', emoji: '🥤', label: 'Beber água', category: 'comer' },
            { id: 'suco', emoji: '🧃', label: 'Suco', category: 'comer' },
            { id: 'pizza', emoji: '🍕', label: 'Pizza', category: 'comer' },
            { id: 'banheiro', emoji: '🚽', label: 'Banheiro', category: 'acoes' },
            { id: 'dormir', emoji: '😴', label: 'Dormir', category: 'acoes' },
            { id: 'brincar', emoji: '🎮', label: 'Brincar', category: 'acoes' },
            { id: 'banho', emoji: '🛁', label: 'Tomar banho', category: 'acoes' },
            { id: 'passear', emoji: '🚶', label: 'Passear', category: 'acoes' },
            { id: 'escola', emoji: '📚', label: 'Escola', category: 'objetos' },
            { id: 'casa', emoji: '🏠', label: 'Casa', category: 'objetos' },
            { id: 'carro', emoji: '🚗', label: 'Carro', category: 'objetos' },
            { id: 'musica', emoji: '🎵', label: 'Música', category: 'objetos' },
            { id: 'familia', emoji: '👨‍👩‍👧', label: 'Família', category: 'objetos' },
            { id: 'medico', emoji: '🏥', label: 'Médico', category: 'objetos' },
            { id: 'feliz', emoji: '😊', label: 'Feliz', category: 'sentimentos' },
            { id: 'triste', emoji: '😢', label: 'Triste', category: 'sentimentos' },
            { id: 'cansado', emoji: '😫', label: 'Cansado', category: 'sentimentos' },
            { id: 'fome', emoji: '🍕', label: 'Com fome', category: 'sentimentos' },
            { id: 'sede', emoji: '💧', label: 'Com sede', category: 'sentimentos' },
            { id: 'love', emoji: '❤️', label: 'Amo você', category: 'sentimentos' },
        ];

        const categories = [
            { id: 'all', emoji: '📋', label: 'Todos' },
            { id: 'comer', emoji: '🍽️', label: 'Comer' },
            { id: 'sentimentos', emoji: '😊', label: 'Sentimentos' },
            { id: 'acoes', emoji: '🏃', label: 'Ações' },
            { id: 'objetos', emoji: '🎨', label: 'Objetos' },
        ];

        function readStored(key,fallback) {
            const value=StorageService.getJSON(key,null);
            const valid=Array.isArray(fallback)?Array.isArray(value):value&&typeof value==='object'&&!Array.isArray(value);
            return valid?value:JSON.parse(JSON.stringify(fallback));
        }

        // Carrega símbolos do localStorage ou usa os padrão
        let symbolsData = readStored('symbolsData',defaultSymbols);

        // ============================================
        // DADOS DOS RESPONSÁVEIS (COMEÇA VAZIO)
        // ============================================
        const defaultGuardians = [];
        function uniqueGuardianId(used) {
            let id = Date.now();
            while (used.has(id)) id++;
            return id;
        }

        // Preserva os contatos antigos e grava os IDs reparados na próxima alteração.
        function loadGuardians() {
            const rows = readStored('guardians', defaultGuardians);
            if (!Array.isArray(rows)) return [];
            const reserved = new Set(rows.map(row => Number(row?.id)));
            const seen = new Set();
            return rows.filter(row => row && typeof row === 'object').map(row => {
                let id = Number(row.id);
                if (!Number.isSafeInteger(id) || id <= 0 || seen.has(id)) {
                    id = 1;
                    while (reserved.has(id)) id++;
                    reserved.add(id);
                }
                seen.add(id);
                return {...BackupService.minimalContact(row), id};
            });
        }
        let guardians = loadGuardians();
        let editingGuardianId = null;
        let editingSymbolId = null;

        // ============================================
        // DADOS MÉDICOS (NOVA VERSÃO)
        // ============================================

        // Marcadores sem dados pessoais permitem detectar exclusões mesmo em abas suspensas.
        const resetVersion = StorageService.getItem('resetVersion');
        const sessionVersionKey = 'jornadaBia:sessionVersion';
        if (sessionStorage.getItem(sessionVersionKey) !== resetVersion) {
            StorageService.clearSession();
        }
        if (resetVersion) sessionStorage.setItem(sessionVersionKey, resetVersion);


        // ============================================
        // IA: PREDITOR DE SÍMBOLOS (COM LIMPEZA DE REFERÊNCIAS)
        // ============================================
        class SymbolPredictor {
            constructor() {
                this.sequences = [];
                this.frequency = {};
                this.phraseUsage = {};
                this.interactions = 0;
                this.loadFromStorage();
                this.filterOrphans();
            }
            loadFromStorage() {
                const data=readStored('predictorData',{});
                this.sequences=Array.isArray(data.sequences)?data.sequences:[];
                this.frequency=data.frequency||{};
                this.phraseUsage=data.phraseUsage||{};
                this.interactions=Number(data.interactions||0);
            }
            cleanOrphanReferences() {
                this.loadFromStorage();
                this.filterOrphans();
                this.saveToStorage();
            }
            filterOrphans() {
                const validIds=new Set(symbolsData.map(s=>s.id));
                validIds.add('board-quero');
                this.sequences=this.sequences.filter(seq=>String(seq?.sequence||'').split('|').every(id=>validIds.has(id)));
                const clean={};
                Object.entries(this.frequency).forEach(([k,v])=>{if(k.split('|').every(id=>validIds.has(id)))clean[k]=v;});
                this.frequency=clean;
            }
            saveToStorage() {
                try { StorageService.setItem('predictorData',JSON.stringify({sequences:this.sequences.slice(-300),frequency:this.frequency,phraseUsage:this.phraseUsage,interactions:this.interactions})); } catch(e) {}
            }
            recordSequence(symbols) {
                this.loadFromStorage();
                if(!symbols.length)return;
                const ids=symbols.map(s=>s.id);
                for(let n=1;n<=Math.min(3,ids.length-1);n++){
                    for(let i=0;i+n<ids.length;i++){
                        const key=ids.slice(i,i+n+1).join('|');
                        this.frequency[key]=(this.frequency[key]||0)+1;
                    }
                }
                if(ids.length>=2){
                    const seq=ids.join('|');
                    this.sequences.push({sequence:seq,timestamp:Date.now(),hour:new Date().getHours()});
                    if(this.sequences.length>300)this.sequences.shift();
                }
                this.saveToStorage(); this.updateStats();
            }
            recordPhrase(text){
                this.loadFromStorage();
                if(window.BiaMemory?.blocked())return;
                if(!text)return;
                const count=this.phraseUsage[text];
                Object.defineProperty(this.phraseUsage,text,{value:(Number.isSafeInteger(count)?count:0)+1,enumerable:true,writable:true,configurable:true});
                this.interactions++;
                this.saveToStorage(); this.updateStats();
            }
            scoreCandidate(id,currentIds) {
                let score=0;
                const key=currentIds.length ? currentIds.join('|')+'|'+id : id;
                score+=(this.frequency[key]||0)*8;
                const pair=currentIds.length ? currentIds[currentIds.length-1]+'|'+id : '';
                score+=(this.frequency[pair]||0)*4;
                const now=new Date().getHours();
                for(const seq of this.sequences){
                    if(seq.hour!==now)continue;
                    const parts=String(seq.sequence).split('|');
                    if(currentIds.length && parts.slice(0,currentIds.length).join('|')===currentIds.join('|') && parts[currentIds.length]===id)score+=6;
                }
                score+=(symbolUsage[id]||0)*0.25;
                return score;
            }
            predictNext(currentSymbols,limit=5){
                const currentIds=currentSymbols.map(s=>s.id);
                const candidates=symbolsData.filter(s=>!currentIds.includes(s.id));
                return candidates.map(s=>({symbol:s,score:this.scoreCandidate(s.id,currentIds)}))
                    .sort((a,b)=>b.score-a.score)
                    .slice(0,limit).map(x=>x.symbol);
            }
            getMostUsed(limit=5){
                return symbolsData.map(s=>({s,score:(symbolUsage[s.id]||0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.s);
            }
            getPatternsCount(){return this.sequences.length;}
            getTopSymbols(limit=6){return this.getMostUsed(limit);}
            getPhraseStats(){return Object.entries(this.phraseUsage).sort((a,b)=>b[1]-a[1]);}
            reset(){this.sequences=[];this.frequency={};this.phraseUsage={};this.interactions=0;this.saveToStorage();this.updateStats();}
            updateStats(){
                const p=document.getElementById('patternsLearned');if(p)p.textContent=this.sequences.length;
                const i=document.getElementById('learningInteractions');if(i)i.textContent=this.interactions;
                const q=document.getElementById('learningSequences');if(q)q.textContent=this.sequences.length;
                const ph=document.getElementById('learningPhrases');if(ph)ph.textContent=this.getPhraseStats().reduce((a,b)=>a+b[1],0);
                const fb=readStored('aiFeedback',{});const total=(fb.like||0)+(fb.dislike||0);const pct=total?Math.round((fb.like||0)/total*100):0;const f=document.getElementById('learningFeedback');if(f)f.textContent=pct+'%';
                const top=document.getElementById('learningTopList');if(top){const arr=this.getTopSymbols(6);top.innerHTML=arr.length?arr.map(s=>`<span class="learning-chip">${symbolVisual(s)} ${escapeHtml(s.label)}</span>`).join(''):'<span style="font-size:.78rem;color:var(--text-light);font-weight:600;">Ainda aprendendo seus padrões…</span>';}
            }
        }

        // ============================================
        // IA: ANALISADOR DE CONTEXTO
        // ============================================
        class ContextAnalyzer {
            constructor() {
                this.contexts = {
                    'comer': ['🍽️', '🥤', '🧃', '🍕', '🍪'],
                    'higiene': ['🚽', '🛁', '🚶'],
                    'emocional': ['😊', '😢', '😫', '❤️', '😍'],
                    'atividades': ['🎮', '📚', '🎵', '🏃'],
                    'social': ['👨‍👩‍👧', '🏠', '🚗']
                };
                this.currentContext = null;
                this.contextConfidence = 0;
            }
            analyzeContext(selectedSymbols) {
                if (selectedSymbols.length === 0) {
                    this.currentContext = null;
                    this.contextConfidence = 0;
                    return null;
                }
                const contextScores = {};
                const lastSymbols = selectedSymbols.slice(-3);
                for (const [context, emojis] of Object.entries(this.contexts)) {
                    let score = 0;
                    for (const symbol of lastSymbols) {
                        if (emojis.includes(symbol.emoji)) score += 1;
                    }
                    if (lastSymbols.length > 0) {
                        const lastEmoji = lastSymbols[lastSymbols.length - 1].emoji;
                        if (emojis.includes(lastEmoji)) score += 2;
                    }
                    contextScores[context] = score / (lastSymbols.length + 2);
                }
                let bestContext = null;
                let bestScore = 0;
                for (const [context, score] of Object.entries(contextScores)) {
                    if (score > bestScore) {
                        bestScore = score;
                        bestContext = context;
                    }
                }
                this.currentContext = bestContext;
                this.contextConfidence = bestScore;
                return { context: bestContext, confidence: bestScore };
            }
            getContextSuggestions(selectedSymbols, limit = 2) {
                const context = this.analyzeContext(selectedSymbols);
                if (!context || context.confidence < 0.2) return [];
                const emojis = this.contexts[context.context] || [];
                return symbolsData
                    .filter(s => emojis.includes(s.emoji))
                    .filter(s => !selectedSymbols.find(sel => sel.id === s.id))
                    .slice(0, limit);
            }
        }

        // ============================================
        // IA: GERADOR DE FRASES
        // ============================================
        class PhraseGenerator {
            generatePhrase(symbols) {
                if (!symbols.length) return null;
                const labels = symbols.map(symbol => String(symbol.label || '').trim()).filter(Boolean);
                const normalized = label => label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                if(normalized(labels[0]||'')==='eu'&&labels.length>1&&labels.slice(1).some(label=>['quero','nao quero'].includes(normalized(label)))){const result=this.generatePhrase(symbols.slice(1));const rest=result.text.replace(/^Eu /,'');return {...result,text:'Eu '+rest.charAt(0).toLowerCase()+rest.slice(1),symbols,emojis:symbols.map(s=>s.emoji).join(' ')};}
                const isModifier = label => ['mais', 'nao', 'nao quero', 'agora'].includes(normalized(label));
                const modifiers = new Set(labels.filter(isModifier).map(normalized));
                const terms = labels.filter(label => !isModifier(label));
                const words = terms.map(normalized);
                const negate = modifiers.has('nao') || modifiers.has('nao quero');
                const more = modifiers.has('mais');
                const now = modifiers.has('agora');
                const wants = negate ? 'Não quero' : 'Quero';
                const quantity = more ? ' mais' : '';
                const time = now ? ' agora' : '';
                const [first, second] = words;
                let phrase;

                if (!modifiers.size) {
                    phrase = this.plainPhrase(terms, words);
                } else if (!terms.length) {
                    phrase = now && !more && !negate ? 'Agora' : wants + (more ? quantity : negate ? ' isso' : '') + time;
                } else if (terms.length === 1 && ['agua', 'beber agua', 'suco', 'pizza', 'musica'].includes(first)) {
                    phrase = wants + quantity + ' ' + (first === 'beber agua' || first === 'agua' ? 'água' : terms[0].toLowerCase()) + time;
                } else if (terms.length === 1 && ['comer', 'dormir', 'brincar', 'tomar banho', 'passear', 'escutar musica', 'ouvir musica'].includes(first)) {
                    phrase = wants + ' ' + terms[0].toLowerCase() + quantity + time;
                } else if (terms.length === 2 && first === 'comer') {
                    phrase = wants + ' comer' + quantity + ' ' + terms[1].toLowerCase() + time;
                } else if (terms.length === 1 && !more && ['casa', 'banheiro'].includes(first)) {
                    phrase = wants + (first === 'casa' ? ' ir para casa' : ' ir ao banheiro') + time;
                } else if (terms.length === 1 && !more && ['ajuda', 'socorro'].includes(first)) {
                    phrase = (negate ? 'Não quero ajuda' : 'Preciso de ajuda') + time;
                } else if (terms.length === 2 && words.includes('quero') && ['agua', 'beber agua'].some(word => first === word || second === word)) {
                    phrase = wants + quantity + ' água' + time;
                } else {
                    // Mantenha a sequência escolhida quando a combinação não tiver uma regra conhecida.
                    phrase = labels.join(' ');
                }

                const trimmed = phrase.trim().replace(/\s+/g, ' ');
                return {text: trimmed && !/[.!?…]$/.test(trimmed) && modifiers.size ? trimmed + '.' : trimmed,
                    emojis: symbols.map(symbol => symbol.emoji).join(' '), symbols};
            }

            plainPhrase(labels, words) {
                const [first] = words;
                if (labels.length === 1) {
                    if (['ajuda', 'socorro'].includes(first)) return 'Eu preciso de ajuda.';
                    if (['dor', 'doi'].includes(first)) return 'Estou com dor.';
                    if (['agua', 'beber agua'].includes(first)) return 'Eu quero água.';
                    if (['comer', 'comida', 'fome', 'com fome'].includes(first)) return 'Eu quero comer.';
                    if (first === 'casa') return 'Eu quero ir para casa.';
                    if (first === 'banheiro') return 'Eu quero ir ao banheiro.';
                    if (['feliz', 'triste', 'cansado', 'cansada', 'bravo', 'brava'].includes(first)) return `Estou ${labels[0].toLowerCase()}.`;
                    if (first === 'medo') return 'Estou com medo.';
                    return labels[0];
                }
                if (labels.length === 2) {
                    if (['comer', 'comida', 'fome', 'com fome'].includes(first)) return `Eu quero comer ${labels[1]}.`;
                    if (['dor', 'doi'].includes(first)) return `Estou com dor em ${labels[1]}.`;
                    if (first === 'quero' && ['agua', 'beber agua'].includes(words[1])) return 'Eu quero água.';
                    if(first==='quero')return 'Eu quero '+labels[1]+'.';
                }
                return labels.join(' ');
            }
        }

        // ============================================
        // V18: IA DE COMUNICAÇÃO PREDITIVA
        // ============================================
        class PredictivePhraseEngine {
            constructor(){
                this.data={};
                this.load();
            }
            load(){
                try{ this.data=JSON.parse(StorageService.getItem('predictivePhraseData')||'{}')||{}; }catch(e){this.data={};}
            }
            save(){
                try{
                    this.data=BiaLearning.recent(this.data,500);
                    StorageService.setItem('predictivePhraseData',JSON.stringify(this.data));
                }catch(e){}
            }
            normalize(text){return String(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();}
            key(ids){return ids.join('|');}
            learn(symbols,text){
                this.load();
                if(!symbols?.length || !text)return;
                const ids=symbols.map(s=>s.id);
                const hours=[new Date().getHours()];
                const key=this.key(ids);
                const old=this.data[key]||{count:0,text:text,emoji:symbols.map(s=>s.emoji).join(' '),hours:[]};
                old.count++; old.lastUsed=Date.now();
                old.text=text;
                old.emoji=symbols.map(s=>s.emoji).join(' ');
                old.hours=Array.isArray(old.hours)?old.hours:[];
                old.hours.push(hours[0]); if(old.hours.length>30)old.hours.shift();
                old.contexts=old.contexts||{}; const ctxEnv=contextBrain?.environment||'auto'; const ctx=contextAnalyzer?.analyzeContext(symbols)?.context||'auto'; const env=ctxEnv==='auto'?ctx:ctxEnv; const h=hours[0]>=6&&hours[0]<11?'manhã':hours[0]>=11&&hours[0]<15?'almoco':hours[0]>=15&&hours[0]<19?'tarde':'noite'; const ck=[env,h,selectedIntent||'nenhuma'].join('|'); old.contexts[ck]=(old.contexts[ck]||0)+1;
                this.data[key]=old; this.save();
            }
            similarity(a,b){
                let same=0; const n=Math.min(a.length,b.length);
                for(let i=0;i<n;i++)if(a[i]===b[i])same++; 
                return n?same/n:0;
            }
            suggest(selected,limit=3){
                const ids=selected.map(s=>s.id); const now=new Date().getHours();
                const memory=BiaMemory.summary(contextBrain.environment,contextBrain.timeBucket());
                const rows=[];
                for(const [key,v] of Object.entries(this.data)){
                    const seq=key.split('|');
                    if(!BiaMemoryRules.matches(seq,ids))continue;
                    const hourBonus=Array.isArray(v.hours)&&v.hours.includes(now)?2:0;
                    const pattern=BiaMemoryRules.score(memory.get(key),ids.length);
                    const score=contextBrain.weight(v.text,BiaLearning.rank(v.count,v.lastUsed)*3+hourBonus+ids.length*2+pattern.bonus);
                    const symbols=seq.map(id=>symbolsData.find(s=>s.id===id)).filter(Boolean);
                    if(symbols.length===seq.length)rows.push({text:v.text,emoji:v.emoji,symbols,score,reason:pattern.reason,count:v.count});
                }
                return rows.sort((a,b)=>b.score-a.score).slice(0,limit);
            }
            suggestContextual(selected,environment,timeLabel,intent,limit=3){
                const ids=selected.map(s=>s.id), now=new Date().getHours(), bucket=(now>=6&&now<11?'manhã':now>=11&&now<15?'almoco':now>=15&&now<19?'tarde':'noite');
                const env=environment==='auto'?(contextAnalyzer.analyzeContext(selected)?.context||'auto'):environment;
                const memory=BiaMemory.summary(contextBrain.environment,contextBrain.timeBucket());
                const rows=[];
                for(const [key,v] of Object.entries(this.data)){
                    const seq=key.split('|');
                    if(!BiaMemoryRules.matches(seq,ids))continue;
                    const h=Array.isArray(v.hours)&&v.hours.includes(now)?4:0;
                    const ctx=(v.contexts||{}); const c=ctx[[env,bucket,intent||'nenhuma'].join('|')]||0;
                    const pattern=BiaMemoryRules.score(memory.get(key),ids.length);
                    const score=contextBrain.weight(v.text,BiaLearning.rank(v.count,v.lastUsed)*3+h+Math.log2(1+c)*5+ids.length*2+pattern.bonus);
                    const symbols=seq.map(id=>symbolsData.find(s=>s.id===id)).filter(Boolean);
                    if(symbols.length===seq.length)rows.push({text:v.text,emoji:v.emoji,symbols,score,reason:pattern.reason,count:v.count});
                }
                return rows.sort((a,b)=>b.score-a.score).slice(0,limit);
            }
            fallback(selected,limit=3){
                if(selected.length===0)return [];
                const generated=phraseGenerator.generatePhrase(selected);
                if(!generated)return [];
                return [{text:generated.text,emoji:generated.emojis,symbols:generated.symbols,score:0,count:0}].slice(0,limit);
            }
            reset(){this.data={};this.save();}
        }

        // ============================================
        // V18: CÉREBRO DE CONTEXTO
        // ============================================
        class ContextBrain {
            constructor(){
                this.environment=StorageService.getItem('environmentContext')||'auto';
                this.lastPrediction='';
                this.request=0;
                this.load();
            }
            voteKey(text){return JSON.stringify([this.contextKey(),selectedSymbols.map(s=>s.id),text]);}
            weight(text,score){return BiaLearning.adjust(score,aiFeedback.votes,this.voteKey(text));}
            stop(){
                this.request++;
                this.worker?.terminate();
                this.worker=null;
            }
            observe(contextual){
                const memory=window.JornadaContextRecords.summary(this.stats);
                const panel=document.getElementById('biaAssistantSummary');
                const stats=document.getElementById('biaAiStats');
                if(stats)stats.textContent=memory.verifiedChoices+' escolhas registradas · '+memory.legacyRows+' registros antigos sem contagem verificada.';
                if(!panel)return;
                if(memory.rows<8||memory.classes<2){
                    panel.textContent='Comparação em observação. São necessários 8 registros distintos e 2 frases.';
                    return;
                }
                const id=++this.request;
                const unavailable=()=>{
                    if(id!==this.request)return;
                    this.stop();
                    panel.textContent='Comparação indisponível. A comunicação continua disponível.';
                };
                try{
                    const fresh=!this.worker;
                    if(fresh)this.worker=new Worker('js/learning-worker.js');
                    this.worker.onerror=unavailable;
                    this.worker.onmessage=({data})=>{
                        if(data.id!==this.request)return;
                        const decision=window.JornadaRFEvaluation.decide(contextual,data.rf,data.nn);
                        const message=decision.state==='agree'?'Os três modelos coincidem.':
                            decision.state==='split'?'Modelos divergentes. Sem sugestão conjunta.':
                            'Dados insuficientes para uma sugestão conjunta.';
                        panel.textContent='Em observação · '+message+' A prancha mantém as sugestões habituais.';
                    };
                    panel.textContent='Comparando modelos em segundo plano…';
                    const seq=selectedSymbols.map(s=>s.id).join(',')||'none';
                    this.worker.postMessage({id,key:this.contextKey()+'|'+seq,records:fresh?this.trainingRecords():undefined});
                }catch{unavailable();}
            }
            load(){try{const data=JSON.parse(StorageService.getItem('contextBrainData')||'{}');this.stats=data&&typeof data==='object'&&!Array.isArray(data)?data:{};}catch(e){this.stats={};}}
            save(){try{StorageService.setItem('contextBrainData',JSON.stringify(this.stats));}catch(e){}}
            timeBucket(){const h=new Date().getHours(); if(h>=6&&h<11)return 'manhã'; if(h>=11&&h<15)return 'almoco'; if(h>=15&&h<19)return 'tarde'; return 'noite';}
            timeLabel(){return {manhã:'Manhã',almoco:'Almoço',tarde:'Tarde',noite:'Noite'}[this.timeBucket()]}
            environmentLabel(){return {auto:'Automático',casa:'Casa',escola:'Escola',passeio:'Passeio',medico:'Médico',carro:'Carro'}[this.environment]||'Automático';}
            intentLabel(){return {quero:'Quero algo',sentindo:'Como estou',lugar:'Onde/ir',ajuda:'Preciso de ajuda'}[selectedIntent]||'Comunicação';}
            envKey(){return this.environment==='auto' ? (contextAnalyzer.analyzeContext(selectedSymbols)?.context||'auto') : this.environment;}
            contextKey(){return [this.envKey(),this.timeBucket(),selectedIntent||'nenhuma'].join('|');}
            recentPhrase(){let usage={};try{const saved=JSON.parse(StorageService.getItem('phraseUsage')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))usage=saved;}catch{};const arr=Object.entries(usage).sort((a,b)=>b[1]-a[1]);return arr[0]?.[0]||'Ainda aprendendo';}
            trainingRecords(){return window.JornadaContextRecords?.trainingRecords(this.stats)||{};}
            learnedCount(){return Object.values(this.trainingRecords()).reduce((sum,row)=>sum+row.count,0)}
            candidateRows(){
                const key=this.contextKey(), rows=[];
                for(const v of Object.values(this.trainingRecords())){
                    if(!v.contextKey.startsWith(key+'|')) continue;
                    if(v?.text) rows.push({text:v.text,count:v.count||1,score:this.weight(v.text,BiaLearning.rank(v.count,v.lastUsed)*4)});
                }
                return rows.sort((a,b)=>b.score-a.score);
            }
            infer(){
                const context=contextAnalyzer.analyzeContext(selectedSymbols)||{};
                const time=this.timeLabel(), env=this.environmentLabel(), intent=this.intentLabel();
                const learned=predictiveEngine.suggestContextual(selectedSymbols,this.environment,time,selectedIntent,4);
                const contextual=this.candidateRows();
                const fallback=getContextualPhrases().sort((a,b)=>this.weight(b,1)-this.weight(a,1));
                let prediction=learned[0]?.text||contextual[0]?.text||fallback[0]||'';
                if(selectedSymbols.length && !learned.length){const generated=phraseGenerator.generatePhrase(selectedSymbols);if(generated)prediction=generated.text;}
                const score=learned[0]?.score||0;
                this.observe(learned[0]?.text||(!selectedSymbols.length?contextual[0]?.text:null));
                this.lastScore=score;
                return {reason:learned[0]?.reason,uses:learned[0]?.count||(!selectedSymbols.length&&contextual[0]?.count)||0,time,env,intent,detected:context.context||'Em aberto',confidence:context.confidence||0,prediction,recent:this.recentPhrase(),score,learned:this.learnedCount()};
            }
            render(){
                const grid=document.getElementById('contextBrainGrid'), box=document.getElementById('contextBrainPrediction'), status=document.getElementById('brainStatus'); if(!grid||!box)return;
                const d=this.infer();
                grid.innerHTML=`<div class="context-chip"><strong>🕐 HORÁRIO</strong>${escapeHtml(d.time)}</div><div class="context-chip"><strong>📍 AMBIENTE</strong>${escapeHtml(d.env)}</div><div class="context-chip"><strong>💬 INTENÇÃO</strong>${escapeHtml(d.intent)}</div><div class="context-chip"><strong>🧠 CONTEXTO</strong>${escapeHtml(d.detected)}</div><div class="context-chip"><strong>📚 MAIS USADA</strong>${escapeHtml(d.recent)}</div><div class="context-chip"><strong>🧩 APRENDIZADO</strong>${d.learned} registros</div>`;
                box.innerHTML=`<strong>✨ ${escapeHtml(d.prediction||'Continue escolhendo símbolos.')}</strong><small>${selectedSymbols.length?'Previsão combinando sequência, horário, intenção e ambiente.':'Sugestão pelo horário ou histórico local.'}</small>`;
                this.lastPrediction=d.prediction;
                this.displayKey=this.voteKey(d.prediction);
                const label=document.getElementById('ratedSuggestion');
                if(label)label.textContent='Avaliar sugestão — '+d.prediction;
                const insight=document.querySelector('#adaptiveInsight span');
                if(insight)insight.textContent=d.uses?'Usos registrados para esta sugestão: '+d.uses+'. '+(d.reason||''):'Sugestão por horário ou símbolos atuais.';
                status.textContent=selectedSymbols.length?'Analisando':'Observando';
            }
            learn(text, {standalone = false} = {}){
                if(window.BiaMemory?.blocked())return;
                if(!text)return;
                this.load();
                const key=standalone?[this.environment,this.timeBucket(),'frase-personalizada'].join('|'):this.contextKey();
                const seq=standalone?'none':(selectedSymbols.map(s=>s.id).join(',')||'none');
                if(!window.JornadaContextRecords?.record(this.stats,key,seq,text))return;
                this.stats=BiaLearning.recent(this.stats,500);
                this.save();
                this.stop();
            }
        }

        // ============================================
        // INSTÂNCIA DAS IAS
        // ============================================
        const predictor = new SymbolPredictor();
        const contextAnalyzer = new ContextAnalyzer();
        const phraseGenerator = new PhraseGenerator();
        const predictiveEngine = new PredictivePhraseEngine();
        const contextBrain = new ContextBrain();

        // ============================================
        // ESTADO DO APP
        // ============================================
        let selectedSymbols = [];
        let history = readStored('symbolHistory',[]);
        let currentCategory = 'all';
        let speechSynthesisEnabled = 'speechSynthesis' in window;
        let currentPage = 'home';
        let showAllSymbols = false;
        let currentVoice = null;
        const EDGE_TTS_URL = 'https://servi-o-edge-tts.onrender.com/api/tts';
        let activeEdgeAudio = null;
        let speechAudioContext = null;
        let activeEdgeSource = null;
        let activeBrowserUtterance = null;
        let activeEdgeObjectUrl = null;
        let edgeSpeechRequest = null;
        // Cache curto para frases repetidas: não armazena dados entre sessões.
        const edgeAudioCache = new Map();
        const EDGE_AUDIO_CACHE_LIMIT = 16;
        let speechSequence = 0;
        let voiceRate = 0.92;
        let voicePitch = 1.0;
        let autoSpeak = false;
        let guardianUnlocked = SecurityService.isUnlocked();
        let guardianAccessRevision=0;
        let favoriteIds = readStored('favoriteIds',[]);
        const QUICK_PHRASES = [
            {text:'Eu quero água', ids:['water']},
            {text:'Eu quero comer', ids:['food']},
            {text:'Estou feliz 😊', ids:['happy']},
            {text:'Estou triste 😢', ids:['sad']},
            {text:'Preciso de ajuda', ids:['help']},
            {text:'Quero ir para casa', ids:['home']}
        ];

        let selectedIntent = StorageService.getItem('selectedIntent') || '';
        let activeHub = StorageService.getItem('activeHub') || '';
        let symbolUsage = readStored('symbolUsage',{});
        let aiFeedback = readStored('aiFeedback',{like:0,dislike:0});
        const INTENT_LABELS = {quero:'💙 Quero', preciso:'🆘 Preciso', sentindo:'😊 Como estou', lugar:'📍 Onde / ir', ajuda:'🆘 Preciso de ajuda'};

        let sensoryModeActive = false;

        // ============================================
        // DOM ELEMENTOS
        // ============================================
        const symbolsGrid = document.getElementById('symbolsGrid');
        const homeQuickSymbolsGrid = document.getElementById('homeQuickSymbolsGrid');
        const editSymbolsGrid = document.getElementById('editSymbolsGrid');
        const categoriesGrid = document.getElementById('categoriesGrid');
        const feedbackDisplay = document.getElementById('feedbackDisplay');
        const clearBtn = document.getElementById('clearBtn');
        const speakBtn = document.getElementById('speakBtn');
        const saveBtn = document.getElementById('saveBtn');
        const historyList = document.getElementById('historyList');
        const historyList2 = document.getElementById('historyList2');
        const suggestionsList = document.getElementById('suggestionsList');
        const suggestionsToggle = document.getElementById('suggestions-toggle');
        const statsBtn = document.getElementById('stats-btn');
        const statsSection = document.getElementById('stats-section');
        const clearHistoryBtn = document.getElementById('clearHistoryBtn');
        const clearHistoryBtn2 = document.getElementById('clearHistoryBtn2');
        const themeToggle = document.getElementById('theme-toggle');
        const themeTooltip = document.getElementById('themeTooltip');
        const navItems = document.querySelectorAll('.nav-item');
        const guardiansList = document.getElementById('guardiansList');
        const addGuardianBtn = document.getElementById('addGuardianBtn');
        const toggleSymbolsView = document.getElementById('toggleSymbolsView');
        const whatsappContactBtn = document.getElementById('whatsappContactBtn');
        const contactModal = document.getElementById('contactModal');
        const contactList = document.getElementById('contactList');
        const fabMain = document.getElementById('fabMain');
        const fabOptions = document.getElementById('fabOptions');
        const quickContactFab = document.getElementById('quickContactFab');
        const addSymbolBtn = document.getElementById('addSymbolBtn');
        const symbolModal = document.getElementById('symbolModal');
        let symbolModalOpener = null;
        const symbolModalCancel = document.getElementById('symbolModalCancel');
        const symbolModalSave = document.getElementById('symbolModalSave');
        const editSymbolCount = document.getElementById('editSymbolCount');
        const quickPhrasesGrid = document.getElementById('quickPhrasesGrid');
        const favoritesGrid = document.getElementById('favoritesGrid');
        const voicePreviewBtn = document.getElementById('voicePreviewBtn');
        const voiceQualityDot = document.getElementById('voiceQualityDot');
        const voiceQualityText = document.getElementById('voiceQualityText');
        const guardianModeBtn = document.getElementById('guardianModeBtn');
        const biometricStatus = document.getElementById('biometricStatus');
        const biometricSetupBtn = document.getElementById('biometricSetupBtn');
        const biometricRemoveBtn = document.getElementById('biometricRemoveBtn');

        // Configurações
        const voiceSelect = document.getElementById('voiceSelect');
        const voiceRateInput = document.getElementById('voiceRate');
        const voiceRateValue = document.getElementById('voiceRateValue');
        const voicePitchInput = document.getElementById('voicePitch');
        const voicePitchValue = document.getElementById('voicePitchValue');
        const autoSpeakToggle = document.getElementById('autoSpeak');
        const darkModeToggle = document.getElementById('darkModeToggle');
        const colorThemeSelect = document.getElementById('colorThemeSelect');
        const clearAllDataBtn = document.getElementById('clearAllDataBtn');

        // ============================================
        // FUNÇÕES DE ÁUDIO (Earcons)
        // ============================================
        
        let audioContext = null;
        function feedbackMuted() {
            return sensoryModeActive || currentPage === 'sensory-crisis';
        }
        function vibrateFeedback(pattern) {
            if (!feedbackMuted()) { try { navigator.vibrate?.(pattern); } catch {} }
        }
        function stopFeedback() {
            try { navigator.vibrate?.(0); } catch {}
            // Close only the short feedback effects, never the communication voice.
            const previous = audioContext;
            audioContext = null;
            try { previous?.close()?.catch(()=>{}); } catch {}
        }
        
        function playClickSound() {
            if (feedbackMuted()) return;
            try {
                if (!audioContext) {
                    audioContext = new (window.AudioContext || window.webkitAudioContext)();
                }
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.05);
                gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.08);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.08);
                vibrateFeedback(8);
            } catch (e) {}
        }
        
        function playSuccessSound() {
            if (feedbackMuted()) return;
            try {
                if (!audioContext) {
                    audioContext = new (window.AudioContext || window.webkitAudioContext)();
                }
                const notes = [523, 659, 784];
                notes.forEach((freq, index) => {
                    const oscillator = audioContext.createOscillator();
                    const gainNode = audioContext.createGain();
                    oscillator.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    oscillator.type = 'sine';
                    oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + index * 0.08);
                    gainNode.gain.setValueAtTime(0.12, audioContext.currentTime + index * 0.08);
                    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + index * 0.08 + 0.1);
                    oscillator.start(audioContext.currentTime + index * 0.08);
                    oscillator.stop(audioContext.currentTime + index * 0.08 + 0.1);
                });
            } catch (e) {}
        }
        
        function playErrorSound() {
            if (feedbackMuted()) return;
            try {
                if (!audioContext) {
                    audioContext = new (window.AudioContext || window.webkitAudioContext)();
                }
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(150, audioContext.currentTime + 0.2);
                gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.2);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.2);
            } catch (e) {}
        }

        // ============================================
        // FUNÇÕES DE VOZ
        // ============================================
        
        let onlineVoiceEnabled = false;
        function voiceScore(voice) {
            const n = (voice.name || '').toLowerCase();
            const l = (voice.lang || '').toLowerCase().replace('_', '-');
            let score = 0;
            // Primeiro idioma correto; depois sinais explícitos de voz neural/natural.
            if (l === 'pt-br') score += 120;
            else if (l.startsWith('pt-')) score += 75;
            else if (l === 'pt') score += 60;
            else score -= 100;
            if (/neural|natural|enhanced|premium|online/.test(n)) score += 55;
            if (/google.*portugu|portugu.*google|microsoft.*francisca|francisca|luciana|camila|helena/.test(n)) score += 20;
            // Penaliza nomes que normalmente indicam vozes compactas/sintéticas.
            if (/compact|e.?speak|robot|synthetic|legacy/.test(n)) score -= 35;
            // Não penalizar uma voz só por ser local: algumas vozes locais são boas.
            if (voice.default) score += 2;
            return score;
        }

        function availableVoices() {
            const voices = window.speechSynthesis.getVoices();
            return voices.filter(voice => voice.localService === true);
        }

        function getBestVoice() {
            const voices = availableVoices();
            if (!voices.length) return null;
            const pt = voices.filter(v => /^pt(-|_)/i.test(v.lang));
            return (pt.length ? pt : voices).slice().sort((a,b) => voiceScore(b)-voiceScore(a))[0] || null;
        }

        function loadVoices() {
            const localOnly = voiceSelect.dataset?.localOnly === 'true';
            // Uma preferência antiga ou restaurada não autoriza o envio de texto.
            const savedVoice = StorageService.getItem('selectedVoice');
            const preferredVoice = onlineVoiceEnabled && !localOnly ? 'edge-francisca'
                : savedVoice === 'edge-francisca' ? 'default' : savedVoice || 'default';
            const voices = availableVoices();
            voiceSelect.innerHTML = '<option value="default">✨ Voz local automática</option>';
            if (!localOnly) {
                const option = document.createElement('option');
                option.value = 'edge-francisca';
                option.textContent = '🌷 Francisca Neural (online)';
                voiceSelect.appendChild(option);
            }
            const sorted = voices.slice().sort((a,b) => voiceScore(b)-voiceScore(a));
            const ptVoices = sorted.filter(v => /^pt(-|_)/i.test(v.lang));
            const otherVoices = sorted.filter(v => !/^pt(-|_)/i.test(v.lang));
            [...ptVoices, ...otherVoices].forEach(voice => {
                const option = document.createElement('option');
                option.value = voice.name;
                option.textContent = `${voice.name} (${voice.lang})`;
                voiceSelect.appendChild(option);
            });
            // A lista pode chegar depois da abertura. Preserve a escolha salva
            // mesmo quando a voz ainda não estiver disponível nesta atualização.
            voiceSelect.value = Array.from(voiceSelect.options).some(option => option.value === preferredVoice)
                ? preferredVoice : 'default';
            currentVoice = voiceSelect.value === 'default' || voiceSelect.value === 'edge-francisca' ? getBestVoice() : (voices.find(v => v.name === voiceSelect.value) || getBestVoice());
            updateVoiceQuality();
        }

        function getSelectedVoice() {
            const voices = availableVoices();
            if (voiceSelect.value === 'edge-francisca') return null;
            if (voiceSelect.value !== 'default') return voices.find(v => v.name === voiceSelect.value) || getBestVoice();
            return getBestVoice();
        }

        function updateVoiceQuality() {
            if (voiceSelect.value === 'edge-francisca') {
                voiceQualityDot.classList.add('good');
                voiceQualityText.textContent = 'Francisca Neural · voz online · requer internet';
                return;
            }
            const voice = getSelectedVoice();
            if (voice) {
                voiceQualityDot.classList.add('good');
                const natural = /neural|natural|enhanced|premium|online/i.test(voice.name || '');
                voiceQualityText.textContent = `Voz escolhida: ${voice.name} · ${voice.lang}${natural ? ' · perfil natural/neural' : ' · voz do sistema'}`;
            } else {
                voiceQualityDot.classList.remove('good');
                voiceQualityText.textContent = 'O navegador ainda não disponibilizou vozes. Aguarde ou confira as vozes instaladas no sistema.';
            }
        }

        function previewVoice() {
            speakText('Olá! Eu sou a voz da Jornada de Bia. Vamos conversar juntos.', true);
        }

        function updateVoiceSettings() {
            voiceRate = parseFloat(voiceRateInput.value);
            voiceRateValue.textContent = voiceRate.toFixed(2);
            voicePitch = parseFloat(voicePitchInput.value);
            voicePitchValue.textContent = voicePitch.toFixed(2);
            StorageService.setItem('voiceRate', voiceRate);
            StorageService.setItem('voicePitch', voicePitch);
        }

        function loadVoiceSettings() {
            const savedRate = StorageService.getItem('voiceRate');
            const savedPitch = StorageService.getItem('voicePitch');
            voiceRate = savedRate ? parseFloat(savedRate) : 0.92;
            voicePitch = savedPitch ? parseFloat(savedPitch) : 1.0;
            voiceRateInput.value = voiceRate; voiceRateValue.textContent = voiceRate.toFixed(2);
            voicePitchInput.value = voicePitch; voicePitchValue.textContent = voicePitch.toFixed(2);
            const savedAutoSpeak = StorageService.getItem('autoSpeak');
            if (savedAutoSpeak) { autoSpeak = savedAutoSpeak === 'true'; autoSpeakToggle.checked = autoSpeak; }
        }

        // ============================================
        // FUNÇÕES DE TEMA
        // ============================================
        
        // Sakura V5: uma paleta por vez, botão independente para modo escuro.
        const themeColors = ['pink','blue'];
        const headerColorTheme = document.getElementById('headerColorTheme');
        let currentThemeColor = 'pink';
        let currentThemeDark = false;
        function getThemeConfig(themeValue) {
            themeValue = themeValue.replace('green', 'blue');
            const dark = themeValue === 'dark' || themeValue.startsWith('dark-');
            const color = themeValue === 'light' || themeValue === 'dark' ? 'pink' : themeValue.replace(/^dark-/, '');
            return { color:themeColors.includes(color)?color:'pink', dark };
        }
        function setTheme(themeValue, persist = true) {
            const config = getThemeConfig(themeValue === 'pink' ? 'light' : themeValue);
            currentThemeColor = config.color;
            currentThemeDark = config.dark;
            const normalized = config.dark ? (config.color === 'pink' ? 'dark' : 'dark-'+config.color) : (config.color === 'pink' ? 'light' : config.color);
            if(normalized === 'light') document.documentElement.removeAttribute('data-theme');
            else document.documentElement.setAttribute('data-theme',normalized);
            if (persist) StorageService.setItem('theme',normalized);
            updateThemeMeta();
            updateToggleStates();
        }
        function toggleTheme() {
            setTheme(currentThemeDark ? (currentThemeColor==='pink'?'light':currentThemeColor) : (currentThemeColor==='pink'?'dark':'dark-'+currentThemeColor));
        }
        function loadTheme() {
            // O piloto já circulou com outras paletas. Volta ao rosa claro
            // uma única vez nesta revisão; escolhas posteriores são preservadas.
            if (document.documentElement.dataset?.releasePilot === 'true' &&
                StorageService.getItem('themeDefaultRevision') !== 'pink-light-20261217') {
                setTheme('light', false);
                if (StorageService.setItem('theme', 'light')) {
                    StorageService.setItem('themeDefaultRevision', 'pink-light-20261217');
                }
                return;
            }
            const stored = StorageService.getItem('theme') || 'light';
            let saved = stored.replace('green', 'blue');
            if(saved==='pink')saved='light';
            const allowed=['light','dark',...themeColors.filter(x=>x!=='pink'),...themeColors.filter(x=>x!=='pink').map(x=>'dark-'+x)];
            if(!allowed.includes(saved)){ const wasDark=saved==='dark'||saved.startsWith('dark-'); saved=wasDark?'dark':'light'; }
            setTheme(saved, saved !== stored);
        }
        function updateThemeMeta() {
            const meta=document.querySelector('meta[name="theme-color"]');
            if(meta)meta.content=getComputedStyle(document.body).backgroundColor||'#F7EEDB';
        }
        function updateToggleStates() {
            if(darkModeToggle)darkModeToggle.checked=currentThemeDark;
            if(colorThemeSelect)colorThemeSelect.value=currentThemeColor;
            document.querySelectorAll('[data-sakura-color]').forEach(b=>{const selected=b.dataset.sakuraColor===currentThemeColor;b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-current',selected?'true':'false');});
            if(themeToggle){
                themeToggle.setAttribute('aria-pressed',String(currentThemeDark));
                themeToggle.setAttribute('aria-label',currentThemeDark?'Desativar modo escuro':'Ativar modo escuro');
                const icon=Array.from(themeToggle.childNodes).find(x=>x.nodeType===Node.TEXT_NODE);
                if(icon)icon.textContent=currentThemeDark?' ☀️ ':' 🌙 ';
                if(themeTooltip)themeTooltip.textContent=currentThemeDark?'Desativar modo escuro':'Ativar modo escuro';
            }
        }
        function applyThemeFromSettings() {
            const color=colorThemeSelect?colorThemeSelect.value:'pink';
            const dark=!!(darkModeToggle&&darkModeToggle.checked);
            setTheme(dark?(color==='pink'?'dark':'dark-'+color):(color==='pink'?'light':color));
        }
        if(headerColorTheme)headerColorTheme.addEventListener('change',()=>{
            const color=headerColorTheme.value;
            setTheme(currentThemeDark?(color==='pink'?'dark':'dark-'+color):(color==='pink'?'light':color));
        });

        document.querySelectorAll('[data-sakura-color]').forEach(b=>b.addEventListener('click',()=>{
            const color=b.dataset.sakuraColor;
            if(!themeColors.includes(color))return;
            setTheme(currentThemeDark?(color==='pink'?'dark':'dark-'+color):(color==='pink'?'light':color));
        }));

        // ============================================
        // FUNÇÕES MÉDICAS (NOVA VERSÃO)
        // ============================================

        function deletionVersion() {
            return crypto.getRandomValues(new Uint32Array(4)).join('-');
        }

        // Serializa a gravação final com as exclusões. Não segure o bloqueio
        // durante a leitura de arquivos ou a digitação de senhas.
        function withHealthLock(action) {
            return navigator.locks?.request
                ? navigator.locks.request('jornadaBia:health', action)
                : action();
        }

        let resetting = false;
        function syncDeletions() {
            if (resetting) return false;
            if (resetVersion !== StorageService.getItem('resetVersion')) {
                resetting = true;
                setGuardianMode(false);
                StorageService.clearSession();
                location.reload();
                return false;
            }
            return true;
        }
        window.addEventListener('storage', event => {
            if (event.key === null || ['jornadaBia:resetVersion','jornadaBia:healthVersion'].includes(event.key)) syncDeletions();
        });
        window.addEventListener('pageshow', syncDeletions);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) syncDeletions();
        });


        // ============================================
        // MODO DE CRISE SENSORIAL
        // ============================================
        function openSensoryCrisis() {
            stopCurrentSpeech();
            sensoryModeActive = true;
            document.body.classList.add('sensory-mode-active');
            showPage('sensory-crisis');
            document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
            document.getElementById('page-sensory-crisis')?.classList.add('active');
            document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === 'sensory-crisis'));
        }

        function closeSensoryCrisis() {
            stopCurrentSpeech();
            sensoryModeActive = false;
            document.body.classList.remove('sensory-mode-active');
            showPage('home');
        }

        function speakSensory(text) {
            speakText(text, true);
        }

        function callSensoryResponsible() {
            speakSensory('Preciso do meu responsável agora');
            setTimeout(() => openContactModal(), 250);
        }

        // ============================================
        // FUNÇÕES PRINCIPAIS
        // ============================================

        function renderCategories() {
            categoriesGrid.innerHTML = categories.map(cat => `
                <div class="category-card ${cat.id === currentCategory ? 'active' : ''}" 
                     data-category="${cat.id}"
                     role="button"
                     tabindex="0"
                     aria-label="Filtrar por categoria ${cat.label}">
                    <span class="emoji">${cat.emoji}</span>
                    <span class="label">${cat.label}</span>
                </div>
            `).join('');
            
            document.querySelectorAll('.category-card').forEach(el => {
                el.addEventListener('click', () => filterCategory(el.dataset.category));
                el.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        const category = el.dataset.category;
                        filterCategory(category);
                    }
                });
            });
        }

        function renderHomeQuickSymbols() {
            if (!homeQuickSymbolsGrid) return;
            homeQuickSymbolsGrid.replaceChildren();
            const categoryList = categories.filter(category => category.id !== 'all');
            let totalShown = 0;

            categoryList.forEach(category => {
                const inCategory = symbolsData.filter(symbol => symbol.category === category.id);
                if (!inCategory.length) return;
                // Ordem de cadastro estável; novos cartões entram ao final.
                const ordered = inCategory.slice(0,15);
                if (!ordered.length) return;

                const group = document.createElement('section');
                group.className = 'home-quick-category-group';
                group.setAttribute('aria-label', `Categoria ${category.label}`);
                // As categorias começam recolhidas para manter a tela inicial tranquila.
                // O usuário abre somente a categoria em que tocar.
                const heading = document.createElement('button');
                heading.type = 'button';
                heading.className = 'home-quick-category-title';
                heading.setAttribute('aria-expanded', 'false');
                heading.textContent = `${category.emoji} ${category.label} (${ordered.length}/15)　＋`;
                const grid = document.createElement('div');
                grid.className = 'home-quick-category-grid';
                grid.setAttribute('role', 'grid');
                grid.hidden = true;
                heading.setAttribute('aria-controls', `home-quick-grid-${String(category.id).replace(/[^a-zA-Z0-9_-]/g, '-')}`);
                grid.id = `home-quick-grid-${String(category.id).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
                heading.addEventListener('click', () => {
                    const expanded = heading.getAttribute('aria-expanded') === 'true';
                    heading.setAttribute('aria-expanded', String(!expanded));
                    grid.hidden = expanded;
                    heading.textContent = `${category.emoji} ${category.label} (${ordered.length}/15)　${expanded ? '＋' : '−'}`;
                });
                ordered.forEach((symbol, index) => {
                    const card = document.createElement('button');
                    card.type = 'button';
                    card.className = 'home-quick-symbol-card';
                    card.dataset.symbolId = symbol.id;
                    card.setAttribute('role', 'gridcell');
                    card.setAttribute('aria-label', `Usar símbolo ${symbol.label}`);
                    card.style.animationDelay = `${index * 0.025}s`;
                    const emoji = document.createElement('span');
                    emoji.className = 'emoji symbol-illustration';
                    emoji.innerHTML = symbolVisual(symbol);
                    const label = document.createElement('span');
                    label.className = 'label';
                    label.textContent = symbol.label || 'Símbolo';
                    card.append(emoji, label);
                    card.addEventListener('click', () => {
                        playClickSound();
                        addSymbol(symbol);
                        // Os cartões rápidos verbalizam a palavra mesmo quando a fala automática
                        // de frases está desligada. Se estiver ligada, addSymbol já fala a frase.
                        if (!autoSpeak) speakText(symbol.label || '');
                    });
                    grid.appendChild(card);
                });
                group.append(heading, grid);
                homeQuickSymbolsGrid.appendChild(group);
                totalShown += ordered.length;
            });
            const count = document.getElementById('homeQuickSymbolsCount');
            if (count) count.textContent = `${totalShown} cartões · até 15 por categoria`;
        }

        function symbolVisual(symbol) {
            const picture=window.JBArasaac?.validPicture(symbol?.pictogram);
            const image = picture?.image || window.JBOriginalPictogram?.(symbol);
            return image ? `<img class="symbol-pictogram" src="${escapeHtml(image)}" alt="">` : escapeHtml(symbol?.emoji || '🔣');
        }

        function renderSymbols() {
            const filtered = currentCategory === 'all' ? symbolsData : symbolsData.filter(s => s.category === currentCategory);
            const displayData = showAllSymbols ? filtered : filtered.slice(0, 12);
            
            symbolsGrid.innerHTML = '';
            displayData.forEach((symbol, index) => {
                const card = document.createElement('div');
                card.className = 'symbol-card';
                card.dataset.symbolId = symbol.id;
                card.style.animationDelay = `${index * 0.03}s`;
                card.setAttribute('role', 'gridcell');
                card.setAttribute('tabindex', '0');
                card.setAttribute('aria-label', `Adicionar símbolo ${symbol.label}`);
                card.innerHTML = `
                    <span class="emoji symbol-illustration">${symbolVisual(symbol)}</span>
                    <span class="label">${escapeHtml(symbol.label)}</span>
                    <span class="category-badge">${escapeHtml(symbol.category)}</span>
                `;
                card.addEventListener('click', () => {
                    playClickSound();
                    addSymbol(symbol);
                });
                card.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        playClickSound();
                        addSymbol(symbol);
                    }
                });
                card.addEventListener('touchstart', () => { card.style.transform = 'scale(0.95)'; }, { passive: true });
                card.addEventListener('touchend', () => { card.style.transform = ''; }, { passive: true });
                symbolsGrid.appendChild(card);
            });

            renderHomeQuickSymbols();
            window.JBPictogramBoard?.refresh();
            toggleSymbolsView.textContent = showAllSymbols ? 'Mostrar menos' : 'Mostrar todos';
            toggleSymbolsView.style.display = filtered.length > 12 ? 'block' : 'none';
            
            document.getElementById('totalSymbols').textContent = symbolsData.length;
            renderEditSymbols();
        }

        function renderEditSymbols() {
            editSymbolsGrid.innerHTML = '';
            symbolsData.forEach((symbol) => {
                const item = document.createElement('div');
                item.className = 'edit-symbol-item';
                item.innerHTML = `
                    <span class="emoji symbol-illustration">${symbolVisual(symbol)}</span>
                    <span class="label">${escapeHtml(symbol.label)}</span>
                    <span class="category-badge">${escapeHtml(symbol.category)}</span>
                    <div class="edit-actions">
                        <button class="edit-btn" data-edit-symbol-id="${escapeHtml(symbol.id)}" title="Editar" aria-label="Editar símbolo ${escapeHtml(symbol.label)}">✏️</button>
                        <button class="delete-btn" title="Excluir" aria-label="Excluir símbolo ${escapeHtml(symbol.label)}">🗑️</button>
                    </div>
                `;
                item.querySelector('.edit-btn').addEventListener('click', e => openEditSymbol(symbol.id, e.currentTarget));
                item.querySelector('.delete-btn').addEventListener('click', () => deleteSymbol(symbol.id));
                editSymbolsGrid.appendChild(item);
            });
            
            editSymbolCount.textContent = `${symbolsData.length} símbolo${symbolsData.length !== 1 ? 's' : ''}`;
        }

        function addSymbol(symbol) {
            selectedSymbols.push(symbol);
            updateFeedback();
            updateSuggestions();
            renderPredictivePhrases();
            contextBrain.render();

            vibrateFeedback(10);
            predictor.updateStats();
            playSuccessSound();
            if (autoSpeak) speakMessage(false);
        }

        function updateFeedback() {
            contextBrain.render();
            document.dispatchEvent(new Event('bia:composition-changed'));
            if (selectedSymbols.length === 0) {
                feedbackDisplay.removeAttribute('aria-label');
                feedbackDisplay.innerHTML = `<p class="feedback-placeholder">🌻 Toque em um símbolo para começar</p>`;
                const undo = document.getElementById('undoBuilderSymbol');
                if (undo) undo.disabled = true;
                return;
            }
            const context = contextAnalyzer.analyzeContext(selectedSymbols);
            let feedbackHTML = selectedSymbols.map(s => 
                `<span class="symbol-item">${symbolVisual(s)} ${escapeHtml(s.label)}</span>`
            ).join('');
            if (context && context.confidence > 0.35) {
                feedbackHTML += `<span class="context-indicator">📌 ${escapeHtml(context.context)}</span>`;
                const cb=document.getElementById('contextBadge'); if(cb){cb.hidden=false;cb.textContent=`🧠 Contexto: ${context.context}`;}
            } else { const cb=document.getElementById('contextBadge'); if(cb) cb.hidden=true; }
            const fullText = phraseGenerator.generatePhrase(selectedSymbols)?.text || '';
            feedbackDisplay.innerHTML = feedbackHTML + `<p class="sakura-builder-preview">${escapeHtml(fullText)}</p>`;
            const undo = document.getElementById('undoBuilderSymbol');
            if (undo) undo.disabled = false;
            feedbackDisplay.setAttribute('aria-label', `Mensagem: ${fullText}`);
            const lastSymbol = selectedSymbols[selectedSymbols.length - 1];
            if (lastSymbol) {
                feedbackDisplay.setAttribute('aria-live', 'polite');
                setTimeout(() => {
                    feedbackDisplay.setAttribute('aria-live', 'assertive');
                }, 100);
            }
        }

        function renderPredictivePhrases(){
            const list=document.getElementById('predictiveList'); const badge=document.getElementById('predictiveConfidence');
            if(!list)return;
            if(selectedSymbols.length===0){
                list.innerHTML='<p class="predictive-empty">Use alguns símbolos para a Jornada de Bia aprender suas combinações.</p>';
                if(badge)badge.textContent='Aprendendo';
                return;
            }
            let rows=predictiveEngine.suggest(selectedSymbols,3);
            if(!rows.length) rows=predictiveEngine.fallback(selectedSymbols,1);
            if(!rows.length){list.innerHTML='<p class="predictive-empty">Ainda não tenho uma frase provável. Continue escolhendo símbolos.</p>';return;}
            if(badge)badge.textContent=rows[0].count>0?'🧠 Aprendida':'✨ Primeira sugestão';
            list.innerHTML=rows.map((r,i)=>`<button class="predictive-item" type="button" data-index="${i}" role="listitem"><span class="pi-emoji">${escapeHtml(r.emoji||'💬')}</span><span class="pi-body"><strong>${escapeHtml(r.text)}</strong><small>${r.count?`Usada ${r.count} vez${r.count===1?'':'es'}`:'Sugestão baseada nos símbolos atuais'}</small></span></button>`).join('');
            list.querySelectorAll('.predictive-item').forEach((btn,i)=>btn.addEventListener('click',()=>{
                const r=rows[i]; if(!r)return;
                selectedSymbols=r.symbols.map(s=>({...s}));
                updateFeedback(); updateSuggestions();
                speakText(r.text); confirmSymbols(r.text);
                playSuccessSound(); vibrateFeedback([15,30,15]);
            }));
        }

        // V8: sugestões opcionais. O MLP apenas observa; sem auto-fala ou auto-seleção.
        function renderMaybeSuggestions(){
            const section=document.getElementById('biaMaybeSection'), list=document.getElementById('biaMaybeList');
            if(!section||!list)return;
            if(!selectedSymbols.length){section.hidden=true;list.replaceChildren();return;}
            let rows=[];
            try { rows=predictiveEngine.suggest(selectedSymbols,3).filter(r=>r&&r.text&&Number(r.count)>=1); } catch(_){rows=[];}
            rows=rows.filter((r,i,a)=>a.findIndex(x=>x.text===r.text)===i).slice(0,3);
            list.replaceChildren();section.hidden=!rows.length;
            rows.forEach(r=>{
                const b=document.createElement('button');b.type='button';b.className='bia-maybe-choice';
                b.textContent=(r.emoji||'🌸')+' '+r.text;b.dataset.guidedLabel=r.text;
                b.addEventListener('click',()=>{
                    if(!Array.isArray(r.symbols)||!r.symbols.length)return;
                    selectedSymbols=r.symbols.map(x=>({...x}));updateFeedback();updateSuggestions();
                    // A seleção apenas preenche a mensagem até a confirmação.
                });list.append(b);
            });
        }
        // Atualize somente o aprendizado. A mensagem em composição fica intacta.
        function refreshSharedLearning(){
            predictor.loadFromStorage();
            predictiveEngine.load();
            contextBrain.stop();
            contextBrain.load();
            symbolUsage=readStored('symbolUsage',{});
            aiFeedback=readStored('aiFeedback',{like:0,dislike:0});
            predictor.updateStats();
            renderMostUsed();
            renderContextualQuickPhrases();
            renderPredictivePhrases();
            updateSuggestions();
            contextBrain.render();
            document.dispatchEvent(new Event('bia:phrase-usage-changed'));
            document.dispatchEvent(new Event('bia:memory-refresh'));
        }
        let refreshQueued=false;
        window.addEventListener('storage',event=>{
            if(event.storageArea!==localStorage)return;
            if(event.key!==null&&!BiaLearning.sharedKeys.has(event.key))return;
            if(refreshQueued)return;
            refreshQueued=true;
            setTimeout(()=>{refreshQueued=false;refreshSharedLearning();},0);
        });
        window.addEventListener('pageshow',event=>{if(event.persisted)refreshSharedLearning();});

        function clearLearning(){
            const feedback=document.getElementById('biaAiClearFeedback');
            if(!window.SecurityService?.isUnlocked?.()){
                showToast('Desbloqueie a administração em Apoio.');
                return;
            }
            const select=document.getElementById('learningScope');
            if(!confirm('Apagar do aparelho — '+select.selectedOptions[0].textContent+'? Cartões pessoais e histórico de mensagens serão preservados. O aplicativo será recarregado.'))return;
            try{
                BiaLearning.clear(localStorage,select.value);
                contextBrain.stop();
                location.reload();
            }catch{
                feedback.textContent='Não foi possível concluir a exclusão. Confira o armazenamento.';
                showToast(feedback.textContent);
            }
        }
        document.getElementById('biaAiClear')?.addEventListener('click',clearLearning);

        function updateSuggestions() {
            renderMaybeSuggestions();
            if (selectedSymbols.length === 0) {
                suggestionsList.innerHTML = `<p class="suggestions-placeholder">Selecione símbolos para ver sugestões da IA</p>`;
                return;
            }
            const suggestions = [];
            const predicted = predictor.predictNext(selectedSymbols, 3).sort((a,b)=>(symbolUsage[b.id]||0)-(symbolUsage[a.id]||0));
            for (const pred of predicted) {
                if (!selectedSymbols.find(s => s.id === pred.id)) {
                    suggestions.push({ type: 'prediction', label: pred.label, emoji: pred.emoji, symbol: pred, context: '🤖 IA' });
                }
            }
            const contextSuggestions = contextAnalyzer.getContextSuggestions(selectedSymbols, 2);
            for (const sug of contextSuggestions) {
                if (!selectedSymbols.find(s => s.id === sug.id) && !suggestions.find(s => s.symbol?.id === sug.id)) {
                    suggestions.push({ type: 'context', label: sug.label, emoji: sug.emoji, symbol: sug, context: '📌 Contexto' });
                }
            }
            const phrase = phraseGenerator.generatePhrase(selectedSymbols);
            if (phrase) {
                suggestions.push({ type: 'phrase', label: phrase.text, emoji: phrase.emojis, phrase: phrase, context: '💬 Frase' });
            }
            if (suggestions.length === 0) {
                suggestionsList.innerHTML = `<p class="suggestions-placeholder">Sem sugestões no momento</p>`;
                return;
            }
            suggestionsList.innerHTML = suggestions.map((sug, index) => `
                <div class="suggestion-item" style="animation-delay: ${index * 0.05}s" data-type="${escapeHtml(sug.type)}" data-guided-label="${escapeHtml(sug.label)}" role="listitem" tabindex="0" aria-label="Sugestão: ${escapeHtml(sug.label)}">
                    <span class="suggestion-emoji">${escapeHtml(sug.emoji)}</span>
                    <span>${escapeHtml(sug.label)}</span>
                    <span class="suggestion-context">${escapeHtml(sug.context)}</span>
                </div>
            `).join('');
            
            suggestionsList.querySelectorAll('.suggestion-item').forEach((item, index) => {
                const sug = suggestions[index];
                item.addEventListener('click', () => {
                    playClickSound();
                    if (sug.type === 'phrase' && sug.phrase) {
                        selectedSymbols = sug.phrase.symbols || [];
                        updateFeedback();
                        speakMessage();
                    } else if (sug.symbol) {
                        addSymbol(sug.symbol);
                    }
                    vibrateFeedback(10);
                });
                item.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        playClickSound();
                        if (sug.type === 'phrase' && sug.phrase) {
                            selectedSymbols = sug.phrase.symbols || [];
                            updateFeedback();
                            speakMessage();
                        } else if (sug.symbol) {
                            addSymbol(sug.symbol);
                        }
                        vibrateFeedback(10);
                    }
                });
            });
        }

        const boardStarters=[{id:'board-eu',label:'Eu',emoji:'🙋'},{id:'board-quero',label:'Quero',emoji:'💬',boardImage:'assets/arasaac/5441.png'},{id:'modifier-more',label:'Mais',emoji:'➕'},{id:'modifier-no',label:'Não',emoji:'❌'},{id:'modifier-now',label:'Agora',emoji:'⏱️'}];
        window.JBPictogramBridge={
            snapshot(){return {symbols:symbolsData.map(s=>({...s})),categories:categories.filter(c=>c.id!=='all').map(c=>({...c})),selected:selectedSymbols.map(s=>({...s})),text:phraseGenerator.generatePhrase(selectedSymbols)?.text||''};},
            add(id){const symbol=boardStarters.find(s=>s.id===id)||symbolsData.find(s=>String(s.id)===String(id));if(!symbol)return;selectedSymbols.push(symbol);updateFeedback();},
            undo(){stopCurrentSpeech();selectedSymbols.pop();updateFeedback();updateSuggestions();renderPredictivePhrases();},
            clear(){stopCurrentSpeech();clearMessage();},
            speak(){if(!selectedSymbols.length)return;const text=phraseGenerator.generatePhrase(selectedSymbols)?.text||'';speakMessage();recordPhraseUse(text);}
        };

        function confirmSymbols(text){
            if(BiaMemory.blocked())return;
            if(!selectedSymbols.length)return;
            symbolUsage=readStored('symbolUsage',{});
            for(const {id} of selectedSymbols)symbolUsage[id]=(symbolUsage[id]||0)+1;
            StorageService.setItem('symbolUsage',JSON.stringify(symbolUsage));
            predictor.recordSequence(selectedSymbols);
            predictor.recordPhrase(text);
            predictiveEngine.learn(selectedSymbols,text);
            if(selectedSymbols.length>=2){
                const id=predictiveEngine.key(selectedSymbols.map(s=>s.id));
                if(BiaMemory.record(id,contextBrain.environment,contextBrain.timeBucket())===false)showToast('O padrão não pôde ser salvo.');
                document.dispatchEvent(new Event('bia:memory-refresh'));
            }
            contextBrain.learn(text);
            renderMostUsed();
            contextBrain.render();
        }

        function speakMessage(confirmed=true) {
            if (selectedSymbols.length === 0) { 
                speakText('Toque em um símbolo para começar'); 
                return; 
            }
            const generated = phraseGenerator.generatePhrase(selectedSymbols);
            const text = generated?.text || selectedSymbols.map(s => s.label).join(' ');
            speakText(text);
            if(confirmed)confirmSymbols(text);
            renderPredictivePhrases();
        }

        function stopCurrentSpeech() {
            speechSequence++;
            activeBrowserUtterance = null;
            if (activeEdgeSource) {
                activeEdgeSource.onended = null;
                try { activeEdgeSource.stop(); } catch (_) {}
                activeEdgeSource.disconnect();
                activeEdgeSource = null;
            }
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
            if (edgeSpeechRequest) { edgeSpeechRequest.abort(); edgeSpeechRequest = null; }
            if (activeEdgeAudio) { activeEdgeAudio.pause(); activeEdgeAudio.removeAttribute('src'); activeEdgeAudio.load(); activeEdgeAudio = null; }
            if (activeEdgeObjectUrl) { URL.revokeObjectURL(activeEdgeObjectUrl); activeEdgeObjectUrl = null; }
        }

        window.JBVoiceActivity = {isSpeaking: () => Boolean(activeBrowserUtterance || activeEdgeSource || activeEdgeAudio || edgeSpeechRequest)};

        function edgeVoiceStatus(message, showNotice = false) {
            if (voiceQualityText) voiceQualityText.textContent = message;
            const notice = document.getElementById('biaVoiceNotice');
            if (notice) {
                notice.hidden = !showNotice;
                if (showNotice) notice.textContent = message;
            }
        }

        async function speakWithEdgeTTS(phrase, preview = false) {
            stopCurrentSpeech();
            const requestId = speechSequence;
            const controller = new AbortController();
            edgeSpeechRequest = controller;
            const cacheKey = phrase;
            // O primeiro pedido pode levar alguns segundos. Pedidos posteriores
            // da mesma frase usam áudio em memória, sem nova chamada de rede.
            const timeout = window.setTimeout(() => controller.abort('timeout'), 8000);
            let stage = 'conexão';
            try {
                // Preparar no toque, antes de qualquer espera de rede. O contexto
                // permanece disponível para reproduzir a resposta quando ela chegar.
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                let audioReady = null;
                if (AudioContextClass) {
                    if (!speechAudioContext || speechAudioContext.state === 'closed') {
                        speechAudioContext = new AudioContextClass();
                    }
                    audioReady = speechAudioContext.state === 'running'
                        ? Promise.resolve() : speechAudioContext.resume();
                    // A resposta da rede pode demorar mais que uma rejeição de resume.
                    audioReady.catch(() => {});
                }
                let blob = edgeAudioCache.get(cacheKey);
                if (!blob) {
                    edgeVoiceStatus('Francisca Neural · preparando a voz…', true);
                    const response = await fetch(EDGE_TTS_URL, {
                        method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
                        headers: { 'Content-Type': 'application/json', 'Accept': 'audio/mpeg' },
                        body: JSON.stringify({ text: phrase, voice: 'pt-BR-FranciscaNeural', rate: -8, pitch: 0 }),
                        signal: controller.signal
                    });
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    stage = 'recebimento do áudio';
                    blob = await response.blob();
                    if (!blob.size) throw new Error('Resposta de áudio vazia');
                    if (edgeSpeechRequest !== controller || requestId !== speechSequence) return;
                    edgeAudioCache.set(cacheKey, blob);
                    if (edgeAudioCache.size > EDGE_AUDIO_CACHE_LIMIT) edgeAudioCache.delete(edgeAudioCache.keys().next().value);
                }
                window.clearTimeout(timeout);
                if (edgeSpeechRequest !== controller || requestId !== speechSequence) return;
                stage = 'reprodução';
                if (audioReady) {
                    await audioReady;
                    if (edgeSpeechRequest !== controller || requestId !== speechSequence) return;
                    if (speechAudioContext.state !== 'running') throw new Error('Áudio aguardando ativação');
                    const buffer = await speechAudioContext.decodeAudioData(await blob.arrayBuffer());
                    if (edgeSpeechRequest !== controller || requestId !== speechSequence) return;
                    const source = speechAudioContext.createBufferSource();
                    source.buffer = buffer;
                    source.connect(speechAudioContext.destination);
                    activeEdgeSource = source;
                    source.onended = () => {
                        source.disconnect();
                        if (activeEdgeSource === source) activeEdgeSource = null;
                    };
                    source.start();
                } else {
                    // Compatibilidade com navegadores sem Web Audio.
                    activeEdgeObjectUrl = URL.createObjectURL(blob);
                    const audio = new Audio(activeEdgeObjectUrl);
                    activeEdgeAudio = audio;
                    audio.addEventListener('ended', () => {
                        if (activeEdgeAudio === audio) {
                            activeEdgeAudio = null;
                            if (activeEdgeObjectUrl) URL.revokeObjectURL(activeEdgeObjectUrl);
                            activeEdgeObjectUrl = null;
                        }
                    }, { once: true });
                    await audio.play();
                }
                if (requestId !== speechSequence) return;
                edgeVoiceStatus('Francisca Neural · reproduzindo');
            } catch (error) {
                if (edgeSpeechRequest !== controller || requestId !== speechSequence) return;
                const timedOut = controller.signal.aborted && controller.signal.reason === 'timeout';
                const detail = timedOut ? 'tempo esgotado (8 s)' :
                    error?.message?.startsWith('HTTP ') ? error.message :
                    stage === 'reprodução' ? 'erro ao reproduzir áudio' :
                    'falha de rede ou permissão do navegador';
                console.warn('Francisca Neural:', detail, { stage, error });
                edgeVoiceStatus(`Francisca Neural indisponível: ${detail}. Usando voz do dispositivo.`, true);
                speakWithBrowser(phrase, preview);
            } finally {
                window.clearTimeout(timeout);
                if (edgeSpeechRequest === controller) edgeSpeechRequest = null;
            }
        }

        function speakWithBrowser(phrase, preview = false) {
            if (!speechSynthesisEnabled) { alert('Seu navegador não suporta síntese de voz'); return; }
            const synthesis = window.speechSynthesis;
            synthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(phrase);
            const selectedVoice = getSelectedVoice() || getBestVoice();
            if (!selectedVoice) {
                edgeVoiceStatus('Nenhuma voz local disponível. Confira as vozes instaladas no aparelho e tente novamente.', true);
                return;
            }
            utterance.lang = selectedVoice?.lang || 'pt-BR';
            if (selectedVoice) utterance.voice = selectedVoice;
            // Ritmo um pouco mais calmo e entonação acolhedora para palavras e frases curtas.
            const configuredRate = Number.isFinite(voiceRate) ? voiceRate : 0.92;
            const configuredPitch = Number.isFinite(voicePitch) ? voicePitch : 1.0;
            utterance.rate = preview ? Math.max(0.86, Math.min(configuredRate, 0.98)) : Math.max(0.78, Math.min(configuredRate, 1.12));
            utterance.pitch = Math.max(0.85, Math.min(configuredPitch, 1.15));
            utterance.volume = 1;
            activeBrowserUtterance = utterance;
            utterance.onend = () => {
                if (activeBrowserUtterance === utterance) activeBrowserUtterance = null;
            };
            utterance.onerror = (event) => {
                if (activeBrowserUtterance !== utterance) return;
                activeBrowserUtterance = null;
                if (event.error !== 'canceled' && event.error !== 'interrupted') {
                    edgeVoiceStatus('Não foi possível iniciar a voz do aparelho. Toque novamente para tentar.', true);
                }
            };
            synthesis.resume();
            synthesis.speak(utterance);
        }

        function speakText(text, preview = false) {
            const phrase = String(text || '').trim();
            if (!phrase) return;
            document.dispatchEvent(new Event('bia:speech-starting'));
            if (!preview) document.dispatchEvent(new CustomEvent('bia:communication-activated', {detail:{text:phrase}}));
            if (onlineVoiceEnabled && (!guardianUnlocked || !SecurityService.isUnlocked())) endOnlineVoice();
            if (voiceSelect.value === 'edge-francisca' && onlineVoiceEnabled && voiceSelect.dataset.localOnly !== 'true') {
                speakWithEdgeTTS(phrase, preview);
                return;
            }
            stopCurrentSpeech();
            speakWithBrowser(phrase, preview);
        }

        function clearMessage() {
            document.dispatchEvent(new Event('bia:composition-reset'));
            if (selectedSymbols.length === 0) return;
            selectedSymbols = [];
            updateFeedback();
            updateSuggestions();
            renderPredictivePhrases();
            vibrateFeedback(5);
            playErrorSound();
        }

        // A lista em memória serve à interface. Cada operação lê a versão persistida.
        function storedHistory() {
            const items = JSON.parse(localStorage.getItem('symbolHistory') ?? '[]');
            if (!Array.isArray(items) || items.some(item => !Array.isArray(item?.symbols))) {
                throw new Error('Histórico inválido');
            }
            return items;
        }

        function displayHistory(items) {
            history = items;
            updateHistory();
            if (statsSection.classList.contains('active')) renderStatistics();
        }

        function refreshHistory() {
            try {
                const items = storedHistory();
                if (JSON.stringify(items) !== JSON.stringify(history)) displayHistory(items);
            } catch {
                showToast('Não foi possível ler o histórico deste aparelho.');
            }
        }
        window.addEventListener('storage', event => {
            if (event.key === 'symbolHistory' || event.key === null) refreshHistory();
        });
        window.addEventListener('pageshow', refreshHistory);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) refreshHistory();
        });

        // A validação e a escrita dentro do bloqueio são síncronas.
        function withHistoryLock(write) {
            if (navigator.locks?.request) return navigator.locks.request('jornadaBia:history', write);
            // Em navegadores sem Web Locks, uma transação exclusiva ordena as abas.
            // O banco fica vazio. As mensagens continuam apenas no armazenamento local.
            return new Promise((resolve, reject) => {
                const open = indexedDB.open('jornadaBia-history-lock', 1);
                open.onupgradeneeded = () => open.result.createObjectStore('mutex');
                open.onerror = () => reject(open.error);
                open.onsuccess = () => {
                    const db = open.result;
                    const tx = db.transaction('mutex', 'readwrite');
                    tx.onabort = () => reject(tx.error);
                    tx.objectStore('mutex').get('lock').onsuccess = () => {
                        try { resolve(write()); } catch (err) { reject(err); }
                    };
                    db.close();
                };
            });
        }

        let savingMessage = false;
        async function saveMessage() {
            if (savingMessage) return;
            if (selectedSymbols.length === 0) { 
                playErrorSound();
                alert('Adicione símbolos antes de salvar'); 
                return; 
            }
            const generated = phraseGenerator.generatePhrase(selectedSymbols);
            const text = generated?.text || selectedSymbols.map(s => s.label).join(' ');
            const emojis = selectedSymbols.map(s => s.emoji).join(' ');
            const entry = {
                id: Date.now(),
                text: text,
                emojis: emojis,
                // O PNG existe uma vez em symbolsData; não duplicá-lo em cada mensagem.
                symbols: selectedSymbols.map(({pictogram,...symbol})=>symbol),
                timestamp: new Date().toLocaleString('pt-BR')
            };
            const draft = selectedSymbols.slice();
            savingMessage = true;
            try {
                await withHistoryLock(() => {
                    if (!syncDeletions() || draft.length !== selectedSymbols.length ||
                        draft.some((symbol, i) => symbol !== selectedSymbols[i])) return;
                    const latest = storedHistory();
                    while (latest.some(item => item.id === entry.id)) entry.id++;
                    const next = [entry, ...latest.slice(0, 49)];
                    if (!StorageService.setItem('symbolHistory', JSON.stringify(next))) {
                        showToast('Não foi possível salvar. A frase continua aqui. Confira o espaço disponível e tente novamente.');
                        return;
                    }
                    displayHistory(next);
                    clearMessage();
                    vibrateFeedback(15);
                    playSuccessSound();
                });
            } catch {
                showToast('Não foi possível atualizar o histórico. Confira o armazenamento do aparelho.');
            } finally {
                savingMessage = false;
            }
        }

        function updateHistory() {
            const renderHistory = (targetList) => {
                if (history.length === 0) {
                    targetList.innerHTML = `<p class="history-empty" role="listitem">Nenhuma mensagem salva ainda</p>`;
                    return;
                }
                targetList.innerHTML = history.map(item => `
                    <div class="history-item" data-id="${escapeHtml(item.id)}" role="listitem" tabindex="0" aria-label="Mensagem: ${escapeHtml(item.text)}">
                        <span class="history-text">${escapeHtml(item.emojis)} ${escapeHtml(item.text)}</span>
                        <span class="history-time">${escapeHtml(item.timestamp)}</span>
                    </div>
                `).join('');
                targetList.querySelectorAll('.history-item').forEach(item => {
                    item.addEventListener('click', () => {
                        const id = parseInt(item.dataset.id);
                        const entry = history.find(h => h.id === id);
                        if (entry) {
                            selectedSymbols = entry.symbols.map(symbol=>({...symbol,pictogram:symbolsData.find(current=>current.id===symbol.id&&current.label===symbol.label)?.pictogram||symbol.pictogram}));
                            updateFeedback();
                            updateSuggestions();
                            speakMessage();
                            showPage('home');
                        }
                    });
                    item.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            const id = parseInt(item.dataset.id);
                            const entry = history.find(h => h.id === id);
                            if (entry) {
                                selectedSymbols = entry.symbols.map(symbol=>({...symbol,pictogram:symbolsData.find(current=>current.id===symbol.id&&current.label===symbol.label)?.pictogram||symbol.pictogram}));
                                updateFeedback();
                                updateSuggestions();
                                speakMessage();
                                showPage('home');
                            }
                        }
                    });
                });
            };
            renderHistory(historyList);
            renderHistory(historyList2);
            document.getElementById('totalMessages').textContent = history.length;
        }

        function filterCategory(category) {
            currentCategory = category;
            renderCategories();
            renderSymbols();
            showPage('home');
            vibrateFeedback(8);
        }

        const PAGE_MAP = Object.freeze({
            'home': 'page-home',
            'word-goals': 'page-word-goals',
            'my-communication': 'page-my-communication',
            'cards': 'page-my-communication',
            'routine': 'page-routine',
            'activities': 'page-activities',
            'assistant': 'page-assistant',
            'emotions': 'page-emotions',
            'edit-symbols': 'page-edit-symbols',
            'history': 'page-history',
            'guardians': 'page-guardians',
            'sensory-crisis': 'page-sensory-crisis',
            'settings': 'page-settings',
            'about': 'page-about'
        });

        function showPage(page) {
            setFabOpen(false);
            let requestedPage = page==='cards'?'my-communication':page;

            // Nunca deixe a interface sem uma página ativa por causa de um
            // data-page inválido ou de uma chamada antiga.
            if (!PAGE_MAP[requestedPage]) {
                requestedPage = 'home';
            }

            // Configurações e Modo Calmo permanecem acessíveis. Dados pessoais
            // e gerenciamento só aparecem após desbloqueio administrativo.
            if (requestedPage === 'edit-symbols' && !guardianUnlocked) {
                showToast('🔐 Desbloqueie a administração nas Configurações');
                requestedPage = 'settings';
            }

            currentPage = requestedPage;
            sensoryModeActive = requestedPage === 'sensory-crisis';
            document.body.classList.toggle('sensory-mode-active', sensoryModeActive);
            if (sensoryModeActive) stopFeedback();
            // Cada destino deve abrir no início, nunca abaixo do conteúdo anterior.
            window.scrollTo(0, 0);
            document.body.classList.toggle('sakura-on-home', requestedPage === 'home');
            document.querySelectorAll('.nav-item').forEach(n => {
                n.classList.toggle('active', n.dataset.page === requestedPage);
            });
            document.querySelectorAll('.page-section').forEach(section => {
                section.classList.remove('active');
            });

            const target = document.getElementById(PAGE_MAP[requestedPage]);
            if (target) {
                target.classList.add('active');
                // Ao mudar de tela, leve o foco para o conteúdo novo.
                // Sem isso, o leitor de tela pode permanecer no botão anterior.
                target.setAttribute('tabindex', '-1');
                const title = target.querySelector('h2, h1, h3');
                target.setAttribute('aria-label', title ? title.textContent.trim() : 'Conteúdo da Jornada de Bia');
                target.focus({ preventScroll: true });
                document.dispatchEvent(new CustomEvent('bia:pagechange', {detail: {page: requestedPage}}));
                if(requestedPage==='assistant')contextBrain.render();
            } else {
                // Proteção adicional caso o HTML e o mapa de páginas saiam de sincronia.
                currentPage = 'home';
                document.querySelector('[data-page="home"]')?.classList.add('active');
                document.getElementById('page-home')?.classList.add('active');
            }
        }

        // ============================================
        // FUNÇÕES DOS RESPONSÁVEIS
        // ============================================

        function renderGuardians() {
            const container = document.getElementById('guardiansList');
            const count = document.getElementById('guardianCount');
            count.textContent = `${guardians.length} responsável${guardians.length !== 1 ? 'es' : ''}`;
            if (guardians.length === 0) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 40px 20px; color: var(--text-light);">
                        <div style="font-size: 4rem; margin-bottom: 16px;">👨‍👩‍👧</div>
                        <p style="font-size: 1.1rem; font-weight: 800; color: var(--text);">Nenhum responsável cadastrado</p>
                        <p style="font-size: 0.9rem; margin-top: 4px; font-weight: 600;">Clique em "Adicionar Responsável" para começar</p>
                        <p style="font-size: 0.8rem; margin-top: 8px; color: var(--text); font-weight: 600;">💡 Adicione os contatos para usar o WhatsApp</p>
                    </div>
                `;
                updateFabOptions();
                return;
            }
            container.innerHTML = guardians.map(g => `
                <div class="guardian-card" data-id="${escapeHtml(g.id)}">
                    <div class="guardian-info">
                        <div class="name">
                            ${escapeHtml(g.name)}
                            ${g.isPrimary ? '<span class="primary-badge">⭐ Principal</span>' : ''}
                        </div>
                        <div class="phone">📞 ${escapeHtml(g.phone)}</div>
                    </div>
                    <div class="guardian-actions">
                        <button class="whatsapp-btn" title="WhatsApp" aria-label="Enviar WhatsApp para ${escapeHtml(g.name)}">💬</button>
                        <button class="call-btn" title="Ligar" aria-label="Ligar para ${escapeHtml(g.name)}">📞</button>
                        <button class="primary-btn" title="Marcar como principal" aria-label="Marcar ${escapeHtml(g.name)} como principal">⭐</button>
                        <button class="edit-btn" title="Editar" aria-label="Editar ${escapeHtml(g.name)}">✏️</button>
                        <button class="delete-btn" title="Excluir" aria-label="Excluir ${escapeHtml(g.name)}">🗑️</button>
                    </div>
                </div>
            `).join('');
            container.querySelectorAll('.guardian-card').forEach((card, index) => {
                const g = guardians[index];
                card.querySelector('.whatsapp-btn').addEventListener('click', () => contactGuardian(g.id, 'whatsapp'));
                card.querySelector('.call-btn').addEventListener('click', () => contactGuardian(g.id, 'call'));
                card.querySelector('.primary-btn').addEventListener('click', () => togglePrimary(g.id));
                card.querySelector('.edit-btn').addEventListener('click', () => openEditGuardian(g.id));
                card.querySelector('.delete-btn').addEventListener('click', () => deleteGuardian(g.id));
            });
            updateFabOptions();
        }

        function openAddGuardian() {
            if (!requireAdminAccess()) return;
            editingGuardianId = null;
            document.getElementById('modalTitle').textContent = '➕ Adicionar Responsável';
            document.getElementById('modalSubtitle').textContent = 'Preencha os dados do novo responsável';
            document.getElementById('guardianName').value = '';
            document.getElementById('guardianPhone').value = '';
            document.getElementById('guardianPrimary').checked = false;
            document.getElementById('guardianError').textContent = '';
            document.getElementById('guardianModal').classList.add('active');
        }

        function openEditGuardian(id) {
            if (!requireAdminAccess()) return;
            const guardian = guardians.find(g => g.id === id);
            if (!guardian) return;
            editingGuardianId = id;
            document.getElementById('modalTitle').textContent = '✏️ Editar Responsável';
            document.getElementById('modalSubtitle').textContent = 'Atualize os dados do responsável';
            document.getElementById('guardianName').value = guardian.name || '';
            document.getElementById('guardianPhone').value = guardian.phone || '';
            document.getElementById('guardianPrimary').checked = guardian.isPrimary || false;
            document.getElementById('guardianError').textContent = '';
            document.getElementById('guardianModal').classList.add('active');
        }

        function closeGuardianModal() {
            document.getElementById('guardianModal').classList.remove('active');
            editingGuardianId = null;
        }

        function saveGuardian() {
            if (!requireAdminAccess()) return;
            const name = document.getElementById('guardianName').value.trim();
            const phone = document.getElementById('guardianPhone').value.trim();
            const isPrimary = document.getElementById('guardianPrimary').checked;
            document.getElementById('guardianError').textContent = '';
            if (!name) {
                playErrorSound();
                showToast('⚠️ Por favor, informe o nome do responsável');
                document.getElementById('guardianName').focus();
                return;
            }
            if (!contactNumber(phone)) {
                document.getElementById('guardianError').textContent = 'Confira o telefone com DDD. Para outro país, comece com + e o código do país.';
                document.getElementById('guardianPhone').focus();
                return;
            }
            const editing = editingGuardianId != null;
            const next = guardians.map(g => isPrimary ? {...g, isPrimary:false} : g);
            const fields = {name, phone, isPrimary};
            if (editing) {
                const index = next.findIndex(g => g.id === editingGuardianId);
                if (index < 0) return showToast('Responsável não encontrado.');
                next[index] = {...next[index], ...fields};
            } else {
                next.push({id:uniqueGuardianId(new Set(next.map(g => g.id))), ...fields});
            }
            if (!persistGuardians(next)) return;
            closeGuardianModal();
            playSuccessSound();
            showToast(editing ? 'Responsável atualizado!' : 'Responsável adicionado!');
        }

        function persistGuardians(next) {
            if (!allowReplacement('guardians')) return false;
            next = next.map(BackupService.minimalContact);
            if (!StorageService.setItem('guardians', JSON.stringify(next))) {
                const message = 'Não foi possível salvar. Verifique o espaço e as permissões do navegador e tente de novo.';
                document.getElementById('guardianError').textContent = message;
                showToast(message);
                return false;
            }
            guardians = next;
            refreshOldDataPanel();
            renderGuardians();
            return true;
        }

        function deleteGuardian(id) {
            if (!requireAdminAccess()) return;
            const guardian = guardians.find(g => g.id === id);
            if (!guardian) return;
            if (!confirm(`Tem certeza que deseja excluir ${guardian.name}?`)) return;
            if (!persistGuardians(guardians.filter(g => g.id !== id))) return;
            playErrorSound();
            showToast('🗑️ Responsável removido');
        }

        function togglePrimary(id) {
            if (!requireAdminAccess()) return;
            const selected = guardians.find(g => g.id === id);
            if (!contactNumber(selected?.phone)) return showToast('Corrija o telefone antes de escolher o principal.');
            if (!persistGuardians(guardians.map(g => ({...g, isPrimary:g.id === id})))) return;
            playSuccessSound();
            showToast('⭐ Responsável principal atualizado!');
        }

        // ============================================
        // FUNÇÕES WHATSAPP
        // ============================================

        // Retorna os dígitos internacionais. O DDD 55 também é válido no Brasil.
        function contactNumber(phone) {
            const raw = String(phone ?? '').trim();
            if (!/^\+?[\d().\s-]+$/.test(raw)) return '';
            let digits = raw.replace(/\D/g, '');
            if (raw.startsWith('+') && !digits.startsWith('55')) {
                return /^[1-9]\d{7,14}$/.test(digits) ? digits : '';
            }
            if (!raw.startsWith('+')) digits = digits.replace(/^0/, '');
            if (digits.length >= 12 || raw.startsWith('+')) {
                if (!digits.startsWith('55')) return '';
                digits = digits.slice(2);
            }
            const ddd = /^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])$/;
            if (!ddd.test(digits.slice(0,2)) || !/^(?:[2-5]\d{7}|9\d{8})$/.test(digits.slice(2))) return '';
            return '55' + digits;
        }

        function whatsappLink(number, message) {
            return 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
        }

        function openWhatsApp(phone, message = '') {
            const number = contactNumber(phone);
            if (!number) {
                showToast('Confira o telefone do responsável com DDD.');
                return false;
            }
            window.open(whatsappLink(number, message), '_blank', 'noopener,noreferrer');
            return true;
        }

        function contactGuardian(id, method) {
            const guardian = guardians.find(g => g.id === parseInt(id));
            if (!guardian) {
                playErrorSound();
                showToast('⚠️ Responsável não encontrado');
                return;
            }
            let message = '🌻∞ Mensagem da Jornada de Bia:\n\n';
            if (selectedSymbols.length > 0) {
                const symbolsText = selectedSymbols.map(s => `${s.emoji} ${s.label}`).join('\n');
                message += symbolsText;
            } else {
                message += 'Olá! Estou usando o Jornada de Bia para me comunicar.';
            }
            if (method === 'whatsapp') {
                if (openWhatsApp(guardian.phone, message)) closeContactModal();
            } else if (method === 'call') {
                const number = contactNumber(guardian.phone);
                if (!number) return showToast('Confira o telefone do responsável com DDD.');
                window.location.href = 'tel:+' + number;
                closeContactModal();
            }
        }

        function openContactModal() {
            if (guardians.length === 0) {
                playErrorSound();
                showToast('⚠️ Nenhum responsável cadastrado. Adicione na aba "Responsáveis"');
                return;
            }
            contactList.innerHTML = guardians.map(g => `
                <div class="contact-option">
                    <div class="contact-info">
                        <div class="name">${escapeHtml(g.name)}${g.isPrimary ? '<span class="emergency-badge">⭐ Principal</span>' : ''}</div>
                        <div class="phone-display">📞 ${escapeHtml(g.phone)}</div>
                    </div>
                    <button class="contact-action whatsapp-action" title="WhatsApp" aria-label="Enviar WhatsApp para ${escapeHtml(g.name)}">💬</button>
                    <button class="contact-action phone-action" title="Ligar" aria-label="Ligar para ${escapeHtml(g.name)}">📞</button>
                </div>
            `).join('');
            contactList.querySelectorAll('.contact-option').forEach((row, index) => {
                const g = guardians[index];
                row.querySelector('.whatsapp-action').addEventListener('click', () => contactGuardian(g.id, 'whatsapp'));
                row.querySelector('.phone-action').addEventListener('click', () => contactGuardian(g.id, 'call'));
            });
            contactModal.classList.add('active');
        }

        function closeContactModal() {
            contactModal.classList.remove('active');
        }

        function sendQuickMessageToSelected(message) {
            const primary = guardians.find(g => g.isPrimary) || guardians[0];
            if (!primary) {
                playErrorSound();
                showToast('⚠️ Nenhum responsável cadastrado');
                return;
            }
            const fullMessage = `🌻∞ Mensagem da Jornada de Bia:\n\n${message}`;
            playClickSound();
            if (openWhatsApp(primary.phone, fullMessage)) closeContactModal();
        }

        // ============================================
        // FUNÇÕES FAB
        // ============================================

        function setFabOpen(open) {
            fabMain.classList.toggle('active', open);
            fabOptions.classList.toggle('active', open);
            fabMain.setAttribute('aria-expanded', String(open));
        }

        function toggleFab() {
            setFabOpen(!fabOptions.classList.contains('active'));
            vibrateFeedback(8);
        }

        function updateFabOptions() {
            if (guardians.length === 0) {
                quickContactFab.style.display = 'flex';
                fabOptions.innerHTML = `
                    <button class="fab-option emergency" aria-label="Cadastrar ou ver responsáveis">
                        ➕
                        <span class="tooltip">Cadastrar responsável</span>
                    </button>
                `;
                fabOptions.querySelector('.emergency').addEventListener('click', openContactModal);
                return;
            }
            quickContactFab.style.display = 'flex';
            const primary = guardians.find(g => g.isPrimary) || guardians[0];
            const others = guardians.filter(g => g.id !== primary.id).slice(0, 2);
            const contacts = [primary, ...others];
            fabOptions.innerHTML = contacts.map(g => `
                <button class="fab-option whatsapp" aria-label="Enviar WhatsApp para ${escapeHtml(g.name)}">
                    💬
                    <span class="tooltip">${escapeHtml(g.name)}</span>
                </button>
            `).join('') + `
                <button class="fab-option emergency" aria-label="Ver todos os contatos">
                    🆘
                    <span class="tooltip">Ver todos</span>
                </button>
            `;
            fabOptions.querySelectorAll('.whatsapp').forEach((button, index) => {
                button.addEventListener('click', () => contactGuardian(contacts[index].id, 'whatsapp'));
            });
            fabOptions.querySelector('.emergency').addEventListener('click', openContactModal);
        }

        // ============================================
        // FUNÇÕES DE ESTATÍSTICAS
        // ============================================

        function showStatistics() {
            // O estado visual é controlado pela classe .active, não pelo estilo inline.
            // Isso evita que o primeiro clique considere a seção visível quando o style está vazio.
            const isVisible = statsSection.classList.contains('active');
            statsSection.classList.toggle('active', !isVisible);
            statsSection.style.display = isVisible ? 'none' : 'block';
            statsBtn.setAttribute('aria-expanded', String(!isVisible));
            if (!isVisible) {
                renderStatistics();
                statsSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
                vibrateFeedback(8);
            }
        }

        function renderStatistics() {
            const uniqueSymbols = new Set(history.flatMap(h => h.symbols.map(s => s.id)));
            const avgLength = history.reduce((acc, h) => acc + h.symbols.length, 0) / (history.length || 1);
            document.getElementById('statsGrid').innerHTML = `
                <div class="stat-item"><span class="stat-value">${history.length}</span><span class="stat-label">Mensagens</span></div>
                <div class="stat-item"><span class="stat-value">${uniqueSymbols.size}</span><span class="stat-label">Símbolos usados</span></div>
                <div class="stat-item"><span class="stat-value">${avgLength.toFixed(1)}</span><span class="stat-label">Média por msg</span></div>
                <div class="stat-item"><span class="stat-value ai-stat">${predictor.getPatternsCount()}</span><span class="stat-label">🧠 Padrões IA</span></div>
            `;
        }

        async function clearHistory() {
            if (!requireAdminAccess()) return;
            try {
                const before = localStorage.getItem('symbolHistory');
                if (!before || before === '[]') return refreshHistory();
                if (!confirm('Tem certeza que deseja limpar todo o histórico?')) return;
                await withHistoryLock(() => {
                    if (!requireAdminAccess()) return;
                    if (before !== localStorage.getItem('symbolHistory')) {
                        refreshHistory();
                        showToast('O histórico mudou em outra aba. Confira as mensagens antes de apagar.');
                        return;
                    }
                    if (!StorageService.setItem('symbolHistory', '[]')) {
                        showToast('Não foi possível apagar o histórico. Tente novamente.');
                        return;
                    }
                    edgeAudioCache.clear();
                    displayHistory([]);
                    showToast('🗑️ Histórico limpo');
                });
            } catch {
                showToast('Não foi possível apagar o histórico. Confira o armazenamento do aparelho.');
            }
        }

        function clearAllData() {
            if (!requireAdminAccess()) return;
            if (!confirm('Apagar todos os dados locais da Jornada de Bia neste navegador?')) return;
            if (!confirm('Isso apaga dados de saúde, histórico, símbolos, responsáveis, preferências e aprendizado local. Os backups baixados e as cópias compartilhadas não são apagados. Confirmar?')) return;
            // Apaga somente dados pertencentes à Jornada de Bia; preserva outras aplicações
            // que compartilhem a mesma origem. Também encerra a sessão de responsáveis.
            withHealthLock(() => withHistoryLock(clearConfirmedData))
                .catch(() => showToast('Não foi possível concluir a exclusão. Confira o armazenamento do aparelho.'));
        }

        function clearConfirmedData() {
            if (!requireAdminAccess()) return;
            const localCleared = StorageService.clear() &&
                StorageService.setItem('resetVersion', deletionVersion());
            // Encerra também o estado de segurança em memória (timer/modo responsável).
            try { window.JornadaBiaSecurity?.lock?.(); } catch (e) { /* falha será refletida pela limpeza de sessão */ }
            const sessionCleared = StorageService.clearSession();
            if (!localCleared || !sessionCleared) {
                showToast('⚠️ Não foi possível limpar todos os dados. Verifique as permissões do navegador.');
                return;
            }
            // Recarrega para esvaziar também estados em memória de rotina, emoções e avaliação.
            location.reload();
        }

        // ============================================
        // FUNÇÕES DE EDIÇÃO DE SÍMBOLOS
        // ============================================

        function showSymbolModal(opener) {
            if (symbolModal.open) return;
            symbolModalOpener = opener;
            document.getElementById('symbolModalStatus').textContent = '';
            symbolModal.classList.add('active');
            symbolModal.showModal();
            document.getElementById('symbolModalTitle').focus({preventScroll: true});
        }

        function openAddSymbol(opener = document.activeElement) {
            if (!requireAdminAccess()) return;
            editingSymbolId = null;
            window.JBArasaac?.reset();
            document.getElementById('symbolModalTitle').textContent = '➕ Adicionar Símbolo';
            document.getElementById('symbolModalSubtitle').textContent = 'Preencha os dados do novo símbolo';
            document.getElementById('symbolEmoji').value = '';
            setEmojiPickerOpen(false);
            document.getElementById('symbolLabel').value = '';
            document.getElementById('symbolCategory').value = 'comer';
            showSymbolModal(opener);
        }

        function openEditSymbol(id, opener = document.activeElement) {
            if (!requireAdminAccess()) return;
            const symbol = symbolsData.find(s => s.id === id);
            if (!symbol) return;
            editingSymbolId = id;
            window.JBArasaac?.reset(symbol.pictogram);
            document.getElementById('symbolModalTitle').textContent = '✏️ Editar Símbolo';
            document.getElementById('symbolModalSubtitle').textContent = 'Atualize os dados do símbolo';
            document.getElementById('symbolEmoji').value = symbol.emoji || '';
            setEmojiPickerOpen(false);
            document.getElementById('symbolLabel').value = symbol.label || '';
            document.getElementById('symbolCategory').value = symbol.category || 'comer';
            showSymbolModal(opener);
        }

        function closeSymbolModal() {
            if (!symbolModal.open) return;
            const opener = symbolModalOpener;
            const editId = editingSymbolId;
            symbolModalOpener = null;
            editingSymbolId = null;
            setEmojiPickerOpen(false);
            symbolModal.classList.remove('active');
            symbolModal.close();

            // Salvar pode recriar o botão de edição ou mover o cartão de categoria.
            const replacement = editId && Array.from(document.querySelectorAll('[data-edit-symbol-id]'))
                .find(button => button.dataset.editSymbolId === editId);
            const target = [opener, replacement, addSymbolBtn].find(
                element => element?.isConnected && !element.disabled && element.getClientRects().length,
            );
            (target || document.getElementById('mainContent')).focus({preventScroll: true});
        }

        function saveSymbol() {
            if (!requireAdminAccess()) return;
            const status = document.getElementById('symbolModalStatus');
            if(window.JBArasaac?.isPreparing()){status.textContent = 'Aguarde a imagem terminar de carregar.';return;}
            const pictogram=window.JBArasaac?.getSelected()||null;
            const emoji = document.getElementById('symbolEmoji').value.trim()||(pictogram?'🖼️':'');
            const label = document.getElementById('symbolLabel').value.trim();
            const category = document.getElementById('symbolCategory').value;
            if (!emoji) {
                playErrorSound();
                status.textContent = 'Por favor, informe o emoji.';
                document.getElementById('symbolEmoji').focus();
                return;
            }
            if (!label) {
                playErrorSound();
                status.textContent = 'Por favor, informe o nome do símbolo.';
                document.getElementById('symbolLabel').focus();
                return;
            }
            const targetCategoryCount = symbolsData.filter(s => s.category === category && s.id !== editingSymbolId).length;
            if (targetCategoryCount >= 15) {
                playErrorSound();
                status.textContent = 'A categoria já tem 15 cartões. Remova um cartão ou escolha outra categoria.';
                document.getElementById('symbolCategory').focus();
                return;
            }
            const next=symbolsData.map(item=>({...item}));
            if(editingSymbolId){const index=next.findIndex(s=>s.id===editingSymbolId);if(index<0)return;next[index]={...next[index],emoji,label,category,pictogram};}
            else{const newId='symbol_'+crypto.randomUUID();next.push({id:newId,emoji,label,category,pictogram,custom:true});}
            if(!StorageService.setItem('symbolsData',JSON.stringify(next))){status.textContent = 'Não foi possível salvar o símbolo. A imagem e os campos foram mantidos para tentar novamente.';return;}
            symbolsData=next;playSuccessSound();showToast('✅ Símbolo salvo neste aparelho.');
            predictor.cleanOrphanReferences();
            renderSymbols();
            renderCategories();
            closeSymbolModal();
        }

        function deleteSymbol(id) {
            if (!requireAdminAccess()) return;
            const symbol = symbolsData.find(s => s.id === id);
            if (!symbol) return;
            if (!confirm(`Tem certeza que deseja excluir o símbolo "${symbol.label}"?`)) return;
            const next = symbolsData.filter(s => s.id !== id);
            if (!StorageService.setItem('symbolsData', JSON.stringify(next))) {
                showToast('Não foi possível excluir o símbolo. O cartão foi mantido.');
                return;
            }
            symbolsData = next;
            predictor.cleanOrphanReferences();
            renderSymbols();
            renderCategories();
            playErrorSound();
            showToast('🗑️ Símbolo removido');
        }

        // ============================================
        // FUNÇÕES DE TOAST
        // ============================================

        function showToast(message) {
            const oldToast = document.querySelector('.toast-message');
            if (oldToast) oldToast.remove();
            const toast = document.createElement('div');
            toast.className = 'toast-message';
            toast.textContent = message;
            document.body.appendChild(toast);
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.3s ease';
                setTimeout(() => toast.remove(), 300);
            }, 3000);
        }

        // ============================================
        // EXPORTA FUNÇÕES PARA O WINDOW (onclick)
        // ============================================




        window.contactGuardian = contactGuardian;
        window.sendQuickMessageToSelected = sendQuickMessageToSelected;
        window.closeContactModal = closeContactModal;
        window.openEditSymbol = openEditSymbol;
        window.deleteSymbol = deleteSymbol;
        window.filterCategory = filterCategory;
        window.togglePrimary = togglePrimary;

        // ============================================
        // EVENT LISTENERS
        // ============================================
        
        document.getElementById('showAllCategories').addEventListener('click', () => {
            filterCategory('all');
            vibrateFeedback(8);
        });
        document.getElementById('showAllCategories').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                filterCategory('all');
                vibrateFeedback(8);
            }
        });

        toggleSymbolsView.addEventListener('click', () => {
            showAllSymbols = !showAllSymbols;
            renderSymbols();
            vibrateFeedback(8);
        });
        toggleSymbolsView.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                showAllSymbols = !showAllSymbols;
                renderSymbols();
                vibrateFeedback(8);
            }
        });

        clearBtn.addEventListener('click', clearMessage);
        speakBtn.addEventListener('click', speakNaturalMessage);
        saveBtn.addEventListener('click', saveMessage);
        statsBtn.addEventListener('click', showStatistics);
        clearHistoryBtn.addEventListener('click', clearHistory);
        clearHistoryBtn2.addEventListener('click', clearHistory);
        themeToggle.addEventListener('click', toggleTheme);
        whatsappContactBtn.addEventListener('click', openContactModal);

        suggestionsToggle.addEventListener('click', () => {
            const list = suggestionsList;
            const arrow = suggestionsToggle.querySelector('.suggestions-arrow');
            const isCollapsed = list.classList.toggle('collapsed');
            arrow.classList.toggle('collapsed', isCollapsed);
            vibrateFeedback(5);
        });
        suggestionsToggle.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const list = suggestionsList;
                const arrow = suggestionsToggle.querySelector('.suggestions-arrow');
                const isCollapsed = list.classList.toggle('collapsed');
                arrow.classList.toggle('collapsed', isCollapsed);
                vibrateFeedback(5);
            }
        });

        document.querySelectorAll('.integrated-modules [data-page], .sakura-home-support [data-page], .sakura-home-link[data-page], .support-links [data-page], .integrated-placeholder [data-page], .bia-feature > button[data-page]').forEach(btn => btn.addEventListener('click', () => showPage(btn.dataset.page)));
        navItems.forEach(btn => {
            btn.addEventListener('click', () => {
                showPage(btn.dataset.page);
                vibrateFeedback(8);
            });
        });

        addGuardianBtn.addEventListener('click', openAddGuardian);
        document.getElementById('modalCancel').addEventListener('click', closeGuardianModal);
        document.getElementById('modalSave').addEventListener('click', saveGuardian);
        addSymbolBtn.addEventListener('click', event => openAddSymbol(event.currentTarget));
        document.getElementById('homeCreateSymbolBtn')?.addEventListener('click', event => openAddSymbol(event.currentTarget));
        symbolModalCancel.addEventListener('click', closeSymbolModal);
        symbolModalSave.addEventListener('click', saveSymbol);

        // Seletor visual de emojis: funciona em celular, tablet e computador.
        const symbolEmojiInput = document.getElementById('symbolEmoji');
        const emojiPickerToggle = document.getElementById('emojiPickerToggle');
        const symbolEmojiPicker = document.getElementById('symbolEmojiPicker');
        const symbolEmojiGrid = document.getElementById('symbolEmojiGrid');
        function setEmojiPickerOpen(open) {
            symbolEmojiPicker.hidden = !open;
            symbolEmojiInput.setAttribute('aria-expanded', String(open));
            emojiPickerToggle.setAttribute('aria-expanded', String(open));
        }
        symbolEmojiInput.addEventListener('focus', () => { symbolEmojiInput.setAttribute('aria-expanded', String(!symbolEmojiPicker.hidden)); });
        emojiPickerToggle.addEventListener('click', () => setEmojiPickerOpen(symbolEmojiPicker.hidden));
        // Biblioteca ampliada de apoio. No Android, o campo editável também permite abrir
        // o teclado nativo e usar a coleção completa de emojis instalada no aparelho.
        const expandedEmojiSet = [
            '😀','😃','😄','😁','😆','😅','🤣','🙂','🙃','😉','😍','😘','😗','😙','😚','😋','😛','😜','🤪','😎','🤓','🧐','🤔','🤗','🤭','🤫','😐','😑','😶','🙄','😏','😣','😥','😮','🤐','😯','😪','😫','🥱','😴','😌','😔','😕','🙁','☹️','😲','😟','😖','😞','😤','😭','😦','😧','🥺','😬','😰','😱','😳','🥵','🥶','😵','🤯','🤠','🥳','😇','🤧','🤮','🤢','🤕','😷','👋','🤚','🖐️','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','✍️','💅','💪','🦾','🦿','🦵','🦶','👂','🦻','👃','🧠','🫀','🫁','🦷','🦴','👀','👁️','👅','👄','👶','🧒','👦','👧','🧑','👨','👩','🧓','👴','👵','🙍','🙎','🙅','🙆','💁','🙋','🧏','🙇','🤦','🤷','👮','🕵️','💂','🥷','👷','🤴','👸','👳','👲','🧕','🤵','👰','🤰','🫃','🫄','🤱','👼','🎅','🤶','🦸','🦹','🧙','🧚','🧛','🧜','🧝','🧞','🧟','💆','💇','🚶','🧍','🧎','🏃','💃','🕺','🕴️','👯','🧖','🧗','🤺','🏇','⛷️','🏂','🏌️','🏄','🚣','🏊','⛹️','🏋️','🚴','🚵','🤸','🤼','🤽','🤾','🤹','🧘','🛀','🛌','🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐻‍❄️','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐒','🐔','🐧','🐦','🐤','🦆','🦅','🦉','🦇','🐺','🐗','🐴','🦄','🐝','🪱','🐛','🦋','🐌','🐞','🐜','🪰','🪲','🪳','🦟','🦗','🕷️','🦂','🐢','🐍','🦎','🦖','🦕','🐙','🦑','🦐','🦞','🦀','🐡','🐠','🐟','🐬','🐳','🐋','🦈','🐊','🐅','🐆','🦓','🦍','🦧','🦣','🐘','🦛','🦏','🐪','🐫','🦒','🦘','🦬','🐃','🐂','🐄','🐎','🐖','🐏','🐑','🦙','🐐','🦌','🐕','🦮','🐕‍🦺','🐩','🐈','🐈‍⬛','🪽','🐓','🦃','🦤','🦚','🦜','🦢','🦩','🕊️','🐇','🦝','🦨','🦡','🦫','🦦','🦥','🐁','🐀','🐿️','🦔','🌵','🎄','🌲','🌳','🌴','🪹','🪺','🌱','🌿','☘️','🍀','🎍','🪴','🎋','🍃','🍂','🍁','🍄','🌾','💐','🌷','🌹','🥀','🪻','🌼','🌸','🪷','🌺','🌞','🌝','🌛','🌜','🌚','🌕','🌖','🌗','🌘','🌑','🌒','🌓','🌔','🌙','🌎','🌍','🌏','🪐','💫','⭐','🌟','✨','⚡','🔥','💥','☄️','☀️','🌤️','⛅','🌥️','☁️','🌦️','🌈','🌩️','🌪️','🌫️','🌊','💧','💦','☔','❄️','☃️','⛄','🌬️','🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍈','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🍆','🥑','🥦','🥬','🥒','🌶️','🫑','🌽','🥕','🫒','🧄','🧅','🥔','🍠','🫘','🥐','🥯','🍞','🥖','🥨','🧀','🥚','🍳','🧈','🥞','🧇','🥓','🥩','🍗','🍖','🌭','🍔','🍟','🍕','🫓','🥪','🥙','🧆','🌮','🌯','🫔','🥗','🥘','🫕','🥫','🍝','🍜','🍲','🍛','🍣','🍱','🥟','🦪','🍤','🍙','🍚','🍘','🍥','🥠','🥮','🍢','🍡','🍧','🍨','🍦','🥧','🧁','🍰','🎂','🍮','🍭','🍬','🍫','🍿','🍩','🍪','🌰','🥜','🫘','🍯','🥛','🍼','☕','🫖','🍵','🧃','🥤','🧋','🫙','🍶','🍺','🍻','🥂','🍷','🥃','🍸','🍹','🧉','🧊','🥢','🍽️','🍴','🥄','🔪','🫙','🏺','⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱','🪀','🏓','🏸','🏒','🏑','🥍','🏏','🪃','🥅','⛳','🪁','🏹','🎣','🤿','🥊','🥋','🎽','🛹','🛼','🛷','⛸️','🥌','🎿','🧩','🎯','🪁','🎮','🕹️','🎲','♟️','🧸','🪆','🪅','🪩','🪄','🎨','🖌️','🖍️','🧵','🪡','🧶','🪢','👓','🕶️','🥽','🥼','🦺','👔','👕','👖','🧣','🧤','🧥','🧦','👗','👘','🥻','🩱','🩲','🩳','👙','👚','🪭','👛','👜','👝','🎒','🩴','👞','👟','🥾','🥿','👠','👡','🩰','👢','👑','👒','🎩','🎓','🧢','🪖','⛑️','📿','💄','💍','💎','🔇','🔈','🔉','🔊','📢','📣','📯','🔔','🔕','🎼','🎵','🎶','🎤','🎧','📻','🎷','🪗','🎸','🎹','🎺','🎻','🪕','🥁','🪘','📱','📲','☎️','📞','📟','📠','🔋','🪫','🔌','💻','🖥️','🖨️','⌨️','🖱️','🖲️','💽','💾','💿','📀','🧮','🎥','🎞️','📽️','🎬','📺','📷','📸','📹','📼','🔍','🔎','🕯️','💡','🔦','🏮','🪔','📔','📕','📖','📗','📘','📙','📚','📓','📒','📃','📜','📄','📰','🗞️','📑','🔖','🏷️','💰','🪙','💴','💵','💶','💷','💸','💳','🧾','✉️','📧','📨','📩','📤','📥','📦','📫','📪','📬','📭','📮','🗳️','✏️','✒️','🖋️','🖊️','🖌️','🖍️','📝','💼','📁','📂','🗂️','📅','📆','🗒️','📇','📈','📉','📊','📌','📍','📎','🖇️','📏','📐','✂️','🗃️','🗄️','🗑️','🔒','🔓','🔑','🗝️','🔨','🪓','⛏️','⚒️','🛠️','🗡️','⚔️','💣','🪃','🏹','🛡️','🔧','🪛','🔩','⚙️','🗜️','⚖️','🦯','🔗','⛓️','🪝','🧰','🧲','🪜','🧪','🧫','🧬','🔬','🔭','📡','💉','🩸','💊','🩹','🩺','🚪','🛏️','🛋️','🪑','🚽','🪠','🚿','🛁','🪤','🪒','🧴','🧷','🧹','🧺','🧻','🪣','🧼','🫧','🪥','🧽','🧯','🛒','🚗','🚕','🚙','🚌','🚎','🏎️','🚓','🚑','🚒','🚐','🛻','🚚','🚛','🚜','🛵','🏍️','🛺','🚲','🛴','🛹','🛼','🚏','🛣️','🛤️','🛢️','⛽','🛞','🚨','🚥','🚦','🛑','🚧','⚓','🛟','⛵','🛶','🚤','🛳️','⛴️','🛥️','🚢','✈️','🛩️','🛫','🛬','🪂','💺','🚁','🚟','🚠','🚡','🛰️','🚀','🛸','🛎️','🧳','⌛','⏳','⌚','⏰','⏱️','🕰️','🕛','🕧','🕐','🕜','🕑','🕝','🕒','🕞','🕓','🕟','🕔','🕠','🕕','🕡','🕖','🕢','🕗','🕣','🕘','🕤','🕙','🕥','🕚','🕦','🌍','🌎','🌏','🌐','🗺️','🧭','🏔️','⛰️','🌋','🗻','🏕️','🏖️','🏜️','🏝️','🏞️','🏟️','🏛️','🏗️','🧱','🪨','🪵','🛖','🏘️','🏚️','🏠','🏡','🏢','🏣','🏤','🏥','🏦','🏨','🏩','🏪','🏫','🏬','🏭','🏯','🏰','💒','🗼','🗽','⛪','🕌','🛕','🕍','⛩️','🕋','⛲','⛺','🌁','🌃','🏙️','🌄','🌅','🌆','🌇','🌉','🎠','🛝','🎡','🎢','💈','🎪','🧳','🎁','🎀','🎊','🎉','🎈','🎏','🎐','🪄','🎎','🏮','🎑','🧧','🎃','🎄','🎆','🎇','🧨','✨','🎍','🎋','🎗️','🎟️','🎫','🎖️','🏆','🥇','🥈','🥉','⚽','🏅','🎯','🎳','🎮','🎰','🧸','🪅','🎭','🖼️','🎨','🧵','🧶','❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','☮️','✝️','☪️','🕉️','☸️','✡️','🔯','🕎','☯️','☦️','🛐','⛎','♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓','🆘','❌','⭕','🚫','💯','💢','♨️','🚷','🚯','🚳','🚱','🔞','📵','🚭','❗','❕','❓','❔','‼️','⁉️','🔅','🔆','〽️','⚠️','🚸','🔱','⚜️','🔰','♻️','✅','☑️','✔️','❎','➕','➖','➗','✖️','🟰','💲','💱','™️','©️','®️','🔚','🔙','🔛','🔝','🔜','〰️','➰','➿','🔟','🔢','▶️','⏸️','⏹️','⏺️','⏭️','⏮️','⏩','⏪','🔀','🔁','🔂','🔼','🔽','⬆️','⬇️','⬅️','➡️','↗️','↘️','↙️','↖️','↕️','↔️','🔄','🔃','🎵','🎶','🌸','♾️'
        ];
        const existingEmoji = new Set(Array.from(symbolEmojiGrid.querySelectorAll('[data-emoji]'), button => button.dataset.emoji));
        expandedEmojiSet.forEach(emoji => {
            if (existingEmoji.has(emoji)) return;
            const option = document.createElement('button');
            option.type = 'button';
            option.className = 'emoji-option';
            option.dataset.emoji = emoji;
            option.textContent = emoji;
            option.setAttribute('aria-label', `Selecionar emoji ${emoji}`);
            symbolEmojiGrid.appendChild(option);
            existingEmoji.add(emoji);
        });
        symbolEmojiGrid.addEventListener('click', (event) => {
            const option = event.target.closest('[data-emoji]');
            if (!option) return;
            window.JBArasaac?.reset();
            symbolEmojiInput.value = option.dataset.emoji;
            symbolEmojiInput.dispatchEvent(new Event('input', { bubbles: true }));
            setEmojiPickerOpen(false);
            emojiPickerToggle.focus();
            playClickSound();
        });

        const voiceConsentDialog = document.getElementById('onlineVoiceConsentDialog');
        const voiceConsentCheck = document.getElementById('onlineVoiceConsentCheck');
        const voiceConsentActivate = document.getElementById('onlineVoiceActivate');
        let voiceConsentRevision = null;

        function closeOnlineVoiceConsent() {
            voiceConsentRevision = null;
            if (voiceConsentDialog?.open) voiceConsentDialog.close();
            if (voiceConsentCheck) voiceConsentCheck.checked = false;
            if (voiceConsentActivate) voiceConsentActivate.disabled = true;
        }

        function openOnlineVoiceConsent() {
            loadVoices();
            if (voiceSelect.dataset.localOnly === 'true' || !requireAdminAccess() ||
                !voiceConsentDialog?.showModal || !voiceConsentCheck || !voiceConsentActivate ||
                voiceConsentDialog.open) return;
            voiceConsentRevision = guardianAccessRevision;
            voiceConsentCheck.checked = false;
            voiceConsentActivate.disabled = true;
            const testNotice = document.getElementById('onlineVoiceTestNotice');
            if (testNotice) testNotice.hidden = document.documentElement.dataset.releaseProduction === 'true';
            try { voiceConsentDialog.showModal(); }
            catch { closeOnlineVoiceConsent(); }
        }

        voiceConsentCheck?.addEventListener('change', () => {
            voiceConsentActivate.disabled = !voiceConsentCheck.checked;
        });
        document.getElementById('onlineVoiceCancel')?.addEventListener('click', closeOnlineVoiceConsent);
        voiceConsentDialog?.addEventListener('cancel', event => {
            event.preventDefault();
            closeOnlineVoiceConsent();
        });
        document.getElementById('onlineVoiceConsentForm')?.addEventListener('submit', event => {
            event.preventDefault();
            if (!voiceConsentDialog.open || !voiceConsentCheck.checked ||
                voiceSelect.dataset.localOnly === 'true' ||
                !requireAdminAccess() || voiceConsentRevision !== guardianAccessRevision) {
                closeOnlineVoiceConsent();
                return;
            }
            closeOnlineVoiceConsent();
            onlineVoiceEnabled = true;
            voiceSelect.value = 'edge-francisca';
            currentVoice = 'edge-francisca';
            updateVoiceQuality();
            previewVoice();
            playClickSound();
        });

        voiceSelect.addEventListener('change', () => {
            const selected = voiceSelect.value;
            if (selected === 'edge-francisca') {
                openOnlineVoiceConsent();
                return;
            }
            endOnlineVoice();
            voiceSelect.value = selected;
            StorageService.setItem('selectedVoice', selected);
            currentVoice = selected;
            updateVoiceQuality();
            previewVoice();
            playClickSound();
        });

        voiceRateInput.addEventListener('input', updateVoiceSettings);
        voicePitchInput.addEventListener('input', updateVoiceSettings);

        const staticControls = {'open-sensory':openSensoryCrisis,'close-sensory':closeSensoryCrisis,
            'call-sensory':callSensoryResponsible,'close-contact':closeContactModal};
        document.querySelectorAll('[data-bia-control]').forEach(button => {
            const action = staticControls[button.dataset.biaControl];
            if (typeof action === 'function') button.addEventListener('click', action);
        });
        document.querySelectorAll('[data-bia-sensory-text]').forEach(button =>
            button.addEventListener('click', () => speakSensory(button.dataset.biaSensoryText)));
        document.querySelectorAll('[data-bia-quick-message]').forEach(button =>
            button.addEventListener('click', () => sendQuickMessageToSelected(button.dataset.biaQuickMessage)));

        autoSpeakToggle.addEventListener('change', () => {
            autoSpeak = autoSpeakToggle.checked;
            StorageService.setItem('autoSpeak', autoSpeak);
            playClickSound();
        });

        darkModeToggle?.addEventListener('change', applyThemeFromSettings);
        // O seletor antigo foi substituído pelos botões de paleta Sakura.
        colorThemeSelect?.addEventListener('change', applyThemeFromSettings);
        clearAllDataBtn.addEventListener('click', clearAllData);

        document.getElementById('guardianModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeGuardianModal();
        });

        symbolModal.addEventListener('cancel', event => {
            event.preventDefault();
            closeSymbolModal();
        });
        symbolModal.addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeSymbolModal();
        });

        contactModal.addEventListener('click', (e) => {
            if (e.target === e.currentTarget) closeContactModal();
        });

        document.addEventListener('keydown', (e) => {
            const dialogs = [
                [document.getElementById('guardianModal'), closeGuardianModal],
                [contactModal, closeContactModal],
                [symbolModal, closeSymbolModal],
            ];
            const activeDialogs = dialogs.filter(([dialog]) => dialog?.classList.contains('active'));
            if (activeDialogs.length) {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    activeDialogs.forEach(([, close]) => close());
                }
                return;
            }
            if (e.defaultPrevented || e.isComposing) return;
            if (e.key === 'Escape') {
                if (document.querySelector('dialog[open]')) return;
                if (fabOptions.classList.contains('active')) {
                    e.preventDefault();
                    setFabOpen(false);
                    fabMain.focus({preventScroll: true});
                    return;
                }
                clearMessage();
            }
            if (e.key === 'Enter' && e.ctrlKey) speakMessage();
            if (e.key === 's' && e.ctrlKey) { 
                e.preventDefault(); 
                saveMessage(); 
            }
        });

        fabMain.addEventListener('click', toggleFab);

        // Modais médicos

        // ============================================
        // INSTALAÇÃO PWA — convite suspenso nesta etapa do projeto.
        // Mantém o manifesto e o funcionamento offline. A instalação manual
        // pelo navegador continua possível, sem convite automático do app.
        // ============================================
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
        });

        // ============================================
        // SERVICE WORKER
        // ============================================
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('sw.js')
                    .then(() => console.log('✅ ServiceWorker registrado'))
                    .catch(err => console.log('❌ Erro:', err));
            });
        }

        // ============================================
        // V14: PERFIL, INTENÇÕES, SOS E BACKUP
        // ============================================
        const intentCards = {
            quero: [
                ['agua', 'Quero água.', 'Beber água'], [2746, 'Quero ouvir música.', 'Ouvir música'], ['brincar', 'Quero brincar.', 'Brincar'],
                ['🍎', 'Quero comer.'], ['🏠', 'Quero ir para casa.'], ['➕', 'Quero mais.'],
                ['❌', 'Não quero.']
            ],
            preciso: [
                [7171, 'Preciso de ajuda.', 'Ajuda'], ['banheiro', 'Preciso ir ao banheiro.', 'Ir ao banheiro'], [36109, 'Preciso de uma pausa.', 'Uma pausa'],
                ['❤️', 'Quero meu responsável.'], ['🤕', 'Estou com dor.'],
                ['🌙', 'Preciso de um lugar tranquilo.'], ['🚪', 'Preciso sair daqui.']
            ],
            sentindo: [
                [9907, 'Estou feliz.', 'Feliz'], [35545, 'Estou triste.', 'Triste'], [35537, 'Estou cansado.', 'Cansado'],
                ['😡', 'Estou bravo.'], ['😨', 'Estou com medo.'], ['🤕', 'Estou com dor.']
            ]
        };
        const intentButtons = [...document.querySelectorAll('#intentCategories [data-intent]')];
        const intentPanel = document.getElementById('intentExpansion');
        const intentSuggestions = document.getElementById('intentSuggestions');
        const intentPhrase = document.getElementById('intentPhrase');
        const intentPhrasePicture = document.getElementById('intentPhrasePicture');
        const intentAdditionalCards = document.getElementById('intentAdditionalCards');
        const intentMore = document.getElementById('intentMoreBtn');
        const intentClear = document.getElementById('intentClearBtn');
        const intentSpeak = document.getElementById('intentSpeakBtn');
        let activeIntentButton = null;
        let activeIntentCard = null;

        function setIntentPhrase(card) {
            activeIntentCard?.setAttribute('aria-pressed', 'false');
            activeIntentCard = card;
            activeIntentCard?.setAttribute('aria-pressed', 'true');
            intentPhrase.textContent = card?.dataset.phrase || 'Toque em um cartão.';
            if (intentPhrasePicture) {
                intentPhrasePicture.replaceChildren(...(card ? [card.firstElementChild.cloneNode(true)] : []));
                intentPhrasePicture.hidden = !card;
            }
            intentClear.disabled = !card;
            intentSpeak.disabled = !card;
            const correct = document.getElementById('intentCorrectBtn');
            if (correct) correct.disabled = !card;
        }

        function showAdditionalIntentCards(open) {
            intentAdditionalCards.hidden = !open;
            intentMore.setAttribute('aria-expanded', String(open));
            intentMore.textContent = open ? 'Mostrar menos cartões' : 'Mais cartões';
        }

        function renderIntentCards(button) {
            if (activeIntentButton === button && !intentPanel.hidden) return;
            activeIntentButton?.setAttribute('aria-expanded', 'false');
            activeIntentButton = button;
            button.setAttribute('aria-expanded', 'true');
            intentSuggestions.hidden=false;intentMore.hidden=false;
            intentSuggestions.setAttribute('aria-label', `Cartões da categoria ${button.textContent.trim()}`);
            const cards = intentCards[button.dataset.intent].map(([symbol, text, labelText]) => {
                const card = document.createElement('button');
                card.type = 'button';
                card.dataset.phrase = text;
                card.setAttribute('aria-pressed', 'false');
                const image = typeof symbol === 'number' ? `assets/arasaac/${symbol}.png`
                    : window.JBOriginalPictogram(defaultSymbols.find(card => card.id === symbol));
                const pictogram = document.createElement(image ? 'img' : 'span');
                pictogram.className = 'sakura-board-pictogram';
                if (image) {
                    pictogram.src = image;
                    pictogram.alt = '';
                } else {
                    pictogram.textContent = symbol;
                    pictogram.setAttribute('aria-hidden', 'true');
                }
                const label = document.createElement('span');
                label.textContent = labelText || text;
                card.append(pictogram, label);
                card.addEventListener('click', () => chooseIntentCard(card));
                return card;
            });
            if (intentAdditionalCards) {
                intentSuggestions.replaceChildren(...cards.slice(0, 3));
                intentAdditionalCards.replaceChildren(...cards.slice(3));
                showAdditionalIntentCards(false);
            } else {
                intentSuggestions.replaceChildren(...cards);
            }
            const matchingCard = !activeIntentCard?.matches('[data-board-help]')
                && cards.find(card => card.dataset.phrase === activeIntentCard?.dataset.phrase);
            if (matchingCard) setIntentPhrase(matchingCard);
            intentPanel.hidden = false;
        }

        function chooseIntentCard(card) {
            const text = card.dataset.phrase;
            setIntentPhrase(card);
            speakText(text);
            recordPhraseUse(text);
            predictor.recordPhrase(text);
            playClickSound();
            vibrateFeedback(10);
        }

        function collapseIntentExpansion(returnFocus=true) {
            intentPanel.hidden = true;
            activeIntentButton?.setAttribute('aria-expanded', 'false');
            if(returnFocus)(activeIntentButton||activeIntentCard)?.focus();
            activeIntentButton=null;showAdditionalIntentCards(false);
            setIntentPhrase(null);
        }

        function recordPhraseUse(text){
            if(window.BiaMemory?.blocked())return;
            const key='phraseUsage'; const data=readStored(key,{}); const count=data[text]; Object.defineProperty(data,text,{value:Math.min((Number.isSafeInteger(count)&&count>=0?count:0)+1,Number.MAX_SAFE_INTEGER),enumerable:true,writable:true,configurable:true}); if(StorageService.setItem(key,JSON.stringify(data))!==false)document.dispatchEvent(new CustomEvent('bia:phrase-usage-changed'));
        }
        function communicatePersonalPhrase(text) {
            const phrase=String(text||'').trim();
            if(!phrase)return;
            speakText(phrase);
            if(window.JornadaRFEvaluationUI?.consume(phrase))return;
            // O registro acompanha a escolha explícita; não depende de a voz terminar.
            try { recordPhraseUse(phrase); } catch(e) { /* A fala continua disponível. */ }
            try { contextBrain.learn(phrase,{standalone:true}); contextBrain.render(); } catch(e) { /* Falha de aprendizado não impede comunicação. */ }
        }
        function speakNaturalMessage(){
            if(!selectedSymbols.length)return;
            speakMessage();
        }
        function emergencyHelp() {
            const dialog = document.getElementById('helpDialog');
            const list = document.getElementById('helpContacts');
            const status = document.getElementById('helpStatus');
            const message = 'Preciso de ajuda agora. Por favor, venha me ajudar.';
            list.replaceChildren();
            const contacts = guardians.filter(g => contactNumber(g?.phone))
                .sort((a,b) => Number(!!b.isPrimary) - Number(!!a.isPrimary));
            status.textContent = contacts.length
                ? 'Escolha como pedir ajuda. No WhatsApp, toque em Enviar. Se ninguém responder, tente ligar ou escolha outra pessoa.'
                : 'Sem telefone válido. Mostre esta tela a alguém por perto. Peça a um adulto para conferir os responsáveis em Apoio.';
            if (contacts.length && navigator.onLine === false) {
                status.textContent = 'Sem internet. Tente ligar ou mostre esta tela a alguém por perto.';
            }
            for (const contact of contacts) {
                const number = contactNumber(contact.phone);
                const title = document.createElement('strong');
                title.textContent = contact.name + (contact.isPrimary ? ' • Principal' : '');
                list.append(title);
                for (const [label, url] of [['Ligar', 'tel:+' + number], ['WhatsApp', whatsappLink(number, '🆘 ' + message)]]) {
                    const link = document.createElement('a');
                    link.href = url;
                    link.textContent = label;
                    link.setAttribute('aria-label', label + ' • ' + contact.name);
                    if (label === 'WhatsApp') {
                        link.target = '_blank';
                        link.rel = 'noopener noreferrer';
                    }
                    link.onclick = () => {
                        status.textContent = label === 'Ligar'
                            ? 'Confirme a ligação no telefone. Se não conseguir, peça ajuda a alguém por perto.'
                            : 'Confirme o envio no WhatsApp. Se não abrir ou ficar sem internet, tente ligar.';
                    };
                    list.append(link);
                }
            }
            const repeat = document.getElementById('helpRepeat');
            repeat.onclick = () => speakText(message, true);
            if (!dialog.open) dialog.showModal();
            playErrorSound();
            repeat.click();
            vibrateFeedback([80,60,120,60,180]);
        }
        function rateAI(kind){
            if(BiaMemory.blocked())return showToast('O aprendizado está pausado.');
            aiFeedback=readStored('aiFeedback',{like:0,dislike:0});
            const key=contextBrain.displayKey;
            if(!key||key!==contextBrain.voteKey(contextBrain.lastPrediction)){
                contextBrain.render();
                return showToast('A sugestão mudou. Confira antes de avaliar.');
            }
            const time=Date.now();
            const votes=BiaLearning.recent({...aiFeedback.votes,[key]:{like:kind==='like',time,lastUsed:time}},200);
            const next={...aiFeedback,votes,[kind]:(Number(aiFeedback[kind])||0)+1};
            if(!StorageService.setItem('aiFeedback',JSON.stringify(next)))return showToast('Não foi possível salvar a avaliação.');
            aiFeedback=next;
            contextBrain.render();
            predictor.updateStats();
            renderPredictivePhrases();
            renderMaybeSuggestions();
            showToast('Preferência atualizada para este contexto.');
        }
        function collectBackupData() {
            return {
                    symbolsData, guardians, history: storedHistory(), favoriteIds,
                    symbolUsage:readStored('symbolUsage',{}), aiFeedback:readStored('aiFeedback',{like:0,dislike:0}),
                    voiceRate, voicePitch, autoSpeak, theme: StorageService.getItem('theme'),
                    predictorData: JSON.parse(StorageService.getItem('predictorData') || '{\"sequences\":[],\"frequency\":{}}'),
                    predictivePhraseData: JSON.parse(StorageService.getItem('predictivePhraseData') || '{}'),
                    phraseUsage: JSON.parse(StorageService.getItem('phraseUsage') || '{}'),
                    myCommunicationData: JSON.parse(StorageService.getItem('myCommunicationData') || '{"phrases":[],"categories":["Geral","Necessidades","Alimentação","Rotina","Sentimentos","Pessoas","Atividades"],"favoriteSymbols":[]}'),
                    contextBrainData: JSON.parse(StorageService.getItem('contextBrainData') || '{}'),
                    environmentContext: StorageService.getItem('environmentContext') || 'auto',
                    moduleData: JornadaModuleData.snapshot(localStorage)
                };
        }
        function checkBackupHistory(snapshot) {
            if (JSON.stringify(snapshot.history) !== JSON.stringify(storedHistory())) {
                const err = new Error('O histórico mudou durante o backup. Tente novamente para incluir as mensagens atuais.');
                err.code = 'HISTORY_CHANGED';
                throw err;
            }
            return true;
        }

        // Compartilhamento opcional de arquivos protegidos.
        // O segundo toque fornece a ativação exigida pela Web Share API após a criptografia.
        function setupBackupShare(){
            const dialog=document.getElementById('backupShare');
            const form=document.getElementById('prepareShare');
            const kind=document.getElementById('shareKind');
            const password=document.getElementById('sharePassword');
            const notice=document.getElementById('shareNotice');
            const actions=document.getElementById('shareActions');
            const send=document.getElementById('sendBackup');
            const download=document.getElementById('downloadPrepared');
            const fallback='Baixe o arquivo e use a opção de upload do Drive ou de outro aplicativo.';
            let file=null, revision=0, generation=0;

            function reset(){
                generation++;
                file=null;
                form.reset();
                password.value='';
                form.hidden=false;
                actions.hidden=true;
                send.disabled=download.disabled=false;
                notice.textContent='';
                if(dialog.open)dialog.close();
            }
            function active(id){
                return id===generation && dialog.open && revision===guardianAccessRevision &&
                    guardianUnlocked && SecurityService.isUnlocked() && syncDeletions();
            }
            function scope(){
                document.getElementById('shareScope').textContent=kind.value==='learning'
                    ? 'Apenas frequências aproximadas e exercícios. Sem frases originais ou contatos.'
                    : 'A cópia completa inclui contatos, mensagens e frases pessoais. Mantenha o acesso restrito.';
            }
            document.getElementById('openBackupShare').addEventListener('click',()=>{
                if(!requireAdminAccess())return;
                reset();
                revision=guardianAccessRevision;
                scope();
                dialog.showModal();
            });
            kind.addEventListener('change',scope);
            document.getElementById('dismissShare').addEventListener('click',reset);
            dialog.addEventListener('close',()=>{if(!dialog.open)reset();});
            document.addEventListener('bia:admin-access-changed',()=>{if(dialog.open && !active(generation))reset();});
            window.addEventListener('pagehide',reset);

            form.addEventListener('submit',async event=>{
                event.preventDefault();
                if(form.hidden || !active(generation))return;
                const learningOnly=kind.value==='learning';
                if(!learningOnly && !confirm('Preparar uma cópia completa com mensagens, contatos e dados pessoais para salvar em um destino privado?'))return;
                const id=++generation;
                const secret=password.value;
                password.value='';
                form.hidden=true;
                notice.textContent='Protegendo o arquivo…';
                try{
                    const data=learningOnly?JornadaModuleData.learningSnapshot(localStorage,defaultSymbols):collectBackupData();
                    if(learningOnly && !Object.keys(data.model).length && !Object.keys(data.progress).length){
                        form.hidden=false;
                        notice.textContent='Não há padrões ou exercícios permitidos para transferir.';
                        return;
                    }
                    const prepared=await BackupService.export(data,{learningOnly,password:secret,prepareFile:true,
                        canDownload:()=>active(id) && (learningOnly||checkBackupHistory(data))});
                    if(!prepared||!active(id))return;
                    file=prepared;
                    let supported=false;
                    try{supported=!!navigator.share && navigator.canShare({files:[file]});}catch{}
                    send.hidden=!supported;
                    actions.hidden=false;
                    notice.textContent=(learningOnly?'Aprendizado protegido. ':'Backup completo privado. ')+
                        (supported?'Se o Drive não aparecer no menu, use Baixar arquivo.':fallback);
                    notice.focus();
                }catch{
                    if(active(id)){
                        form.hidden=false;
                        notice.textContent='Não foi possível preparar o arquivo. Confira os dados e tente novamente.';
                    }
                }
            });
            send.addEventListener('click',async()=>{
                const id=generation;
                if(!file||send.hidden||send.disabled||!active(id))return;
                send.disabled=download.disabled=true;
                try{
                    await navigator.share({files:[file]});
                    if(!active(id))return;
                    file=null;
                    actions.hidden=true;
                    notice.textContent='Confira no aplicativo escolhido se a cópia foi salva.';
                    notice.focus();
                }catch(error){
                    if(!active(id))return;
                    notice.textContent=error.name==='AbortError'?'Compartilhamento cancelado.':'Não foi possível compartilhar. '+fallback;
                    send.disabled=download.disabled=false;
                }
            });
            download.addEventListener('click',()=>{
                if(!file||download.disabled||!active(generation))return;
                const link=document.createElement('a');
                link.href=URL.createObjectURL(file);
                link.download=file.name;
                link.click();
                setTimeout(()=>URL.revokeObjectURL(link.href),30000);
                notice.textContent='Confira a pasta de downloads. Guarde a senha separadamente.';
            });
        }
        setupBackupShare();

        function requestBackupPassword(label,creating=true){
            const dialog=document.getElementById('backupPasswordDialog');
            if(dialog.open || !requireAdminAccess())return Promise.resolve(null);
            const field=document.getElementById('backupPasswordField');
            const form=document.getElementById('backupPasswordForm');
            document.getElementById('backupPasswordLabel').textContent=label;
            field.value='';
            field.minLength=creating?8:1;
            field.autocomplete=creating?'new-password':'current-password';
            return new Promise(resolve=>{
                const events=new AbortController();
                const options={signal:events.signal};
                function finish(value=null){
                    events.abort();
                    field.value='';
                    if(dialog.open)dialog.close();
                    resolve(value);
                }
                const cancel=()=>finish();
                form.addEventListener('submit',event=>{
                    event.preventDefault();
                    if(!guardianUnlocked||!SecurityService.isUnlocked())return cancel();
                    finish(field.value);
                },options);
                document.getElementById('backupPasswordCancel').addEventListener('click',cancel,options);
                dialog.addEventListener('cancel',cancel,options);
                dialog.addEventListener('close',()=>{if(!dialog.open)cancel();},options);
                document.addEventListener('bia:admin-access-changed',()=>{if(!guardianUnlocked)cancel();},options);
                window.addEventListener('pagehide',cancel,options);
                document.addEventListener('jornadaBia:sessionExpired',cancel,options);
                dialog.showModal();
            });
        }

        async function exportBackup(options = {}) {
            if (!requireAdminAccess()) return;
            const revision=guardianAccessRevision,canContinue=()=>syncDeletions()&&guardianUnlocked&&SecurityService.isUnlocked()&&revision===guardianAccessRevision;
            try {
                const password = await requestBackupPassword('Crie uma senha para proteger este backup (mínimo 8 caracteres):');
                if(password === null || !canContinue()) return;
                if(options.learningOnly){
                    const learning = JornadaModuleData.learningSnapshot(localStorage,defaultSymbols);
                    if(!Object.keys(learning.model).length && !Object.keys(learning.progress).length){
                        showToast('Não há padrões ou exercícios permitidos para transferir.');
                        return;
                    }
                    if(await BackupService.export(learning,{learningOnly:true,password,canDownload:canContinue})){
                        document.getElementById('backupLocalStatus').textContent='Arquivo de aprendizado gerado. Guarde a senha separadamente.';
                    }
                    return;
                }
                const payload = collectBackupData();
                const canDownload = () => canContinue() && (options.configurationOnly || checkBackupHistory(payload));
                if (!await BackupService.export(payload, {configurationOnly: !!options.configurationOnly, password, canDownload})) return;
                const backupStatus=document.getElementById('backupLocalStatus');if(backupStatus)backupStatus.textContent='Arquivo de backup gerado. Guarde a senha separadamente.';
                showToast(options.configurationOnly ? '⬇️ Backup de configuração exportado' : '⬇️ Backup completo exportado');
            } catch (err) {
                const message=['HISTORY_CHANGED','BACKUP_TOO_LARGE'].includes(err.code)?err.message:'Não foi possível gerar o backup. Confira os dados e a senha.';
                const status=document.getElementById('backupLocalStatus');
                if(status)status.textContent=message;
                showToast(message);
            }
        }

        async function importBackupFile(e){
            if (!requireAdminAccess()) return;
            const revision=guardianAccessRevision,canContinue=()=>syncDeletions()&&guardianUnlocked&&SecurityService.isUnlocked()&&revision===guardianAccessRevision;
            const file=e.target.files?.[0]; if(!file)return;
            try {
                const p=await BackupService.readAndValidate(file,()=>canContinue()
                    ? requestBackupPassword('Digite a senha deste backup',false) : null);
                if(!p||!canContinue())return;
                if(p.type==='learning'){
                    if(!confirm('Trazer os padrões e exercícios desta mesma pessoa? Apenas os itens sem progresso neste aparelho serão preenchidos.'))return;
                    const restored=await withHistoryLock(()=>{
                        if(!canContinue())return false;
                        const {values,progress}=JornadaModuleData.learningWrites(localStorage,defaultSymbols,p.data);
                        if(!Object.keys(values).length && !Object.keys(progress).length){
                            showToast('Não há progresso novo compatível para importar.');
                            return false;
                        }
                        StorageService.restoreBackup(values,progress);
                        return true;
                    });
                    if(restored)location.reload();
                    return;
                }
                const preImportPassword = await requestBackupPassword('A cópia de segurança inclui dados pessoais. Crie uma senha antes de importar (mínimo 8 caracteres):');
                if (!canContinue())return;
                if (preImportPassword === null) { showToast('Importação cancelada'); return; }
                if (preImportPassword.length < 8) { showToast('A senha deve ter pelo menos 8 caracteres'); return; }
                const snapshot = collectBackupData();
                const canRestore = () => canContinue() && checkBackupHistory(snapshot);
                if (!await BackupService.export(snapshot, {preImport:true, password:preImportPassword, canDownload:canRestore})) return;
                const d = p.data;
                if (!Array.isArray(d.symbolsData)) throw new Error('Backup inválido');
                const values = {symbolsData: JSON.stringify(d.symbolsData)};
                if (p.type !== 'configuration') {
                    if (!Array.isArray(d.guardians)) throw new Error('Backup inválido');
                    values.guardians = JSON.stringify(d.guardians);
                }
                // Saúde é exclusiva deste aparelho; backups antigos não a sobrescrevem.
                if (d.history) values.symbolHistory = JSON.stringify(Array.isArray(d.history) ? d.history.slice(0, 50) : []);
                if (d.favoriteIds) values.favoriteIds = JSON.stringify(Array.isArray(d.favoriteIds) ? d.favoriteIds : []);
                for (const key of ['symbolUsage', 'aiFeedback', 'predictorData',
                    'predictivePhraseData', 'phraseUsage', 'myCommunicationData', 'contextBrainData']) {
                    if (d[key]) values[key] = JSON.stringify(d[key]);
                }
                for (const [key, type] of Object.entries({
                    environmentContext: 'string', theme: 'string', voiceRate: 'number',
                    voicePitch: 'number', autoSpeak: 'boolean',
                })) {
                    if (typeof d[key] === type) values[key] = String(d[key]);
                }
                const restored = await withHistoryLock(() => {
                    if (!canRestore() || (values.guardians && !allowReplacement('guardians'))) return false;
                    StorageService.restoreBackup(values, p.type === 'configuration' ? undefined : d.moduleData);
                    return true;
                });
                if (!restored) return;
                const backupStatus=document.getElementById('backupLocalStatus');if(backupStatus)backupStatus.textContent='Backup restaurado. Reabrindo o aplicativo…';
                showToast('⬆️ Backup validado e importado. Recarregando...');
                setTimeout(()=>location.reload(),700);
            } catch (err) {
                console.error(err);
                const writeError = ['BACKUP_WRITE_FAILED', 'BACKUP_ROLLBACK_FAILED', 'BACKUP_TOO_LARGE', 'HISTORY_CHANGED'].includes(err.code);
                const message = writeError ? err.message : 'Não foi possível restaurar esse arquivo. Confira o backup e a senha.';
                const backupStatus = document.getElementById('backupLocalStatus');
                if (backupStatus) backupStatus.textContent = message;
                showToast(message);
            }
            finally { e.target.value=''; }
        }

        function renderQuickPhrases() {
            if (!quickPhrasesGrid) return;
            quickPhrasesGrid.innerHTML = QUICK_PHRASES.map(p => `<button class="quick-phrase-btn" type="button" data-phrase="${escapeHtml(p.text)}">${escapeHtml(p.text)}<small>Toque para falar</small></button>`).join('');
            quickPhrasesGrid.querySelectorAll('.quick-phrase-btn').forEach(btn => btn.addEventListener('click', () => {
                selectedSymbols = []; updateFeedback();
                speakText(btn.dataset.phrase);
                playClickSound();
            }));
        }

        function renderMostUsed() {
            const grid = document.getElementById('mostUsedGrid');
            if (!grid) return;
            const ranked = symbolsData
                .map(s => ({s, count: Number(symbolUsage[s.id] || 0)}))
                .filter(x => x.count > 0)
                .sort((a,b) => b.count - a.count)
                .slice(0, 8);
            grid.innerHTML = ranked.length ? ranked.map(x => `
                <button class="most-used-card" type="button" data-id="${escapeHtml(x.s.id)}" aria-label="Adicionar ${escapeHtml(x.s.label)}. Usado ${x.count} vezes">
                    <span class="emoji">${escapeHtml(x.s.emoji)}</span><span class="label">${escapeHtml(x.s.label)}</span><span class="usage-count">${x.count} uso${x.count===1?'':'s'}</span>
                </button>`).join('') : '<div style="grid-column:1/-1;color:var(--text-light);font-size:.85rem;font-weight:600;padding:10px 0;">Os símbolos mais usados aparecerão aqui conforme a Jornada de Bia for utilizada.</div>';
            grid.querySelectorAll('.most-used-card').forEach(btn => btn.addEventListener('click', () => {
                const sym = symbolsData.find(x => x.id === btn.dataset.id); if (sym) { playClickSound(); addSymbol(sym); }
            }));
        }



        function requireAdminAccess() {
            if (!syncDeletions()) return false;
            if (guardianUnlocked && SecurityService.isUnlocked()) return true;
            if (guardianUnlocked) setGuardianMode(false);
            showToast('🔐 Ação protegida: desbloqueie em Configurações');
            return false;
        }

        // Dados aposentados não entram no estado normal do app nem em novos backups.
        // Só o responsável pode consultar a cópia anterior e confirmar o descarte.
        const formerKeys = ['childProfile', 'medicalData', 'guardians'];
        function formerFields(key, raw) {
            if (raw === null) return false;
            if (key !== 'guardians') return true;
            try {
                const value = JSON.parse(raw);
                const allowed = ['id','name','phone','isPrimary'];
                return value.some(row =>
                    Object.keys(row).some(field => !allowed.includes(field)));
            } catch { return true; }
        }
        function allowReplacement(key) {
            return !formerFields(key, StorageService.getItem(key)) ||
                confirm('Salvar vai descartar os campos antigos deste cadastro. Para consultá-los antes, cancele e abra Apoio → Família e compartilhamento. Continuar?');
        }
        function refreshOldDataPanel() {
            const panel = document.getElementById('oldDataPanel');
            panel.hidden = !guardianUnlocked || !formerKeys.some(k => formerFields(k, StorageService.getItem(k)));
        }
        function closeOldData() {
            const dialog = document.getElementById('oldDataReview');
            if (dialog.open) dialog.close();
            document.getElementById('oldDataText').value = '';
            document.getElementById("oldDataStatus").textContent = "";
        }
        function formerRecords() {
            return Object.fromEntries(formerKeys.map(key => [key,localStorage.getItem(key)]));
        }
        document.getElementById('reviewOldData').addEventListener('click', () => {
            if (!requireAdminAccess()) return;
            const records = formerRecords();
            const labels = {childProfile:'Perfil', medicalData:'Saúde', guardians:'Contatos'};
            const text = document.getElementById('oldDataText');
            text.value = formerKeys.filter(k => formerFields(k, records[k])).map(k => {
                let value = records[k];
                try { value = JSON.stringify(JSON.parse(value), null, 2); } catch {}
                return labels[k] + '\n' + value;
            }).join('\n\n');
            document.getElementById('oldDataReview').showModal();
        });
        document.getElementById('oldDataReview').addEventListener('close', event => { if (!event.target.open) closeOldData(); });
        document.getElementById('removeOldData').addEventListener('click', async () => {
            if (!requireAdminAccess()) return;
            const before = formerRecords();
            if (!confirm('Remover definitivamente o perfil e a ficha de saúde antigos, incluindo nível de suporte e alergias, e os campos descontinuados dos contatos? Referências e telefones serão mantidos.')) return;
            try {
                await withHealthLock(() => {
                    if (!requireAdminAccess()) return;
                    if (JSON.stringify(before) !== JSON.stringify(formerRecords())) throw new Error();
                    const writes = {childProfile:null, medicalData:null};
                    if (formerFields('guardians',before.guardians)) {
                        const rows = JSON.parse(before.guardians);
                        if (!Array.isArray(rows) || rows.some(row => !row || typeof row !== 'object')) throw new Error();
                        writes.guardians = JSON.stringify(loadGuardians());
                    }
                    StorageService.restoreBackup(writes);
                    closeOldData();
                    refreshOldDataPanel();
                    showToast('Campos antigos removidos deste navegador.');
                });
            } catch {
                document.getElementById('oldDataStatus').textContent = 'Não foi possível concluir. Confira os dados e tente novamente.';
            }
        });
        window.addEventListener('storage', event => {
            if (event.key === null || formerKeys.includes(event.key)) {
                closeOldData();
                refreshOldDataPanel();
            }
        });
        document.addEventListener('visibilitychange', () => { if (document.hidden) closeOldData(); });

        function endOnlineVoice() {
            closeOnlineVoiceConsent();
            if (!onlineVoiceEnabled) return;
            onlineVoiceEnabled = false;
            stopCurrentSpeech();
            edgeAudioCache.clear();
            loadVoices();
            updateVoiceQuality();
            const notice = document.getElementById('biaVoiceNotice');
            if (notice) notice.hidden = true;
        }
        window.addEventListener('pagehide', endOnlineVoice);

        function setGuardianMode(unlocked) {
            if (!unlocked) endOnlineVoice();
            if(guardianUnlocked!==unlocked)guardianAccessRevision++;
            guardianUnlocked = unlocked;
            if (!unlocked) closeOldData();
            refreshOldDataPanel();
            SecurityService.setSessionUnlocked(unlocked);
            document.dispatchEvent(new Event("bia:memory-refresh"));
            if (guardianModeBtn) guardianModeBtn.textContent = unlocked ? '🔒 Bloquear' : '🔓 Desbloquear';
            const adminBtn = document.getElementById('settingsAdminUnlock');
            if (adminBtn) adminBtn.textContent = unlocked ? '🔒 Bloquear administração' : '🔐 Desbloquear administração';
            const status = document.getElementById('adminAccessStatus');
            if (status) status.textContent = unlocked ? '🔓 Administração desbloqueada' : '🔒 Administração bloqueada';
            document.querySelectorAll('.admin-protected').forEach(el => { el.hidden = !unlocked; });
            document.querySelectorAll('#page-edit-symbols input,#page-edit-symbols button.add-symbol-btn').forEach(el => el.disabled = !unlocked);
            if (!unlocked) closeSymbolModal();
            document.dispatchEvent(new CustomEvent('bia:admin-access-changed'));
        }
        // Ponte explícita para o módulo de expiração por inatividade.
        window.setGuardianMode = setGuardianMode;
        document.addEventListener('jornadaBia:sessionExpired', () => {
            if (currentPage === 'edit-symbols') showPage('settings');
            document.getElementById('guardianModal')?.classList.remove('active');
            closeSymbolModal();
            showToast('🔒 Acesso administrativo expirado');
        });

        async function toggleGuardianMode() {
            // Em arquivo local, armazenamento ou WebCrypto podem não estar disponíveis.
            // Nunca conceder acesso em caso de falha: informar o motivo ao responsável.
            if (!window.crypto?.subtle || !window.crypto?.getRandomValues) {
                window.alert('O desbloqueio por PIN exige um contexto seguro. Você abriu o aplicativo por arquivo local (file://). Abra pelo endereço http://localhost:8000 usando o iniciador incluído nesta versão, ou publique em HTTPS. Nenhuma proteção será desativada.');
                return;
            }
            try {
            if (guardianUnlocked) { setGuardianMode(false); showToast('🔒 Administração bloqueada'); return; }
            if (SecurityService.isLocked()) { showToast('⏳ Muitas tentativas. Aguarde alguns segundos.'); return; }
            if (SecurityService.isBiometricConfigured()) {
                try {
                    if (await SecurityService.verifyBiometric()) {
                        setGuardianMode(true); showToast('🔓 Administração desbloqueada por biometria'); return;
                    }
                } catch (error) {
                    // Cancelar a biometria não bloqueia o acesso por PIN.
                }
                showToast('Biometria não concluída. Você pode usar seu PIN.');
            }
            const existing = await SecurityService.hasPin();
            if (!existing) {
                const pin = await window.sakuraPinDialog('Crie um PIN de 4 dígitos para a administração');
                if (pin === null) return;
                if (!/^\d{4}$/.test(pin || '')) { showToast('⚠️ Use exatamente 4 dígitos'); return; }
                const confirmPin = await window.sakuraPinDialog('Confirme seu novo PIN');
                if (confirmPin === null) return;
                if (confirmPin !== pin) { showToast('❌ Os PINs não conferem'); return; }
                await SecurityService.setPin(pin);
            }
            const entered = await window.sakuraPinDialog('Digite o PIN da administração');
            if (entered === null) return;
            const result = await SecurityService.verifyPin(entered || '');
            if (result.ok) { setGuardianMode(true); showToast('🔓 Administração desbloqueada'); }
            else showToast(result.reason === 'locked' ? '⏳ Muitas tentativas. Aguarde.' : result.reason === 'missing' ? '⚠️ PIN não encontrado neste navegador. Verifique o perfil utilizado.' : `❌ PIN incorreto (${result.remaining} tentativa(s))`);
            } catch (error) {
                console.error('Falha ao desbloquear administração:', error);
                window.alert('Não foi possível verificar o PIN. Confira as permissões do navegador. Detalhes: ' + (error?.message || String(error))); 
            }
        }

        // O Jardim reutiliza o fluxo administrativo existente, sem outra senha ou sessão.
        let guardianUnlockRequest = null;
        window.requestGuardianUnlock = function () {
            if (SecurityService.isUnlocked()) return Promise.resolve(true);
            if (!guardianUnlockRequest) {
                guardianUnlockRequest = toggleGuardianMode()
                    .then(() => SecurityService.isUnlocked())
                    .finally(() => { guardianUnlockRequest = null; });
            }
            return guardianUnlockRequest;
        };

        // Links informativos externos e e-mail exigem desbloqueio; comunicação
        // com responsáveis (inclusive SOS) permanece disponível à criança.
        function guardInformationalLinks(event) {
            const link = event.target.closest?.('a[data-parental-link]');
            if (!link || (guardianUnlocked && SecurityService.isUnlocked())) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.type !== 'click') return;
            window.requestGuardianUnlock().then(unlocked => {
                if (unlocked) showToast('Link liberado. Toque novamente para abrir.');
            });
        }
        document.addEventListener('click', guardInformationalLinks, true);
        document.addEventListener('auxclick', guardInformationalLinks, true);
        document.addEventListener('contextmenu', guardInformationalLinks, true);


        // ============================================
        // V15: FLUXOS DE COMUNICAÇÃO E CONTEXTO
        // ============================================
        const HUB_OPTIONS={
            necessidade:[['💧','Quero água.'],['🍎','Quero comer.'],['🧸','Quero brincar.'],['❌','Não quero.'],['➕','Quero mais.'],['✅','Acabou.']],
            sentimento:[['😊','Estou feliz.'],['😢','Estou triste.'],['😡','Estou bravo.'],['😴','Estou cansado.'],['😨','Estou com medo.'],['❤️','Gosto de você.']],
            dor:[['🤕','Estou com dor.'],['🧠','Minha cabeça dói.'],['🫃','Minha barriga dói.'],['👂','Meu ouvido dói.'],['🦵','Minha perna dói.'],['🖐️','Meu braço dói.'],['🦷','Meu dente dói.'],['❓','Não sei onde dói.']],
            social:[['👋','Oi!'],['🙏','Obrigado!'],['❤️','Eu gosto de você.'],['🙋','Posso?'],['❓','O que é isso?'],['👋','Tchau!'],['🏠','Quero falar com minha família.'],['🧑‍🏫','Quero falar com meu responsável.']]
        };
        function openHub(hub){
            activeHub=hub; StorageService.setItem('activeHub',hub);
            document.querySelectorAll('.comm-btn').forEach(b=>b.classList.toggle('active',b.dataset.hub===hub));
            const panel=document.getElementById('adaptivePanel'), title=document.getElementById('adaptiveTitle'), choices=document.getElementById('adaptiveChoices');
            if(!panel||!choices)return; panel.hidden=false;
            const names={necessidade:'💙 O que você precisa?',sentimento:'❤️ Como você está?',dor:'🤕 Onde ou como dói?',social:'👋 O que você quer dizer?'};
            title.textContent=names[hub]||'Escolha uma opção';
            choices.className='adaptive-grid'+(hub==='dor'?' pain-grid':'');
            choices.innerHTML=(HUB_OPTIONS[hub]||[]).map((o,i)=>`<button class="adaptive-choice" type="button" data-choice="${i}" data-guided-label="${escapeHtml(o[1])}">${escapeHtml(o[0])} ${escapeHtml(o[1])}</button>`).join('');
            choices.querySelectorAll('.adaptive-choice').forEach(btn=>btn.addEventListener('click',()=>{
                const item=HUB_OPTIONS[hub][Number(btn.dataset.choice)];
                const text=item[1]; showAdaptivePhrase(text); playClickSound();
                vibrateFeedback(12);
            }));
        }
        function showAdaptivePhrase(text){
            const box=document.getElementById('phrasePreview'), out=document.getElementById('phrasePreviewText');
            if(!box||!out)return; out.textContent=text; box.hidden=false; box.dataset.phrase=text;
        }
        function speakAdaptivePhrase(){
            const box=document.getElementById('phrasePreview'); const text=box?.dataset?.phrase; if(text){speakText(text);recordPhraseUse(text);predictor.recordPhrase(text);contextBrain.learn(text);contextBrain.render();playSuccessSound();}
        }
        function getContextualPhrases(){
            const h=new Date().getHours();
            if(h>=6&&h<11)return ['Bom dia!','Quero tomar café.','Estou com sono.'];
            if(h>=11&&h<15)return ['Quero almoçar.','Quero água.','Estou com fome.'];
            if(h>=15&&h<19)return ['Quero brincar.','Quero um lanche.','Quero sair.'];
            return ['Quero jantar.','Estou cansado.','Quero ir para casa.'];
        }
        function renderContextualQuickPhrases(){
            const grid=document.getElementById('quickPhrasesGrid'); if(!grid)return;
            const base=getContextualPhrases();
            const usage=readStored('phraseUsage',{});
            const merged=[...base,...QUICK_PHRASES.map(x=>x.text)];
            const unique=[...new Set(merged)].sort((a,b)=>(usage[b]||0)-(usage[a]||0)).slice(0,8);
            grid.innerHTML=unique.map(t=>`<button class="quick-phrase-btn" type="button" data-phrase="${escapeHtml(t)}">${escapeHtml(t)}<small>Toque para falar</small></button>`).join('');
            grid.querySelectorAll('.quick-phrase-btn').forEach(btn=>btn.addEventListener('click',()=>{speakText(btn.dataset.phrase);playClickSound();recordPhraseUse(btn.dataset.phrase);}));
        }

        document.getElementById('clearMostUsed')?.addEventListener('click',()=>{ symbolUsage={}; StorageService.setItem('symbolUsage','{}'); renderMostUsed(); showToast('🔥 Destaques de uso limpos'); });
        document.getElementById('clearMostUsed')?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();document.getElementById('clearMostUsed').click();}});

        document.getElementById('resetLearningBtn')?.addEventListener('click',()=>{
            document.getElementById('learningScope').value='all';
            clearLearning();
        });

        // ============================================
        // V18: EVENTOS
        // ============================================
        if (intentButtons.length) {
            intentButtons.forEach(button => button.addEventListener('click', () => {
                selectedIntent = button.dataset.intent;
                StorageService.setItem('selectedIntent', selectedIntent);
                if(activeIntentButton===button&&!intentPanel.hidden&&!intentSuggestions.hidden)collapseIntentExpansion();else renderIntentCards(button);
            }));
            collapseIntentExpansion(false);
            document.addEventListener('bia:pagechange',event=>{if(event.detail?.page==='home')collapseIntentExpansion(false);});
            intentClear.addEventListener('click', () => {
                if (activeIntentCard?.isConnected && !activeIntentCard.closest('[hidden]')) {
                    activeIntentCard.focus();
                } else {
                    activeIntentButton?.focus();
                }
                setIntentPhrase(null);
            });
            intentSpeak.addEventListener('click', () => {
                if (activeIntentCard) speakText(activeIntentCard.dataset.phrase);
            });
            intentMore?.addEventListener('click', () => showAdditionalIntentCards(intentAdditionalCards.hidden));
            document.getElementById('intentCollapseBtn').addEventListener('click', collapseIntentExpansion);
        }
        const boardHelp = document.querySelectorAll('[data-board-help]');
        boardHelp.forEach(card => card.addEventListener('click', () => {
            if(intentPanel.hidden){intentPanel.hidden=false;intentSuggestions.hidden=true;showAdditionalIntentCards(false);intentMore.hidden=true;}
            chooseIntentCard(card);
        }));
        document.getElementById('intentCorrectBtn')?.addEventListener('click', () => {
            stopCurrentSpeech();
            setIntentPhrase(null);
            intentSuggestions.querySelector('button')?.focus();
        });
        document.querySelectorAll('[data-builder-modifier]').forEach(button => {
            button.addEventListener('click', () => addSymbol({
                id: button.dataset.builderModifier,
                label: button.querySelector('.builder-modifier-label').textContent,
                emoji: button.querySelector('[aria-hidden]').textContent
            }));
        });
        document.getElementById('undoBuilderSymbol')?.addEventListener('click', () => {
            if (!selectedSymbols.length) return;
            stopCurrentSpeech();
            selectedSymbols.pop();
            updateFeedback();
            updateSuggestions();
            renderPredictivePhrases();
            if (!selectedSymbols.length) document.querySelector('[data-builder-modifier]')?.focus();
        });
        // V31: construtor de frase fechado por padrão
        function toggleHomePhraseBuilder(force){
            const home=document.getElementById('page-home');
            const toggle=document.getElementById('phraseBuilderToggle');
            if(!home||!toggle)return;
            const open=typeof force==='boolean' ? force : !home.classList.contains('home-builder-open');
            home.classList.toggle('home-builder-open',open);
            const crisisEntry = home.querySelector('.sensory-crisis-entry');
            const categoriesSection = home.querySelector('.categories-section');
            if (crisisEntry && categoriesSection) {
                if (open) {
                    // Move o acesso ao modo de crise para depois do conteúdo expandido.
                    home.appendChild(crisisEntry);
                } else {
                    // Ao fechar, devolve o banner à posição original antes das categorias.
                    home.insertBefore(crisisEntry, categoriesSection);
                }
            }
            toggle.setAttribute('aria-expanded',String(open));
            const label=document.getElementById('phraseBuilderLabel');
            if(label) label.textContent=open?'Fechar construtor':'Construa sua frase';
            if(open){
                setTimeout(()=>document.getElementById('homeSymbolsBuilder')?.scrollIntoView({behavior:'smooth',block:'start'}),60);
            }
            playClickSound();
        }
        document.getElementById('homeQuickSymbolsToggle')?.addEventListener('click', () => {
            const toggle = document.getElementById('homeQuickSymbolsToggle');
            const content = document.getElementById('homeQuickSymbolsContent');
            if (!toggle || !content) return;
            const open = toggle.getAttribute('aria-expanded') !== 'true';
            toggle.setAttribute('aria-expanded', String(open));
            content.hidden = !open;
            document.getElementById('homeQuickSymbolsSection')?.classList.toggle('is-open', open);
            playClickSound();
        });
        document.getElementById('phraseBuilderToggle')?.addEventListener('click',()=>toggleHomePhraseBuilder());
        document.getElementById('phraseBuilderClose')?.addEventListener('click',()=>toggleHomePhraseBuilder(false));

        document.getElementById('hereBtn')?.addEventListener('click',()=>{ selectedIntent=''; StorageService.removeItem('selectedIntent'); speakText('Eu estou aqui.'); recordPhraseUse('Eu estou aqui.'); predictor.recordPhrase('Eu estou aqui.'); playClickSound(); vibrateFeedback(12); });
        document.querySelectorAll('.comm-btn').forEach(btn=>btn.addEventListener('click',()=>openHub(btn.dataset.hub)));
        document.getElementById('speakAdaptiveBtn')?.addEventListener('click',speakAdaptivePhrase);
        document.getElementById('sosBtn')?.addEventListener('click',emergencyHelp);
        document.getElementById('aiLikeBtn')?.addEventListener('click',()=>rateAI('like'));
        document.getElementById('aiDislikeBtn')?.addEventListener('click',()=>rateAI('dislike'));
        document.getElementById('exportDataBtn')?.addEventListener('click',()=>{
            if(requireAdminAccess() && confirm('A cópia completa contém dados pessoais, mensagens, contatos e frases aprendidas. Para transferir apenas padrões, cancele e use Exportar aprendizado protegido. Criar a cópia privada completa?'))exportBackup();
        });
        document.getElementById('exportLearningBtn')?.addEventListener('click',()=>exportBackup({learningOnly:true}));
        document.getElementById('exportConfigBtn')?.addEventListener('click',()=>exportBackup({configurationOnly:true}));
        document.getElementById('importDataBtn')?.addEventListener('click',()=>document.getElementById('importDataInput')?.click());
        document.getElementById('importDataInput')?.addEventListener('change',importBackupFile);
        document.getElementById('environmentContext')?.addEventListener('change',e=>{contextBrain.environment=e.target.value;StorageService.setItem('environmentContext',e.target.value);contextBrain.render();showToast('📍 Contexto atualizado');});
        document.getElementById('clearContextBtn')?.addEventListener('click',()=>{contextBrain.environment='auto';StorageService.setItem('environmentContext','auto');const el=document.getElementById('environmentContext');if(el)el.value='auto';contextBrain.render();showToast('↺ Contexto automático');});
        document.getElementById('speakContextPrediction')?.addEventListener('click',()=>{const text=contextBrain.lastPrediction;if(text){speakText(text);recordPhraseUse(text);predictor.recordPhrase(text);contextBrain.learn(text);contextBrain.render();}});
        document.getElementById('useContextPrediction')?.addEventListener('click',()=>{const text=contextBrain.lastPrediction;if(text){showAdaptivePhrase(text);renderPredictivePhrases();}});
        contextBrain.render();

        document.getElementById('settingsAdminUnlock')?.addEventListener('click', toggleGuardianMode);
        renderContextualQuickPhrases();
        if(activeHub) openHub(activeHub);

        // ============================================
        // INICIALIZAÇÃO
        // ============================================
        if (voicePreviewBtn) voicePreviewBtn.addEventListener('click', previewVoice);
        if (guardianModeBtn) guardianModeBtn.addEventListener('click', toggleGuardianMode);

        async function refreshBiometricSettings() {
            if (!biometricStatus || !biometricSetupBtn || !biometricRemoveBtn) return;
            const configured = SecurityService.isBiometricConfigured();
            const available = await SecurityService.isBiometricAvailable();
            biometricStatus.textContent = configured
                ? 'Biometria configurada neste navegador/aparelho. O PIN continua disponível como alternativa. A verificação é local, sem validação por servidor.'
                : available
                    ? 'Autenticador do aparelho detectado. Crie primeiro o PIN da administração e depois configure a biometria. Use HTTPS.'
                    : 'Autenticador não detectado. Abra pelo Chrome em HTTPS e confira o bloqueio de tela/biometria do aparelho.';
            biometricRemoveBtn.disabled = !configured;
            biometricSetupBtn.disabled = !available;
            biometricSetupBtn.textContent = configured ? '🔄 Reconfigurar biometria' : '🔑 Configurar biometria';
        }
        if (biometricSetupBtn) biometricSetupBtn.addEventListener('click', async () => {
            biometricSetupBtn.disabled = true;
            try {
                await SecurityService.registerBiometric();
                showToast('✅ Biometria configurada neste aparelho');
            } catch (error) {
                showToast('⚠️ ' + (error?.message || 'Não foi possível configurar a biometria.'));
            } finally { await refreshBiometricSettings(); }
        });
        if (biometricRemoveBtn) biometricRemoveBtn.addEventListener('click', async () => {
            if (!SecurityService.isBiometricConfigured()) return;
            if (confirm('Remover a biometria deste navegador? O PIN continuará funcionando.')) {
                SecurityService.removeBiometric();
                showToast('Biometria removida. O PIN continua disponível.');
                await refreshBiometricSettings();
            }
        });
        refreshBiometricSettings();
        if (speechSynthesisEnabled) {
            window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
            loadVoices();
        }

        loadTheme();
        loadVoiceSettings();
        renderQuickPhrases();
        document.body.classList.toggle('sakura-on-home', currentPage === 'home');
        setGuardianMode(guardianUnlocked);
        renderCategories();
        renderSymbols();

        renderGuardians();
        updateHistory();
        updateSuggestions();
        predictor.updateStats();
        document.getElementById('totalMessages').textContent = history.length;
        showPage('home');

        const tempMessage = StorageService.getItem('tempMessage');
        if (tempMessage) {
            try {
                const parsed = JSON.parse(tempMessage);
                if (parsed.length > 0) {
                    selectedSymbols = parsed;
                    updateFeedback();
                    updateSuggestions();
                    StorageService.removeItem('tempMessage');
                }
            } catch (e) {}
        }

        console.log('🌻∞ Jornada de Bia v31.1 - Modo sensorial personalizado');
        console.log(`📚 ${symbolsData.length} símbolos carregados`);
        console.log(`🧠 ${predictor.getPatternsCount()} padrões aprendidos`);
        console.log(`💾 ${history.length} mensagens salvas`);
        console.log(`👨‍👩‍👧 ${guardians.length} responsáveis cadastrados`);
        console.log(`🔊 Síntese de voz: ${speechSynthesisEnabled ? '✅' : '❌'}`);
        
        console.log('🌻∞ Girassol + Infinito = Amor Eterno ❤️');
        console.log('🎨 Design melhorado com fontes Nunito, gradientes e sombras');
        console.log('♿ Acessibilidade: ✅ (Teclado, ARIA, Leitores de tela)');
        console.log('🏥 Informações médicas: ✅ (Nova versão com seletores)');
    

// ============================================
// MINHA COMUNICAÇÃO — frases, categorias e favoritos
// ============================================
(function initMyCommunication(){
    const STORE_KEY='myCommunicationData';
    const defaults={phrases:[],trash:[],categories:['Geral','Necessidades','Alimentação','Rotina','Sentimentos','Pessoas','Atividades'],favoriteSymbols:[]};
    const read=()=>{try{return {...defaults,...JSON.parse(StorageService.getItem(STORE_KEY)||'{}')}}catch(e){return {...defaults}}};
    let data=read(), editingId=null, activeCategory='*';
    if(!Array.isArray(data.trash))data.trash=[];
    // Recupera categorias associadas a frases antigas, evitando que fiquem invisíveis.
    data.phrases.forEach(p=>{const name=String(p.category||'Geral').trim()||'Geral';p.category=name;if(!data.categories.includes(name))data.categories.push(name);});
    let lastSavedRaw=StorageService.getItem(STORE_KEY);
    const save=()=>{const raw=JSON.stringify(data),ok=StorageService.setItem(STORE_KEY,raw);if(ok!==false)lastSavedRaw=raw;return ok;};
    function assertCloudState(){
        if(StorageService.getItem(STORE_KEY)!==lastSavedRaw)throw Error('As frases foram alteradas em outra aba. Recarregue antes de transferir para preservar essas mudanças.');
    }
    const el=id=>document.getElementById(id);
    const safe=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const categoryEmoji={'Geral':'💬','Necessidades':'🤲','Alimentação':'🍎','Rotina':'🌤️','Sentimentos':'💗','Pessoas':'👨‍👩‍👧','Atividades':'🎨'};
    function syncCategorySelect(){
        const select=el('myCommPhraseCategory'); if(!select)return;
        const previous=select.value;
        select.innerHTML=data.categories.map(name=>`<option value="${safe(name)}">${safe(name)}</option>`).join('');
        select.value=data.categories.includes(previous)?previous:(data.categories.includes('Geral')?'Geral':data.categories[0]||'Geral');
    }
    function renderMostUsedPhrases(){
        const section=el('myCommMostUsed'),grid=el('myCommMostUsedGrid');if(!section||!grid)return;
        let usage={};try{usage=readStored('phraseUsage',{});}catch{}
        const items=window.JBCommunicationUsage?.mostUsed(data.phrases,usage)||[];
        const focused=document.activeElement?.closest('#myCommMostUsedGrid [data-speak]')?.dataset.speak;
        section.hidden=!items.length;
        grid.innerHTML=items.map(p=>`<button type="button" class="my-comm-item my-comm-used-card" data-speak="${safe(p.id)}" aria-label="Falar frase: ${safe(p.text)}"><span class="my-comm-item-text"><strong>${safe(p.text)}</strong><small>${safe(p.category||'Geral')}</small></span></button>`).join('');
        if(focused)[...grid.querySelectorAll('[data-speak]')].find(b=>b.dataset.speak===focused)?.focus({preventScroll:true});
    }
    document.addEventListener('bia:phrase-usage-changed',renderMostUsedPhrases);
    document.addEventListener('bia:pagechange',e=>{if(e.detail?.page==='my-communication')renderMostUsedPhrases();});
    function render(){
        renderMostUsedPhrases();
        const list=el('myCommPhraseList'), cats=el('myCommCategoryList'), syms=el('myCommSymbolList');
        if(!list||!cats||!syms)return;
        syncCategorySelect();
        const visible=activeCategory==='*'?data.phrases:data.phrases.filter(p=>(p.category||'Geral')===activeCategory);
        list.innerHTML=visible.length?visible.map(p=>`<article class="my-comm-item"><div class="my-comm-item-text"><strong>${safe(p.text)}</strong><small>${safe(p.category||'Geral')}</small></div><div class="my-comm-actions"><button type="button" data-speak="${safe(p.id)}" aria-label="Falar frase: ${safe(p.text)}">🔊</button><button type="button" data-edit="${safe(p.id)}" aria-label="Editar frase">✏️</button><button type="button" data-delete="${safe(p.id)}" aria-label="Mover frase para a lixeira">🗑️</button></div></article>`).join(''):`<p class="my-comm-empty">${activeCategory==='*'?'Ainda não há frases personalizadas. Adicione a primeira!':`Ainda não há frases em “${safe(activeCategory)}”. Você pode adicionar uma nova frase nessa categoria.`}</p>`;
        cats.innerHTML=data.categories.map(name=>{const count=data.phrases.filter(p=>(p.category||'Geral')===name).length;const selected=activeCategory===name;const removable=!['Geral','Necessidades','Alimentação','Rotina','Sentimentos','Pessoas','Atividades'].includes(name);return `<div class="my-comm-category-wrap"><button type="button" class="my-comm-category-card${selected?' is-active':''}" data-category="${safe(name)}" aria-pressed="${selected}"><span class="my-comm-category-emoji" aria-hidden="true">${safe(Object.hasOwn(categoryEmoji,name)?categoryEmoji[name]:'✨')}</span><span class="my-comm-category-name">${safe(name)}</span><span class="my-comm-category-count">${count} ${count===1?'frase':'frases'}</span></button>${removable?`<button type="button" class="my-comm-category-remove" data-remove-category="${safe(name)}" aria-label="Excluir categoria ${safe(name)}">×</button>`:''}</div>`}).join('');
        const symbols=Array.isArray(symbolsData)?symbolsData:[];
        syms.innerHTML=symbols.map(s=>{const fav=data.favoriteSymbols.includes(String(s.id));return `<div class="my-comm-symbol"><span class="emoji">${symbolVisual(s)}</span><strong>${safe(s.label||'Símbolo')}</strong><button type="button" data-favorite-symbol="${safe(s.id)}" aria-pressed="${fav}" aria-label="${fav?'Retirar':'Adicionar'} ${safe(s.label)} ${fav?'dos':'aos'} favoritos">${fav?'★ Favorito':'☆ Favoritar'}</button></div>`}).join('');
        const filterStatus=el('myCommFilterStatus');if(filterStatus)filterStatus.textContent=activeCategory==='*'?'Todas as frases deste aparelho.':'Categoria: '+activeCategory;
        const reset=el('myCommResetFilter');if(reset)reset.hidden=activeCategory==='*';
        const trash=el('myCommTrashList');
        if(trash)trash.innerHTML=data.trash.length?data.trash.map(p=>`<article class="my-comm-item"><div class="my-comm-item-text"><strong>${safe(p.text)}</strong><small>${safe(p.category||'Geral')}</small></div><button type="button" class="btn-secondary" data-restore-phrase="${safe(p.id)}">Restaurar</button></article>`).join(''):'<p>A lixeira está vazia.</p>';
        const openTrash=el('myCommOpenTrash');if(openTrash)openTrash.textContent='Lixeira ('+data.trash.length+')';
        const summary=el('myCommTrashSummary');if(summary)summary.textContent='Lixeira deste aparelho ('+data.trash.length+')';
        const unlock=el('myCommTrashUnlock');if(unlock)unlock.hidden=!!window.SecurityService?.isUnlocked?.();
        const clearAll=el('myCommClearAll');if(clearAll)clearAll.disabled=data.phrases.length===0;
        document.dispatchEvent(new Event('bia:personal-content-changed'));
        const showAll=el('myCommShowAll'); if(showAll){showAll.classList.toggle('is-active',activeCategory==='*');showAll.textContent=activeCategory==='*'?'Todas as frases':'Ver todas as frases';}
    }
    el('myCommAddSymbol')?.addEventListener('click', event => openAddSymbol(event.currentTarget));
    el('myCommAddPhrase')?.addEventListener('click',()=>{editingId=null;el('myCommPhraseForm').reset();syncCategorySelect();if(activeCategory!=='*'&&data.categories.includes(activeCategory))el('myCommPhraseCategory').value=activeCategory;el('myCommPhraseForm').hidden=false;el('myCommPhraseText').focus();});
    el('myCommCancelPhrase')?.addEventListener('click',()=>{el('myCommPhraseForm').hidden=true;editingId=null;});
    el('myCommPhraseForm')?.addEventListener('submit',e=>{e.preventDefault();const text=el('myCommPhraseText').value.trim();if(!text)return;const category=el('myCommPhraseCategory').value||'Geral';if(editingId){const item=data.phrases.find(p=>p.id===editingId);if(item){item.text=text;item.category=category;}}else data.phrases.push({id:`phrase-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,text,category});activeCategory=category;save();el('myCommPhraseForm').hidden=true;editingId=null;render();});
    el('myCommCategoryForm')?.addEventListener('submit',e=>{e.preventDefault();const input=el('myCommCategoryName'),name=input.value.trim();if(!name)return;if(data.categories.some(c=>c.toLocaleLowerCase()===name.toLocaleLowerCase())){input.setCustomValidity('Essa categoria já existe.');input.reportValidity();return;}input.setCustomValidity('');data.categories.push(name);save();input.value='';activeCategory=name;render();});
    el('myCommShowAll')?.addEventListener('click',()=>{activeCategory='*';render();});
    el('myCommResetFilter')?.addEventListener('click',()=>{activeCategory='*';render();});
    el('myCommOpenTrash')?.addEventListener('click',()=>{el('myCommTrash').open=true;el('myCommTrashSummary').scrollIntoView({block:'center'});});
    el('myCommTrashUnlock')?.addEventListener('click',async()=>{await window.requestGuardianUnlock?.();render();});
    el('myCommClearAll')?.addEventListener('click',()=>{
        const feedback=el('myCommClearStatus');
        if(!window.SecurityService?.isUnlocked?.()){feedback.textContent='Desbloqueie a organização para mover todas as frases para a lixeira.';return;}
        if(!data.phrases.length)return;
        try{assertCloudState();}catch(error){feedback.textContent=error.message;return;}
        const message='Mover as '+data.phrases.length+' frases deste aparelho para a lixeira? Você poderá restaurá-las.';
        if(!confirm(message))return;
        const next={...data,phrases:[],trash:[...(data.trash||[]),...data.phrases.map(p=>({...p,deletedAt:new Date().toISOString()}))]};
        if(JSON.stringify(next).length>1000000||StorageService.setItem(STORE_KEY,JSON.stringify(next))===false){feedback.textContent='Não foi possível mover as frases. Elas foram preservadas.';return;}
        data=next;lastSavedRaw=JSON.stringify(next);editingId=null;activeCategory='*';el('myCommPhraseForm').hidden=true;
        render();
        feedback.textContent='Frases movidas para a lixeira deste aparelho. Você pode restaurá-las abaixo.';
        el('myCommAddPhrase').focus();
    });
    document.addEventListener('click',e=>{
        const remove=e.target.closest('[data-remove-category]');
        if(remove){e.preventDefault();e.stopPropagation();const name=remove.dataset.removeCategory;if(name&&confirm(`Excluir a categoria “${name}”? As frases serão movidas para “Geral”.`)){data.categories=data.categories.filter(c=>c!==name);data.phrases.forEach(p=>{if((p.category||'Geral')===name)p.category='Geral';});if(activeCategory===name)activeCategory='Geral';save();render();}return;}
        const category=e.target.closest('[data-category]');if(category){activeCategory=category.dataset.category;render();return;}
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.speak){const p=data.phrases.find(x=>x.id===b.dataset.speak);if(p)communicatePersonalPhrase(p.text);}
        if(b.dataset.edit){const p=data.phrases.find(x=>x.id===b.dataset.edit);if(p){editingId=p.id;el('myCommPhraseText').value=p.text;syncCategorySelect();el('myCommPhraseCategory').value=data.categories.includes(p.category)?p.category:'Geral';el('myCommPhraseForm').hidden=false;el('myCommPhraseText').focus();}}
        if(b.dataset.delete||b.dataset.restorePhrase){
            const feedback=el('myCommPhraseStatus');
            if(!window.SecurityService?.isUnlocked?.()){feedback.textContent='Desbloqueie a organização para mover ou restaurar frases.';el('myCommTrash').open=true;render();return;}
            try{
                assertCloudState();
                const restore=!!b.dataset.restorePhrase,id=restore?b.dataset.restorePhrase:b.dataset.delete;
                const phrase=(restore?data.trash:data.phrases).find(x=>x.id===id);if(!phrase)return;
                if(!restore&&!confirm(`Mover “${phrase.text}” para a lixeira deste aparelho? Você poderá restaurar.`))return;
                const next=JSON.parse(JSON.stringify(data));
                if(restore){
                    if(!next.phrases.some(p=>p.id===id)){const {deletedAt,...saved}=phrase;next.phrases.push(saved);if(!next.categories.includes(saved.category||'Geral'))next.categories.push(saved.category||'Geral');}
                    next.trash=next.trash.filter(p=>p.id!==id);
                }else{next.phrases=next.phrases.filter(p=>p.id!==id);next.trash.push({...phrase,deletedAt:new Date().toISOString()});}
                if(JSON.stringify(next).length>1000000||StorageService.setItem(STORE_KEY,JSON.stringify(next))===false)throw Error('Não foi possível salvar. As frases foram preservadas.');
                data=next;lastSavedRaw=JSON.stringify(next);activeCategory='*';render();
                feedback.textContent=restore?'Frase restaurada em Minhas frases.':'Frase movida para a lixeira deste aparelho.';
                if(restore)el('myCommPhraseTitle').scrollIntoView({block:'center'});
            }catch(error){feedback.textContent=error.message;}
        }
        if(b.dataset.favoriteSymbol){
            try{assertCloudState();const id=String(b.dataset.favoriteSymbol),next=JSON.parse(JSON.stringify(data));next.favoriteSymbols=next.favoriteSymbols.includes(id)?next.favoriteSymbols.filter(x=>x!==id):[...next.favoriteSymbols,id];const raw=JSON.stringify(next);if(StorageService.setItem(STORE_KEY,raw)===false)throw Error('Não foi possível guardar os favoritos. Tente novamente.');data=next;lastSavedRaw=raw;render();}
            catch(error){el('pictogramStatus').textContent=error.message;}
        }
    });
    window.JBCommunication={
        favoriteSymbolIds(){return Array.isArray(data.favoriteSymbols)?data.favoriteSymbols.slice():[];},
        saveComposedPhrase(text){
            assertCloudState();text=String(text||'').trim();if(!text||text.length>240)throw Error('A frase precisa ter entre 1 e 240 caracteres. A mensagem foi preservada.');
            const existing=data.phrases.find(p=>p.text.trim()===text);if(existing){activeCategory=existing.category||'Geral';render();return {added:false};}
            const next=JSON.parse(JSON.stringify(data));if(!next.categories.includes('Geral'))next.categories.push('Geral');
            next.phrases.push({id:'phrase-'+crypto.randomUUID(),text,category:'Geral'});
            const raw=JSON.stringify(next);if(StorageService.setItem(STORE_KEY,raw)===false)throw Error('Não foi possível guardar a frase. A mensagem foi preservada para tentar novamente.');
            data=next;lastSavedRaw=raw;activeCategory='Geral';render();return {added:true};
        },
        snapshot(){assertCloudState();return JSON.parse(JSON.stringify(data));},
        applyCloudEdit(original,card,category,familyId){
            assertCloudState();
            if(!window.SecurityService?.isUnlocked?.())throw Error('Desbloqueie a administração.');
            const next=JSON.parse(JSON.stringify(data)),phrase=next.phrases.find(p=>p.id===original.id);
            if(!phrase||JSON.stringify(phrase)!==JSON.stringify(original))throw Error('A frase local mudou. Confira as versões novamente.');
            phrase.text=card.text;phrase.category=category;
            phrase.cloudSources=(phrase.cloudSources||[]).filter(s=>s.family!==familyId);
            phrase.cloudSources.push({family:familyId,id:card.id});
            if(!next.categories.includes(category))next.categories.push(category);
            if(JSON.stringify(next).length>1000000||StorageService.setItem(STORE_KEY,JSON.stringify(next))===false)throw Error('Não foi possível salvar a edição neste aparelho. Confira novamente.');
            data=next;lastSavedRaw=JSON.stringify(next);render();
        },
        prepareCloudUpload(phraseId,familyId){
            assertCloudState();
            if(!window.SecurityService?.isUnlocked?.())throw Error('Desbloqueie a administração.');
            const next=JSON.parse(JSON.stringify(data)),phrase=next.phrases.find(p=>p.id===phraseId);
            if(!phrase)throw Error('A frase foi removida. Atualize a lista antes de enviar.');
            phrase.cloudIds=phrase.cloudIds||{};
            if(!phrase.cloudIds[familyId])phrase.cloudIds[familyId]=crypto.randomUUID();
            if(StorageService.setItem(STORE_KEY,JSON.stringify(next))===false)throw Error('Não foi possível guardar a referência de envio neste aparelho.');
            data=next;lastSavedRaw=JSON.stringify(next);return JSON.parse(JSON.stringify(phrase));
        },
        markCloudUpload(phraseId,familyId,cardId){
            assertCloudState();
            if(!window.SecurityService?.isUnlocked?.())throw Error('Desbloqueie a administração.');
            const next=JSON.parse(JSON.stringify(data)),phrase=next.phrases.find(p=>p.id===phraseId);
            if(!phrase)return;
            if(!(phrase.cloudSources||[]).some(s=>s.family===familyId&&s.id===cardId))phrase.cloudSources=[...(phrase.cloudSources||[]),{family:familyId,id:cardId}];
            if(StorageService.setItem(STORE_KEY,JSON.stringify(next))===false)throw Error('A frase foi enviada, mas a confirmação local não pôde ser salva. Tente novamente para conferir.');
            data=next;lastSavedRaw=JSON.stringify(next);
        },
        importCloudCards(cards,catalog,familyId,options={}){
            assertCloudState();
            if(!window.SecurityService?.isUnlocked?.())throw Error('Desbloqueie a administração.');
            const next=JSON.parse(JSON.stringify(data));let added=0,existing=0,categoriesAdded=0;
            for(const row of catalog){
                if(typeof row.name!=='string'||!row.name.trim()||row.name.length>120)throw Error('Categoria incompatível. Nada foi importado.');
                if(!next.categories.some(name=>name.normalize('NFC').trim().toLowerCase()===row.name.normalize('NFC').trim().toLowerCase())){next.categories.push(row.name);categoriesAdded++;}
            }
            for(const card of cards){
                const remoteCategory=catalog.find(c=>c.id===card.category_id)?.name;
                const category=next.categories.find(name=>name.normalize('NFC').trim().toLowerCase()===remoteCategory?.normalize('NFC').trim().toLowerCase());
                if(!category)throw Error('Categoria desconhecida. Nada foi importado.');
                const trashed=(next.trash||[]).find(p=>(p.cloudSources||[]).some(s=>s.family===familyId&&s.id===card.id)||(p.text===card.text&&(p.category||'Geral')===category));
                if(trashed){
                    if(options.restoreTrashed===true){
                        if(!next.phrases.some(p=>p.id===trashed.id)){const {deletedAt,...restored}=trashed;next.phrases.push(restored);added++;}
                        next.trash=next.trash.filter(p=>p.id!==trashed.id);
                    }else existing++;
                    continue;
                }
                if(next.phrases.some(p=>(p.cloudSources||[]).some(s=>s.family===familyId&&s.id===card.id))){existing++;continue;}
                const same=next.phrases.find(p=>p.text===card.text&&(p.category||'Geral')===category);
                const source={family:familyId,id:card.id};
                if(same){same.cloudSources=[...(same.cloudSources||[]),source];existing++;continue;}
                if(!next.categories.includes(category))next.categories.push(category);
                next.phrases.push({id:'cloud-'+crypto.randomUUID(),text:card.text,category,cloudSources:[source],
                    ...(card.client_id?{cloudIds:{[familyId]:card.client_id}}:{})});added++;
            }
            if(JSON.stringify(next).length>1000000)throw Error('Limite local atingido. Exporte um backup antes de importar mais cartões.');
            if(StorageService.setItem(STORE_KEY,JSON.stringify(next))===false)throw Error('Não foi possível salvar a importação. As frases anteriores foram preservadas.');
            data=next;lastSavedRaw=JSON.stringify(next);activeCategory='*';render();
            if(el('myCommPhraseStatus'))el('myCommPhraseStatus').textContent=added?'Frases disponíveis em Minhas frases neste aparelho.':'Lista conferida. Suas frases e a lixeira foram preservadas.';
            return {added,existing,categoriesAdded};
        },
        addGardenWord(text){
            if(!window.SecurityService?.isUnlocked?.())return false;
            const word=String(text||'').trim();if(!word||word.length>80)return false;
            const key=s=>String(s).normalize('NFC').trim().toLocaleLowerCase('pt-BR').replace(/[.!?]+$/,'').trim();
            if(data.phrases.some(p=>key(p.text)===key(word)))return true;
            const category='Vocabulário do Jardim',next={...data,categories:[...data.categories],phrases:[...data.phrases]};
            if(!next.categories.includes(category))next.categories.push(category);
            next.phrases.push({id:'garden-'+crypto.randomUUID(),text:word,category});
            if(StorageService.setItem(STORE_KEY,JSON.stringify(next))===false)return false;
            data=next;lastSavedRaw=JSON.stringify(next);render();return true;
        }
    };
    render();
})();
