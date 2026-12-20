// SPDX-License-Identifier: MIT
// The web app can be installed without a service worker. Signal offline
// readiness only once the complete editor has finished installing.
(() => {
    'use strict';
    const copy = {
        fr: {
            title: 'Installer MicroBlocks', close: 'Fermer',
            apple: ['Dans Safari, touche « Partager » dans la barre ou le menu de la page.',
                    'Choisis « Sur l’écran d’accueil ».',
                    'Active « Ouvrir comme app web » si l’option apparaît, puis touche « Ajouter ».'],
            other: 'Dans le menu du navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil » si cette option est offerte.',
            initial: 'Ouvre l’app une première fois avec une connexion Internet.',
            pending: 'Préparation du mode hors ligne…', ready: 'Éditeur disponible hors ligne.',
            unavailable: 'Le mode hors ligne est indisponible. Vérifie la connexion et l’espace de stockage.'
        },
        en: {
            title: 'Install MicroBlocks', close: 'Close',
            apple: ['In Safari, tap Share in the toolbar or page menu.', 'Choose Add to Home Screen.',
                    'Enable Open as Web App if shown, then tap Add.'],
            other: 'In the browser menu, choose Install app or Add to Home Screen if available.',
            initial: 'Open the app once with an internet connection.',
            pending: 'Preparing offline access…', ready: 'Editor available offline.',
            unavailable: 'Offline mode unavailable. Check the connection and free storage.'
        },
        de: {
            title: 'MicroBlocks installieren', close: 'Schließen',
            apple: ['Tippe in Safari in der Symbolleiste oder im Seitenmenü auf „Teilen“.', 'Wähle „Zum Home-Bildschirm“.',
                    'Aktiviere „Als Web-App öffnen“, falls verfügbar, und tippe auf „Hinzufügen“.'],
            other: 'Wähle im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“, falls verfügbar.',
            initial: 'Öffne die App zum ersten Mal mit Internetverbindung.',
            pending: 'Offlinezugriff wird vorbereitet…', ready: 'Editor offline verfügbar.',
            unavailable: 'Offlinemodus nicht verfügbar. Überprüfe die Verbindung und den Speicherplatz.'
        },
        es: {
            title: 'Instalar MicroBlocks', close: 'Cerrar',
            apple: ['En Safari, toca Compartir en la barra o en el menú de la página.', 'Elige Añadir a pantalla de inicio.',
                    'Activa Abrir como app web si aparece y toca Añadir.'],
            other: 'En el menú del navegador, elige Instalar aplicación o Añadir a pantalla de inicio si está disponible.',
            initial: 'Abre la app por primera vez con conexión a internet.',
            pending: 'Preparando el acceso sin conexión…', ready: 'Editor disponible sin conexión.',
            unavailable: 'Modo sin conexión no disponible. Comprueba la conexión y el espacio libre.'
        }
    };
    const state = document.documentElement.dataset;
    state.pwa = 'pending';
    function status(value) {
        state.pwa = value;
        const output = document.getElementById('pwa-status');
        if (output) output.textContent = copy[output.lang][value];
    }

    let prompt;
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        prompt = event;
    });
    window.addEventListener('appinstalled', () => {
        prompt = null;
        const button = document.getElementById('iphone-install');
        if (button) button.hidden = true;
    });

    async function showInstall() {
        if (prompt) {
            const native = prompt;
            prompt = null;
            try { await native.prompt(); return; } catch { /* fall back to browser instructions */ }
        }
        const lang = document.documentElement.lang.split('-')[0];
        const t = copy[lang] || copy.en;
        const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const sheet = document.createElement('dialog');
        sheet.id = 'pwa-install';
        sheet.lang = copy[lang] ? lang : 'en';
        sheet.setAttribute('aria-labelledby', 'pwa-title');
        sheet.innerHTML = '<header><img width="42" height="42" src="icons/blocks-180.png" alt="">' +
            '<h2 id="pwa-title"></h2></header><section></section><p></p><p id="pwa-status" role="status"></p>' +
            '<form method="dialog"><button autofocus></button></form>';
        const section = sheet.querySelector('section');
        sheet.querySelector('h2').textContent = t.title;
        sheet.querySelector('button').textContent = t.close;
        if (apple) {
            const steps = document.createElement('ol');
            for (const label of t.apple) {
                const step = document.createElement('li');
                step.textContent = label;
                steps.append(step);
            }
            section.append(steps);
        } else section.textContent = t.other;
        sheet.querySelector('p').textContent = t.initial;
        sheet.querySelector('#pwa-status').lang = sheet.lang;
        MB_editor.endOpenEdit();
        const previous = MB.delegateKeyboardEvents;
        MB.delegateKeyboardEvents = true;
        sheet.addEventListener('close', () => {
            MB.delegateKeyboardEvents = previous;
            sheet.remove();
            document.getElementById('iphone-menu')?.focus({preventScroll: true});
        });
        document.body.append(sheet);
        status(state.pwa);
        sheet.showModal();
    }
    window.MicroBlocksPWA = {showInstall};

    // Register after startup to avoid competing with the initial UI download.
    window.addEventListener('microblocks-mobile-assets', async () => {
        if (!navigator.serviceWorker || !window.DecompressionStream) return status('unavailable');
        try {
            const registration = await navigator.serviceWorker.register('./mobile-worker.js', {
                scope: './', updateViaCache: 'none'
            });
            const installing = registration.installing;
            installing?.addEventListener('statechange', () => {
                if (installing.state === 'redundant' && !registration.active) status('unavailable');
            });
            if (!registration.active && !installing && !registration.waiting) return status('unavailable');
            await navigator.serviceWorker.ready;
            status('ready');
        } catch { status('unavailable'); }
    }, {once: true});
})();
