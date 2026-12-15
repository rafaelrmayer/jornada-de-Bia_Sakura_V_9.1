// Os modelos experimentais só produzem observações. Nenhuma fala sai deste worker.
self.window = self;
importScripts('learning.js','context-records.js','random-forest.js','neural-assistant.js','rf-evaluation.js');
let forest, network;
self.onmessage = ({data}) => {
    const {records, key, id, evaluation} = data;
    if (evaluation) {
        const engine = new JornadaRFEvaluation();
        const info = engine.begin(records, evaluation);
        postMessage({info, pending:engine.pending});
        return;
    }
    if (records) {
        forest = new JornadaRandomForest({trees:21, seed:731});
        network = new JornadaNeuralAssistant();
        if (!forest.train(records).ready) forest = null;
        if (!network.train(records).ready) network = null;
    }
    postMessage({id, rf:forest?.predict(key)?.text, nn:network?.predict(key)?.text});
};
