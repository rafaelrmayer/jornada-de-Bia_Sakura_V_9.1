/* BKT experimental para atividades voluntárias, separado do uso da comunicação. */
(function(root) {
    'use strict';

    const MAX_ATTEMPTS = 50;
    const MIN_ATTEMPTS = 3;
    const REVISIT_THRESHOLD = 0.65;
    const PARAMETERS = {initial: 0.25, learn: 0.12, guess: 1 / 3, slip: 0.1};

    function estimate(attempts) {
        let probability = PARAMETERS.initial;
        for (const correct of attempts) {
            const known = probability * (correct ? 1 - PARAMETERS.slip : PARAMETERS.slip);
            const unknown = (1 - probability) * (correct ? PARAMETERS.guess : 1 - PARAMETERS.guess);
            const posterior = known / (known + unknown);
            probability = posterior + (1 - posterior) * PARAMETERS.learn;
        }
        return probability;
    }

    function record(attempts, outcome, assisted) {
        if (assisted || typeof outcome !== 'boolean') return attempts;
        return [...attempts, outcome].slice(-MAX_ATTEMPTS);
    }

    function shouldRevisit(attempts) {
        return attempts.length >= MIN_ATTEMPTS && estimate(attempts) < REVISIT_THRESHOLD;
    }

    const pictures=[
        {label:'Água',image:'assets/pequenas-girafas/agua-copo.svg'},
        {label:'Música',image:'assets/arasaac/2746.png'},
        {label:'Brincar',image:'assets/pictogramas/brincar.svg'}
    ];
    const topics=[
        {id:'water',title:'Objetos — água',prompt:'Qual cartão mostra água?',hint:'Procure o copo.',cards:pictures,answer:0},
        {id:'music',title:'Palavra e imagem — música',prompt:'Qual figura combina com a palavra “música”?',hint:'Procure as notas musicais.',cards:pictures,answer:1},
        {id:'color',title:'Cores',prompt:'Onde está o azul?',hint:'Pense na cor do céu em um dia claro.',cards:[
            {label:'Amarelo',icon:'🟡'},{label:'Vermelho',icon:'🔴'},{label:'Azul',icon:'🔵'}],answer:2},
        {id:'shape',title:'Formas',prompt:'Qual forma tem três lados?',hint:'Conte os lados do triângulo.',cards:[
            {label:'Triângulo',icon:'△'},{label:'Quadrado',icon:'□'},{label:'Círculo',icon:'○'}],answer:0},
        {id:'phrase',title:'Completar uma frase',prompt:'Complete com uma ação. Eu quero ___ uma maçã.',hint:'O que fazemos com os alimentos?',cards:[
            {label:'dormir',icon:'😴'},{label:'comer',icon:'🍎'},{label:'chover',icon:'🌧️'}],answer:1},
        {id:'sequence',title:'Sequência de ações',prompt:'Molhar as mãos, ensaboar e enxaguar. O que vem depois de ensaboar?',hint:'A água tira o sabão.',cards:[
            {label:'Molhar as mãos',icon:'💦'},{label:'Ensaboar',icon:'🧼'},{label:'Enxaguar',icon:'🚰'}],answer:2},
        {id:'words',title:'Vocabulário',prompt:'Qual palavra tem sentido parecido com “alegre”?',hint:'Pense em um sorriso.',cards:[
            {label:'Feliz',icon:'🙂'},{label:'Triste',icon:'😢'},{label:'Cansado',icon:'🥱'}],answer:0}
    ];
    function recommend(histories){
        return topics.filter(t=>shouldRevisit(histories[t.id]||[]))
            .sort((a,b)=>estimate(histories[a.id])-estimate(histories[b.id]))[0];
    }
    function progress(attempts){
        const count=values=>values.filter(Boolean).length;
        const last=attempts.slice(-5);
        const previous=attempts.slice(-10,-5);
        return {total:attempts.length,last:count(last),size:last.length,
            previous:previous.length===5?count(previous):null};
    }

    if (typeof module !== 'undefined') {
        module.exports = {estimate, record, shouldRevisit, topics, recommend, progress};
        return;
    }

    const panel = document.getElementById('cardPracticeBkt');
    if (!panel) return;
    const start = document.getElementById('cardPracticeStart');
    const exercise = document.getElementById('cardPracticeExercise');
    const prompt = document.getElementById('cardPracticePrompt');
    const choices = document.getElementById('cardPracticeChoices');
    const hint = document.getElementById('cardPracticeHint');
    const cancel = document.getElementById('cardPracticeCancel');
    const feedback = document.getElementById('cardPracticeFeedback');
    const suggestion = document.getElementById('cardPracticeSuggestion');
    const el=id=>document.getElementById(id);
    const select=el('practiceTopic'), review=el('practiceReview'), setup=el('practiceSetup');
    const report=el('practiceReport'), results=el('practiceResults');
    for(const topic of topics)select.add(new Option(topic.title,topic.id));
    const key=id=>'cardPracticeBkt:v1:'+id;
    const blocked=()=>el('practicePrivate').checked||root.BiaMemory?.blocked();
    let active=false, assisted=false, current, recommended;
    let round=0;

    function readAttempts(id) {
        const stored = root.StorageService.getItem(key(id));
        if (stored === null) return [];
        const attempts = JSON.parse(stored);
        if (!Array.isArray(attempts) || attempts.length > MAX_ATTEMPTS ||
            attempts.some(value => typeof value !== 'boolean')) throw new Error('Formato inválido');
        return attempts;
    }

    function refreshSuggestion() {
        const histories={};
        const allowed=report.open&&root.SecurityService?.isUnlocked();
        results.replaceChildren();
        if(!allowed)results.textContent='Desbloqueie a administração em Apoio para consultar.';
        for(const topic of topics){
            let line;
            try{
                const attempts=readAttempts(topic.id);
                histories[topic.id]=attempts;
                const p=progress(attempts);
                line=p.total ? 'Respostas esperadas nas últimas tentativas — '+p.last+'/'+p.size+
                    (p.previous===null?'':' · Cinco anteriores — '+p.previous+'/5')+
                    ' · Total salvo — '+p.total : 'Sem registros';
            }catch{line='Histórico indisponível.';}
            if(allowed){
                const item=document.createElement('p');
                item.textContent=topic.title+' · '+line;
                results.append(item);
            }
        }
        recommended=recommend(histories);
        suggestion.hidden=review.hidden=!recommended;
        suggestion.textContent=recommended?'Quer praticar de novo? '+recommended.title+
            '. A sugestão considera pelo menos três tentativas sem dica.':'';
    }
    review.onclick=()=>{
        if(recommended&&!active){select.value=recommended.id;start.focus();}
    };
    report.addEventListener('toggle',refreshSuggestion);
    document.addEventListener('bia:memory-refresh',refreshSuggestion);

    function finish(message, returnFocus = true) {
        active = false;
        setup.hidden=false;
        exercise.hidden = true;
        start.hidden = false;
        feedback.textContent = message;
        refreshSuggestion();
        if (returnFocus) start.focus();
    }

    function answer(card,session) {
        if (!active||session!==round) return;
        const target=current.cards[current.answer];
        const correct=card===target;
        let message=correct?'Você encontrou! '+target.label+'.':'Vamos conferir? A resposta era “'+target.label+'”.';
        if(!assisted&&!blocked()){
            try{
                const attempts=record(readAttempts(current.id),correct,false);
                if(!root.StorageService.setJSON(key(current.id),attempts))throw Error();
            }catch{message+=' Não foi possível salvar esta tentativa.';}
        }else message+=' Tentativa sem registro.';
        finish(message);
    }

    start.addEventListener('click', () => {
        if(active)return;
        current=topics.find(t=>t.id===select.value);
        if(!current)return;
        const session=++round;
        active=true;
        assisted=Boolean(blocked());
        setup.hidden=true;
        report.open=false;
        prompt.textContent=current.prompt;
        feedback.textContent = '';
        suggestion.hidden = true;
        hint.disabled = false;
        const order = [...current.cards];
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        choices.replaceChildren(...order.map(card => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'pictogram-card';
            const image=document.createElement(card.image?'img':'span');
            image.setAttribute('aria-hidden','true');
            if(card.image){
                image.src=card.image;
                image.alt='';
                image.width=image.height=64;
                image.onerror=()=>{
                    if(active&&session===round)finish('Imagem indisponível. Tente novamente quando ela carregar.');
                };
            }else{
                image.textContent=card.icon;
                image.className='practice-icon';
            }
            const label = document.createElement('span');
            label.textContent = card.label;
            button.append(image, label);
            button.addEventListener('click', () => answer(card,session));
            return button;
        }));
        start.hidden = true;
        exercise.hidden = false;
        prompt.focus();
    });
    hint.addEventListener('click', () => {
        if(!active)return;
        assisted = true;
        hint.disabled = true;
        feedback.textContent = 'Dica — '+current.hint;
        choices.querySelector('button')?.focus();
    });
    cancel.addEventListener('click', () => finish('Atividade encerrada.'));
    panel.addEventListener('toggle', () => {
        if (!panel.open && active) finish('', false);
        if (panel.open && !active) refreshSuggestion();
    });
    document.addEventListener('bia:pagechange', event => {
        if (event.detail?.page !== 'word-goals' && active) finish('', false);
    });
    refreshSuggestion();
})(typeof window === 'undefined' ? globalThis : window);
