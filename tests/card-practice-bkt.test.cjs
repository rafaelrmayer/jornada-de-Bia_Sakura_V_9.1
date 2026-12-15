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

const {topics,recommend,progress}=require('../js/card-practice-bkt.js');
test('cada atividade tem três alternativas e uma resposta definida',()=>{
    assert.equal(new Set(topics.map(t=>t.id)).size,7);
    for(const t of topics){
        assert.equal(new Set(t.cards.map(c=>c.label)).size,3);
        assert.ok(t.cards[t.answer]&&t.hint&&t.prompt);
    }
});
test('revisão opcional separa históricos por atividade e respeita evidência mínima',()=>{
    assert.equal(recommend({water:[false],music:[false,false]}),undefined);
    assert.equal(recommend({water:[true,true,true],music:[false,false,false]}).id,'music');
});
test('comparação usa duas janelas completas e independentes',()=>{
    assert.equal(progress([true,false]).previous,null);
    assert.deepEqual(progress([...Array(5).fill(false),...Array(5).fill(true)]),
        {total:10,last:5,size:5,previous:0});
});
