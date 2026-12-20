// SPDX-License-Identifier: MPL-2.0
// Local Boardie panel. Use the pinned MicroBlocks compiler, connection,
// message parser and code manager, including the ordinary Run/Stop buttons.
(() => {
    'use strict';
    const board = MB.boardie;
    const link = MB_connection;
    const active = () => !!board.isOpen;
    const linked = () => active() && !board.isOpening && link.portName === 'boardie' &&
        link.port?.boardieFrame === board.iframe && link.connectedToBoard() &&
        link.boardType === 'Boardie' && link.vmVersion === 430;
    const t = (en, fr) => GetText.currentLocale.startsWith('fr') ? fr : en;
    const title = () => t('Simulator', 'Simulateur');
    const notify = () => window.dispatchEvent(new Event('simulatorchange'));
    const $ = selector => board.element.querySelector(selector);
    let opened, resolveOpen, timeout, originator, demoProject;
    let adding = false;
    const ready = () => !adding && linked();
    function empty() {
        const main = MB_editor.project.main;
        return !world.hand.children.length && !main.scripts.length && !main.functions.length && !main.variableNames.length &&
            !MB_editor.scriptsPane().children.some(m => m instanceof BlockMorph);
    }
    function label(node, text) {
        node.setAttribute('aria-label', text);
        node.title = text;
    }
    function refresh() {
        if (!active()) return;
        const panel = board.element;
        const folded = panel.classList.contains('sim-folded');
        const large = panel.classList.contains('sim-large');
        panel.setAttribute('aria-label', title());
        $('.sim-name').textContent = title();
        $('.sim-state').textContent = board.isOpening ? t('Loading…', 'Chargement…') : 'Boardie · VM 430';
        label($('.sim-fold'), folded ? t('Show simulator', 'Afficher le simulateur') :
            t('Minimize simulator', 'Réduire le simulateur'));
        $('.sim-fold').setAttribute('aria-expanded', String(!folded));
        label($('.sim-size'), large ? t('Compact display', 'Écran compact') : t('Enlarge display', 'Agrandir l’écran'));
        label($('.sim-close'), t('Close simulator', 'Fermer le simulateur'));
        board.iframe.title = t('Virtual display', 'Écran de la carte virtuelle');
        panel.querySelectorAll('[data-button]').forEach(button => {
            label(button, t('Button ', 'Bouton ') + button.textContent);
            button.disabled = board.isOpening || adding;
        });
        const demo = $('.sim-example');
        demo.hidden = !adding && !empty();
        demo.disabled = board.isOpening || adding;
        demo.textContent = adding ? t('Loading example…', 'Préparation de l’exemple…') :
            t('Try an example', 'Essayer un exemple');
        $('.sim-note').hidden = !demo.hidden;
        $('.sim-note').textContent = demoProject === MB_editor.project ?
            t('Press A or B to change the image.', 'Appuie sur A ou B pour changer l’image.') :
            t('Pins and sensors are not simulated.', 'Les broches et les capteurs ne sont pas simulés.');
    }

    function fold(value) {
        board.element.classList.toggle('sim-folded', value);
        refresh();
        notify();
    }

    // Include taps shorter than a single 60 Hz VM step, pointer cancellation,
    // multi-touch (A + B), keyboard activation and assistive click events.
    function bindButton(button) {
        const code = {a: 65, b: 66, ab: 84}[button.dataset.button];
        const frame = board.iframe;
        let down, release;
        function press() {
            clearTimeout(release);
            down = performance.now();
            board.press(code, true);
        }
        function lift() {
            if (down == null) return;
            release = setTimeout(() => {
                if (frame === board.iframe) board.unpress(code, true);
            }, Math.max(0, 85 - (performance.now() - down)));
            down = null;
        }
        button.onpointerdown = event => {
            if (event.button !== 0) return;
            button.setPointerCapture(event.pointerId);
            press();
        };
        button.onlostpointercapture = button.onpointerup = button.onpointercancel = lift;
        button.onclick = event => { if (event.detail === 0) { press(); lift(); } };
    }

    function makePanel() {
        const panel = document.createElement('section');
        panel.id = 'mb-simulator';
        panel.className = 'boardie';
        panel.innerHTML = `
            <header>
                <div class="sim-id"><strong class="sim-name"></strong>
                    <span class="sim-state" role="status"></span></div>
                <button type="button" class="sim-size">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5m0 6v5h-5M9 20H4v-5"/></svg>
                </button>
                <button type="button" class="sim-fold" aria-controls="sim-content">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>
                </button>
                <button type="button" class="sim-close">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
                </button>
            </header>
            <div id="sim-content">
                <div class="sim-device">
                    <div class="sim-bezel">
                        <iframe id="mb-simulator-screen" width="240" height="240"
                            allow="camera 'none'; microphone 'none'; geolocation 'none'"></iframe>
                    </div>
                    <div class="sim-keys">
                        <button type="button" data-button="a">A</button>
                        <button type="button" data-button="b">B</button>
                        <button type="button" data-button="ab">A+B</button>
                    </div>
                    <span class="audio" aria-hidden="true"></span>
                </div>
                <button type="button" class="sim-example"></button>
                <p class="sim-note"></p>
            </div>`;
        board.element = panel;
        board.iframe = $('#mb-simulator-screen');
        board.iframe.src = 'simulator/vm.html';
        $('.sim-close').onclick = close;
        $('.sim-fold').onclick = () => fold(!panel.classList.contains('sim-folded'));
        $('.sim-size').onclick = () => { panel.classList.toggle('sim-large'); refresh(); };
        $('.sim-example').onclick = example;
        panel.querySelectorAll('[data-button]').forEach(bindButton);
        refresh();
        document.body.append(panel);
    }

    function close() {
        if (!active()) return;
        const ownsPort = link.port?.boardieFrame === board.iframe;
        const restoreFocus = board.element.contains(document.activeElement);
        clearTimeout(timeout);
        board.iframe.contentWindow.audioContext?.close().catch(() => {});
        board.element.remove();
        board.element = board.iframe = null;
        board.isOpening = board.isOpen = false;
        board.files = Object.create(null);
        if (ownsPort) link.disconnect();
        if (restoreFocus) originator?.focus({preventScroll: true});
        resolveOpen(false);
        notify();
    }

    function failed(frame) {
        if (frame !== board.iframe) return;
        close();
        MB_editor.inform(t('Unable to start the simulator. Reload the editor while online and retry.',
            'Impossible de démarrer le simulateur. Reconnecte-toi à Internet et recharge l’éditeur.'));
    }

    function open() {
        if (active()) { fold(false); return opened; }
        if (link.port || MB_editor.readFromBoard || link.decompiler) {
            MB_editor.inform(t('Close the board connection or cancel the pending read first.',
                'Déconnecte la carte ou annule la lecture en attente.'));
            return Promise.resolve(false);
        }
        MB_editor.endOpenEdit();
        originator = document.activeElement;
        opened = new Promise(resolve => { resolveOpen = resolve; });
        board.isOpen = board.isOpening = true;
        board.files = Object.create(null);
        makePanel();
        const frame = board.iframe;
        timeout = setTimeout(() => failed(frame), 15000);
        link.connect('boardie', frame).catch(() => failed(frame));
        notify();
        return opened;
    }

    // Wait through the normal board handshake AND the initial download/reset.
    // Do not treat the existence of a frame as permission to run a project.
    const connected = link.justConnected.bind(link);
    link.justConnected = async function () {
        if (!active() || link.port?.boardieFrame !== board.iframe) return connected();
        const frame = board.iframe;
        clearTimeout(timeout); // Boardie replied. Large projects can take longer to sync.
        try {
            await connected();
            await link.sendQueue;
            if (frame !== board.iframe) return;
            board.isOpening = false;
            if (!linked()) return failed(frame);
            refresh();
            resolveOpen(true);
            notify();
        } catch { failed(frame); }
    };

    // These are the same block selectors that the editor pastes from .ubp
    // scripts. They are saved with the project, editable, and undo as a group.
    async function example() {
        if (adding || !empty()) return false;
        adding = true;
        const project = MB_editor.project;
        try {
            if (!await open() || !linked() || project !== MB_editor.project || !empty()) return false;
            if (MB_editor.undoStack.at(-1) !== project.codeString()) MB_editor.storeUndoState();
            const frame = board.iframe;
            demoProject = project;
            // Prefer the compact named image blocks from the standard LED
            // library. Keep the example self-contained when auto-load is off.
            const pictures = project.libraryNamed('LED Display')?.hasSpecFor('led_displayImage');
            const gap = pictures ? 95 : 165;
            await MB_editor.pasteScripts(`script 0 0 {
whenStarted
'[display:mbDisplay]' 4685802
}

script 0 165 {
whenButtonPressed 'A'
${pictures ? "led_displayImage 'happy'" : "'[display:mbDisplay]' 15237440"}
}

script 0 ${165 + gap} {
whenButtonPressed 'B'
${pictures ? "led_displayImage 'sad'" : "'[display:mbDisplay]' 18284864"}
}`, new Point(16, 20));
            if (!linked() || board.iframe !== frame || project !== MB_editor.project) return false;
            await MB_editor.startAll();
            return true;
        } catch (error) {
            MB_editor.reportError(error);
            return false;
        } finally {
            adding = false;
            refresh();
            if (linked() && demoProject === project && project === MB_editor.project && !empty()) {
                window.MicroBlocksIPhone?.gestures?.fit?.();
            }
            notify();
        }
    }

    MB_openBoardie = open;
    MB_closeBoardie = close;
    window.addEventListener('message', event => {
        if (active() && event.source === board.iframe.contentWindow && event.origin === location.origin &&
            event.data === 'mb-simulator-failed') failed(board.iframe);
    });
    // Safari may suspend Web Audio until the first deliberate tap.
    document.addEventListener('pointerdown', () => {
        const audio = board.iframe?.contentWindow.audioContext;
        if (audio?.state === 'suspended') audio.resume().catch(() => {});
    }, true);
    window.addEventListener('microblocks-mobile-assets', () => GetText.addLocalizable({localize: refresh}));
    document.addEventListener('scripts.undoAvailable', refresh);
    window.MicroBlocksSimulator = Object.freeze({
        active, ready, open, close, example,
        visible: () => active() && !board.element.classList.contains('sim-folded'),
        minimize: () => { if (active()) fold(true); },
        toggle: () => active() ? fold(!board.element.classList.contains('sim-folded')) : open()
    });
})();
