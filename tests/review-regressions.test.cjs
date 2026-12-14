const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = name => fs.readFileSync(path.join(__dirname, '../js', name), 'utf8');
const app = source('app.js');

test('uma falha no meio da restauração preserva dados anteriores e remove novas chaves', () => {
    const stored = new Map([['symbolsData', 'originais'], ['selectedVoice', 'voz original']]);
    const localStorage = {
        getItem: key => stored.get(key) ?? null,
        setItem(key, value) {
            if (key === 'selectedVoice' && value === 'voz nova') throw new Error('quota');
            stored.set(key, value);
        },
        removeItem: key => stored.delete(key),
    };
    const context = vm.createContext({localStorage, window: {}});
    vm.runInContext(source('module-data.js'), context);
    vm.runInContext(source('storage.js'), context);
    const storage = context.window.StorageService;
    assert.throws(
        () => storage.restoreBackup({symbolsData: 'novos', myCommunicationData: 'novo'}, {selectedVoice: 'voz nova'}),
        {code: 'BACKUP_WRITE_FAILED'},
    );
    assert.deepEqual([...stored], [['symbolsData', 'originais'], ['selectedVoice', 'voz original']]);
    storage.restoreBackup({symbolsData: 'novos'}, {selectedVoice: 'voz local'});
    assert.deepEqual([...stored], [['symbolsData', 'novos'], ['selectedVoice', 'voz local']]);
});

test('a exclusão mantém o cartão e informa falha se a gravação não ocorrer', () => {
    const toasts = [];
    const context = vm.createContext({
        symbolsData: [{id: 1, label: 'Cartão'}],
        requireAdminAccess: () => true,
        confirm: () => true,
        StorageService: {setItem: () => false},
        showToast: message => toasts.push(message),
    });
    const start = app.indexOf('        function deleteSymbol(');
    const end = app.indexOf('\n        }', start) + '\n        }'.length;
    vm.runInContext(app.slice(start, end) + '\ndeleteSymbol(1);', context);
    assert.equal(context.symbolsData.length, 1);
    assert.match(toasts[0], /Não foi possível excluir/);
});

test('Escape fecha o diálogo sem apagar a frase e Enter fica com o controle em foco', () => {
    let handler;
    let active = true;
    let cleared = 0;
    const context = vm.createContext({
        document: {
            getElementById: () => null,
            addEventListener: (_, callback) => { handler = callback; },
        },
        contactModal: null,
        symbolModal: {classList: {contains: () => active}},
        allergiesModal: null,
        closeGuardianModal() {},
        closeContactModal() {},
        closeSymbolModal() { active = false; },
        closeAllergiesModal() {},
        clearMessage() { cleared += 1; },
    });
    const start = app.indexOf("        document.addEventListener('keydown', (e) => {\n            const dialogs");
    vm.runInContext(app.slice(start, app.indexOf('        fabMain.addEventListener', start)), context);
    handler({key: 'Enter'});
    assert.equal(active, true);
    handler({key: 'Escape', preventDefault() {}});
    assert.equal(active, false);
    assert.equal(cleared, 0);
    handler({key: 'Escape'});
    assert.equal(cleared, 1);
});
