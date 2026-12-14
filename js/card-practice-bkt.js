/* BKT experimental para uma atividade explícita, separado do uso da comunicação. */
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

    if (typeof module !== 'undefined') {
        module.exports = {estimate, record, shouldRevisit};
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
    const KEY = 'cardPracticeBkt:v1:water';
    const cards = [
        {label: 'Água', image: 'assets/pequenas-girafas/agua-copo.svg', correct: true},
        {label: 'Música', image: 'assets/arasaac/2746.png', correct: false},
        {label: 'Brincar', image: 'assets/pictogramas/brincar.svg', correct: false},
    ];
    let active = false;
    let assisted = false;

    function readAttempts() {
        const stored = root.StorageService.getItem(KEY);
        if (stored === null) return [];
        const attempts = JSON.parse(stored);
        if (!Array.isArray(attempts) || attempts.length > MAX_ATTEMPTS ||
            attempts.some(value => typeof value !== 'boolean')) throw new Error('Formato inválido');
        return attempts;
    }

    function refreshSuggestion() {
        try {
            suggestion.hidden = !shouldRevisit(readAttempts());
        } catch {
            suggestion.hidden = true;
        }
    }

    function finish(message, returnFocus = true) {
        active = false;
        exercise.hidden = true;
        start.hidden = false;
        feedback.textContent = message;
        refreshSuggestion();
        if (returnFocus) start.focus();
    }

    function answer(card) {
        if (!active) return;
        let message = card.correct ? 'Você encontrou a água.' : 'A figura da água era o copo.';
        if (!assisted) {
            try {
                const attempts = record(readAttempts(), card.correct, assisted);
                if (!root.StorageService.setJSON(KEY, attempts)) throw new Error('Falha ao gravar');
            } catch {
                message += ' Não foi possível salvar esta tentativa no aparelho.';
            }
        }
        finish(message);
    }

    start.addEventListener('click', () => {
        active = true;
        assisted = false;
        feedback.textContent = '';
        suggestion.hidden = true;
        hint.disabled = false;
        const order = [...cards];
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        choices.replaceChildren(...order.map(card => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'pictogram-card';
            const image = document.createElement('img');
            image.src = card.image;
            image.alt = '';
            image.width = image.height = 64;
            const label = document.createElement('span');
            label.textContent = card.label;
            button.append(image, label);
            button.addEventListener('click', () => answer(card));
            return button;
        }));
        start.hidden = true;
        exercise.hidden = false;
        prompt.focus();
    });
    hint.addEventListener('click', () => {
        assisted = true;
        hint.disabled = true;
        feedback.textContent = 'Dica: procure o copo.';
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
