const {test} = require('node:test');
const assert = require('node:assert/strict');
const {estimate, record, shouldRevisit} = require('../js/card-practice-bkt.js');

test('BKT atualiza a estimativa com o resultado independente', () => {
    const known = 0.25 * 0.9;
    const unknown = 0.75 / 3;
    const posterior = known / (known + unknown);
    assert.ok(Math.abs(estimate([true]) - (posterior + (1 - posterior) * 0.12)) < 1e-12);
    assert.ok(estimate([false]) < estimate([]));
});

test('dicas e interrupções ficam fora da estimativa e o histórico é limitado', () => {
    const attempts = [true];
    assert.equal(record(attempts, false, true), attempts);
    assert.equal(record(attempts, undefined, false), attempts);
    assert.deepEqual(record(attempts, false, false), [true, false]);
    assert.equal(record(Array(50).fill(true), false, false).length, 50);
});

test('revisita exige evidência mínima e varia com a sequência observada', () => {
    assert.equal(shouldRevisit([false, false]), false);
    assert.equal(shouldRevisit([false, false, false]), true);
    assert.equal(shouldRevisit([true, true, true]), false);
});
