const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../js/app.js'), 'utf8');

function setup(saved, available, localOnly = false, authorized = false) {
  let voices = available;
  const select = {
    value: 'default', options: [], dataset: {localOnly: String(localOnly)},
    set innerHTML(value) { this.options = [{value: 'default'}]; this.value = 'default'; },
    appendChild(option) { this.options.push(option); }
  };
  const writes = [];
  const context = vm.createContext({
    voiceSelect: select, currentVoice: null,
    StorageService: {getItem: key => key === 'onlineVoiceAllowedV1' ? String(authorized) : saved, setItem: (...args) => writes.push(args)},
    window: {speechSynthesis: {getVoices: () => voices}},
    document: {createElement: () => ({})},
    updateVoiceQuality() {}
  });
  vm.runInContext(source.slice(source.indexOf('        function voiceScore('), source.indexOf('        function getSelectedVoice(')), context);
  return {select, writes, load: () => context.loadVoices(), setVoices: value => {voices = value;}};
}
const localVoice = {name: 'Português do aparelho', lang: 'pt-BR', localService: true};

test('restaura a voz local na primeira carga e nas atualizações', () => {
  const app = setup(localVoice.name, [localVoice]);
  app.load(); assert.equal(app.select.value, localVoice.name);
  app.load(); assert.equal(app.select.value, localVoice.name);
  assert.deepEqual(app.writes, []);
});
test('preserva a preferência enquanto as vozes ainda estão carregando', () => {
  const app = setup(localVoice.name, []);
  app.load(); assert.equal(app.select.value, 'default');
  app.setVoices([localVoice]); app.load();
  assert.equal(app.select.value, localVoice.name);
  assert.deepEqual(app.writes, []);
});
test('respeita a seleção automática do navegador', () => {
  const app = setup('default', [localVoice]);
  app.load(); assert.equal(app.select.value, 'default');
});
test('voz online não é padrão e preferência antiga não concede autorização', () => {
  for (const saved of [null, 'edge-francisca']) {
    const app = setup(saved, [localVoice]);
    app.load(); assert.equal(app.select.value, 'default');
  }
  const app = setup('edge-francisca', [localVoice], false, true);
  app.load(); assert.equal(app.select.value, 'edge-francisca');
});
test('vozes remotas do navegador não são oferecidas', () => {
  const app = setup('remota', [localVoice, {name:'remota',localService:false,lang:'pt-BR'}]);
  app.load(); assert.equal(app.select.value,'default');
  assert.deepEqual(app.select.options.map(o => o.value), ['default','edge-francisca',localVoice.name]);
});

test('o piloto oferece somente vozes locais, mesmo com Francisca salva', () => {
  const local = {...localVoice, localService: true};
  const app = setup('edge-francisca', [local, {name: 'Voz remota', lang: 'pt-BR', localService: false}], true);
  app.load();
  assert.equal(app.select.value, 'default');
  assert.deepEqual(app.select.options.map(option => option.value), ['default', local.name]);
});
