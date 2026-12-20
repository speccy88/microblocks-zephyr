// SPDX-License-Identifier: MPL-2.0
// The launcher owns no project or connection; native links open separate tabs.
(() => {
    'use strict';
    const requested = new URLSearchParams(location.search).get('board');
    for (const choice of document.querySelectorAll('.board-choice')) {
        if (choice.dataset.board === requested) choice.setAttribute('aria-current', 'true');
    }

    // Decorative line symbols are intentionally separate from capability data.
    const symbols = {
        'fruit-jam': 'M7 6h10q3 0 4 4l1 7q0 3-3 2l-4-4H9l-4 4q-3 1-3-2l1-7q1-4 4-4ZM6 11h4M8 9v4m7-1h.1M18 10h.1',
        waveshare: 'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm4 17h8M12 18v3M6 13l3-4 3 3 5-5',
        esp32p4: 'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Zm12 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
        propeller2: 'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
        'xrp-rp2350': 'M6 6h12v12H6ZM2 8h4v8H2Zm16 0h4v8h-4ZM9 3v3m6-3v3M10 10h4m-2 4v4',
        'raspberry-pi5': 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM6 8h6v6H6Zm11-1h5v4h-5Zm0 7h5v3h-5ZM6 17h.1M9 17h.1M12 17h.1',
        microduck: 'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2Zm7 0V3H9M8 11v2m8-2v2M9 16h6M1 11v4m22-4v4',
        unoq: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm2 4 3 3-3 3m6 0h5'
    };
    for (const card of document.querySelectorAll('.board-card')) {
        const path = symbols[card.dataset.boardCard];
        if (path) card.insertAdjacentHTML('afterbegin',
            '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>');
    }

    const iOS = /iPhone|iPod|iPad/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iOS && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) {
        document.getElementById('ios-install').hidden = false;
    }

    if (!/^fr(?:-|$)/i.test(navigator.language)) return;
    document.documentElement.lang = 'fr';
    document.querySelector('nav').setAttribute('aria-label', 'Navigation principale');
    for (const node of document.querySelectorAll('[data-fr]')) node.textContent = node.dataset.fr;
    const methods = {
        'SWD installation guide': 'Installation par SWD',
        'USB installation guide': 'Installation par USB',
        'Revision-specific USB guide': 'Guide USB selon la révision',
        'USB RAM / flash · Edge32 tested': 'RAM ou flash par USB · Edge32 testé',
        'Production-board SWD guide': 'SWD pour la carte de série',
        'Linux source installer': 'Installation sous Linux depuis les sources',
        'Commissioning guide; hardware pending': 'Mise en service à valider sur le robot',
        'App Lab guide; editor reference only': 'Guide App Lab · éditeur de référence'
    };
    for (const card of document.querySelectorAll('.board-card')) {
        const name = card.querySelector('h2').textContent;
        const method = card.querySelector('.board-method');
        if (methods[method.textContent]) method.textContent = methods[method.textContent];
        else method.lang = 'en';
        const editor = card.querySelector('.board-choice');
        const install = card.querySelector('.board-install');
        editor.textContent = 'Ouvrir l’éditeur';
        const installer = install.textContent === 'Install SmallVM';
        install.textContent = installer ? 'Installer' : 'Guide';
        editor.setAttribute('aria-label', editor.textContent + ' pour ' + name);
        install.setAttribute('aria-label', (installer ? 'Installer SmallVM' : 'Guide d’installation') + ' pour ' + name);
    }
})();
