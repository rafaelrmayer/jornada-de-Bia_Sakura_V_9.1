/* Recursos experimentais só em testes explícitos na máquina local. */
(function (root) {
    'use strict';
    const development = ['localhost', '127.0.0.1', '[::1]'].includes(root.location.hostname)
        && root.__BIA_ENABLE_ACCOUNT_TESTS__ === true
        && document.documentElement?.dataset?.releasePilot !== 'true'
        && document.documentElement?.dataset?.releaseStore !== 'true';
    root.JBReleasePrivacy = Object.freeze({ development });
    const account = document.querySelector('[aria-labelledby="dataAccountTitle"]');
    const sharing = document.querySelector('.support-sharing');
    const lab = document.getElementById('experimentalCardsAdmin');
    if (development) {
        for (const element of [account, sharing]) {
            if (element) { element.hidden = false; element.removeAttribute('inert'); }
        }
        lab?.removeAttribute('inert');
    } else {
        for (const element of [account, sharing, lab]) element?.remove();
    }
})(window);
