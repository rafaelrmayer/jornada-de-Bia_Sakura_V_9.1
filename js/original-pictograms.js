/* Imagens padrão para cartões com rótulo original. */
(function(root) {
    'use strict';
    const cards = {
        agua: ['Beber água', 'assets/pequenas-girafas/agua-copo.svg'],
        banheiro: ['Banheiro', 'assets/pictogramas/banheiro.svg'],
        dormir: ['Dormir', 'assets/pictogramas/dormir.svg'],
        brincar: ['Brincar', 'assets/pictogramas/brincar.svg'],
    };
    function originalPicture(symbol) {
        const entry = Object.hasOwn(cards, symbol?.id) ? cards[symbol.id] : null;
        return entry && symbol.label === entry[0] ? entry[1] : null;
    }
    if (typeof module !== 'undefined') module.exports = originalPicture;
    else root.JBOriginalPictogram = originalPicture;
})(typeof window === 'undefined' ? globalThis : window);
