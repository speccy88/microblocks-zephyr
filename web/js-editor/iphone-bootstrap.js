// SPDX-License-Identifier: MPL-2.0
// iPhone chrome around the unmodified, pinned MicroBlocks JS editor.
(() => {
    'use strict';
    let address = '', blocksVisible = false, profiles = [], lastPort = null, connectingPort = null;
    MicroBlocksIPhone.installCompiler(MB_Compiler);
    const browser = window.MicroBlocksBrowser;
    MicroBlocksIPhone.install(MB_CommPort, () => address, browser ? () => browser.bridge : undefined);
    const piSession = browser?.runtime === 'board' && browser.board === 'pi5';
    const native = () => window.webkit?.messageHandlers?.microblocks;
    // Stock icon labels are literal English. The phone displays them as menu
    // captions too. Keep them bound to GetText without changing pinned assets.
    const phoneStrings = {
        fr: {'Settings':'Paramètres', 'Project':'Projet', 'Menu':'Menu', 'Blocks':'Blocs', 'Pan workspace':'Déplacer la zone de travail', 'Connect board':'Connecter la carte', 'Save project':'Enregistrer le projet', 'Hide controls':'Masquer les commandes', 'Show controls':'Afficher les commandes', 'View tools':'Outils de vue', 'Workspace zoom':'Zoom de la zone de travail', 'Offline editing':'Édition hors ligne', 'Desktop editor':'Éditeur pour ordinateur', 'Graph':'Graphique', 'Stop scripts':'Arrêter les scripts', 'Programming workspace':'Zone de programmation', 'Resize palette':'Redimensionner la palette', 'Wide palette':'Élargir la palette', 'Close connection sheet':'Fermer la connexion', 'Close':'Fermer', 'Program over Wi-Fi':'Programmer par Wi-Fi', 'Board IP address':'Adresse IP de la carte', 'Close link':'Fermer la liaison', 'Open board website':'Ouvrir le site de la carte', 'Waiting for board reply.':'En attente de la carte.', 'Connecting to board.':'Connexion à la carte.'},
        de: {'Settings':'Einstellungen', 'Project':'Projekt', 'Menu':'Menü', 'Blocks':'Blöcke', 'Pan workspace':'Arbeitsbereich verschieben', 'Connect board':'Board verbinden', 'Save project':'Projekt speichern', 'Hide controls':'Bedienelemente ausblenden', 'Show controls':'Bedienelemente anzeigen', 'View tools':'Ansichtswerkzeuge', 'Workspace zoom':'Arbeitsbereich-Zoom', 'Offline editing':'Offline bearbeiten', 'Desktop editor':'Desktop-Editor', 'Graph':'Diagramm', 'Stop scripts':'Skripte stoppen', 'Programming workspace':'Programmierbereich', 'Resize palette':'Palette vergrößern oder verkleinern', 'Wide palette':'Palette verbreitern', 'Close connection sheet':'Verbindung schließen', 'Close':'Schließen', 'Program over Wi-Fi':'Über WLAN programmieren', 'Board IP address':'IP-Adresse des Boards', 'Close link':'Verbindung trennen', 'Open board website':'Board-Webseite öffnen', 'Waiting for board reply.':'Warte auf Antwort des Boards.', 'Connecting to board.':'Verbindung zum Board wird hergestellt.'},
        es: {'Settings':'Ajustes', 'Project':'Proyecto', 'Menu':'Menú', 'Blocks':'Bloques', 'Pan workspace':'Desplazar el área de trabajo', 'Connect board':'Conectar placa', 'Save project':'Guardar proyecto', 'Hide controls':'Ocultar controles', 'Show controls':'Mostrar controles', 'View tools':'Herramientas de vista', 'Workspace zoom':'Zoom del área de trabajo', 'Offline editing':'Edición sin conexión', 'Desktop editor':'Editor de escritorio', 'Graph':'Gráfico', 'Stop scripts':'Detener programas', 'Programming workspace':'Área de programación', 'Resize palette':'Cambiar el ancho de la paleta', 'Wide palette':'Ampliar la paleta', 'Close connection sheet':'Cerrar conexión', 'Close':'Cerrar', 'Program over Wi-Fi':'Programar por Wi-Fi', 'Board IP address':'Dirección IP de la placa', 'Close link':'Cerrar enlace', 'Open board website':'Abrir el sitio de la placa', 'Waiting for board reply.':'Esperando respuesta de la placa.', 'Connecting to board.':'Conectando con la placa.'}
    };
    const hint = 'Drag the background to pan. Pinch to zoom, or use − and +. Drag a block to move it.';
    const lock = 'Pan without moving blocks';
    Object.assign(phoneStrings.fr, {
        [hint]: 'Glisse sur le fond pour déplacer la vue. Pince ou utilise − et + pour zoomer. Glisse un bloc pour le déplacer.',
        [lock]: 'Déplacer la vue sans bouger les blocs',
        'Resume editing':'Reprendre la modification', 'Install the app':'Installer l’application',
        'Simulator':'Simulateur', 'Zoom in':'Agrandir', 'Zoom out':'Réduire', 'Fit scripts':'Cadrer les blocs',
        'Reset to 100%':'Revenir à 100 %', 'All categories':'Toutes les catégories', 'Add':'Ajouter', 'Add a block':'Ajouter un bloc',
        'Add a block without dragging':'Ajouter un bloc sans glisser',
        'No blocks in this category.':'Aucun bloc dans cette catégorie.', 'All':'Tout',
        'Start':'Démarrer', 'Stop':'Arrêter', 'Undo':'Annuler', 'Redo':'Rétablir',
        'New project':'Nouveau projet', 'Choose blocks':'Choisir des blocs', 'Try an example':'Essayer un exemple',
        'Choose a category, then drag a block into the workspace.':'Choisis une catégorie, puis glisse un bloc dans l’espace de travail.',
        'Board':'Carte', 'Connect':'Connecter', 'Open project':'Ouvrir un projet',
        'Wi-Fi board':'Carte Wi-Fi', 'Board website':'Site de la carte',
        'Join the same network as your board. Its MicroBlocks Wi-Fi firmware must already be installed.':
            'Connecte-toi au réseau Wi-Fi de la carte. Le micrologiciel MicroBlocks avec Wi-Fi doit déjà être installé.',
        'Join the same network as your Raspberry Pi. Its SmallVM session must already be running.':
            'Connecte-toi au réseau du Raspberry Pi. Sa session SmallVM doit déjà être démarrée.',
        'Connect directly to the Pi over the local network or configured Tailscale site. Keep this page in the foreground while programming.':
            'Utilise le réseau local ou le site Tailscale configuré pour le Pi. Garde cette page au premier plan pendant la programmation.',
        'Use the simulator without hardware. To program a Wi-Fi board, open its local website.':
            'Utilise le simulateur sans carte. Pour programmer une carte Wi-Fi, ouvre son site local.',
        'Safari on iPhone cannot connect to the USB port or Bluetooth here.':
            'Safari ne peut pas se connecter au port USB ni au Bluetooth ici.',
        'Close connection sheet':'Fermer le panneau de connexion'
    });
    Object.assign(phoneStrings.es, {
        [hint]: 'Arrastra el fondo para desplazar la vista. Pellizca o usa − y + para el zoom. Arrastra un bloque para moverlo.',
        [lock]: 'Desplazar la vista sin mover bloques', 'Resume editing':'Volver a editar', 'Simulator':'Simulador',
        'Add':'Añadir', 'Add a block':'Añadir un bloque', 'Add a block without dragging':'Añadir un bloque sin arrastrar', 'All':'Todo', 'All categories':'Todas las categorías', 'Fit scripts':'Ajustar bloques', 'Reset to 100%':'Volver al 100 %',
        'New project':'Nuevo proyecto', 'Choose blocks':'Elegir bloques', 'Try an example':'Probar un ejemplo',
        'Choose a category, then drag a block into the workspace.':'Elige una categoría y arrastra un bloque al espacio de trabajo.',
        'Install the app':'Instalar la aplicación'
    });
    Object.assign(phoneStrings.de, {
        [hint]: 'Ziehe den Hintergrund zum Verschieben. Zum Zoomen zwei Finger oder − und + verwenden.',
        [lock]: 'Ansicht ohne Blöcke verschieben', 'Resume editing':'Weiter bearbeiten', 'Simulator':'Simulator',
        'Add':'Einfügen', 'Add a block':'Block einfügen', 'Add a block without dragging':'Block ohne Ziehen einfügen', 'All':'Alle', 'All categories':'Alle Kategorien', 'Fit scripts':'Blöcke einpassen', 'Reset to 100%':'Zurück auf 100 %',
        'New project':'Neues Projekt', 'Choose blocks':'Blöcke wählen', 'Try an example':'Beispiel testen',
        'Choose a category, then drag a block into the workspace.':'Wähle eine Kategorie und ziehe einen Block in den Arbeitsbereich.',
        'Install the app':'App installieren'
    });
    const translate = key => phoneStrings[GetText.currentLocale]?.[key] || GetText.localize(key);
    const exports = new Map();
    const receive = MicroBlocksIPhone.receive;
    MicroBlocksIPhone.receive = event => {
        if (event.type === 'exported') {
            const done = exports.get(event.id);
            if (done) { exports.delete(event.id); done(event.saved ? {name: event.name, downloaded: true} : null); }
        } else receive(event);
    };
    // Preserve upstream save/cancel/unsaved behavior, including file naming.
    const save = MB_Editor.prototype.saveFileWithDialog;
    MB_Editor.prototype.saveFileWithDialog = function (data, name, kind, mime) {
        if (!native() || typeof data !== 'string') return save.call(this, data, name, kind, mime);
        if (new TextEncoder().encode(data).length > 4 * 1024 * 1024) {
            return Promise.reject(new Error('Project exceeds the 4 MiB iPhone export limit'));
        }
        return new Promise((resolve, reject) => {
            const id = 'export-' + Date.now();
            exports.set(id, resolve);
            try { native().postMessage({type: 'export', id, name, text: data}); }
            catch (error) { exports.delete(id); reject(error); }
        });
    };

    window.addEventListener(browser?.startupEvent || 'DOMContentLoaded', async () => {
        const locale = navigator.language?.split('-')[0];
        if (phoneStrings[locale] && !MB_editor.readUserPreferences().locale) {
            try { MB_editor.saveToUserPreferences('locale', locale); } catch (_) { /* Private mode. */ }
        }
        document.body.classList.add('touch-editor');
        const simulator = window.MicroBlocksSimulator;
        const toolbar = document.createElement('div');
        toolbar.className = 'iphone-toolbar';
        toolbar.setAttribute('aria-busy', 'true');
        const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
        const button = (id, label, path, state = '', caption = '') => '<button id="' + id + '" type="button" aria-label="' +
            label + '" title="' + label + '" ' + state + '>' + icon(path) + (caption ? '<span>' + caption + '</span>' : '') + '</button>';
        const menuPath = 'M4 6h16M4 12h16M4 18h16';
        const blocksPath = 'M3 4h6l2 2h3l2-2h5v6h-5l-2 2h-3l-2-2H3zM3 14h6l2 2h3l2-2h5v6H3z';
        const chipPath = 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3';
        toolbar.innerHTML = button('iphone-menu', 'Menu', menuPath, 'aria-expanded="false" aria-controls="iphone-menu-panel"') +
            '<span class="iphone-brand">MicroBlocks</span><span class="iphone-toolbar-spacer"></span>' +
            (simulator ? button('iphone-simulator', 'Simulator', chipPath, 'aria-pressed="false"', 'Simulator') : '') +
            button('iphone-connect', 'Connect board', 'M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0M9 16a4 4 0 0 1 6 0M12 20h.01');
        const readyControls = Array.from(toolbar.querySelectorAll('button'));
        readyControls.forEach(control => { control.disabled = true; });
        const ide = document.querySelector('[data-ide="ide"]');
        ide.prepend(toolbar);
        const menu = document.createElement('div');
        menu.id = 'iphone-menu-panel'; menu.className = 'iphone-menu-panel'; menu.hidden = true;
        menu.innerHTML = '<div id="iphone-original-menus"></div>' +
            '<button id="iphone-save" type="button">Save project</button>' +
            '<button id="iphone-hand" type="button" aria-pressed="false">' + lock + '</button>' +
            '<button id="iphone-focus" type="button">Hide controls</button>' +
            (window.MicroBlocksPWA && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches ?
                '<button id="iphone-install" type="button">Install the app</button>' : '') +
            '<p id="iphone-gesture-help">' + hint + '</p>' +
            '<span id="iphone-status" role="status" aria-live="polite">Offline editing</span>';
        ide.append(menu);
        const restore = document.createElement('div');
        restore.className = 'iphone-restore';
        restore.innerHTML = button('iphone-restore', 'Show controls', 'M4 6h16M4 12h16M4 18h16');
        restore.querySelector('button').disabled = true;
        readyControls.push(restore.querySelector('button'));
        ide.append(restore);
        const workspaceWrapper = document.querySelector('.workspace__canvas-wrapper');
        const tools = document.createElement('div');
        tools.className = 'iphone-view';
        tools.innerHTML = button('iphone-blocks', 'Blocks', blocksPath, 'aria-pressed="false"', 'Blocks') +
            button('iphone-add', 'Add a block without dragging', 'M5 12h14M12 5v14', 'aria-haspopup="dialog"', 'Add') +
            '<div id="iphone-zoom">' +
            button('iphone-minus', 'Zoom out', 'M5 12h14') +
            '<button id="iphone-view" type="button" aria-label="View tools" aria-describedby="iphone-zoom-status" aria-expanded="false" aria-controls="iphone-view-options"><span id="iphone-scale" aria-hidden="true">100%</span></button>' +
            button('iphone-plus', 'Zoom in', 'M5 12h14M12 5v14') +
            button('iphone-fit', 'Fit scripts', 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M9 9h6v6H9z') +
            '</div><output id="iphone-zoom-status" class="iphone-sr-only" role="status">Workspace zoom 100%</output>' +
            '<div id="iphone-view-options"><button id="iphone-reset" type="button">Reset to 100%</button></div>' +
            '<button id="iphone-unlock" type="button" hidden>Resume editing</button>';
        workspaceWrapper.append(tools);
        const welcome = document.createElement('section');
        welcome.id = 'iphone-welcome';
        welcome.hidden = true;
        welcome.innerHTML = '<div class="iphone-illustration" aria-hidden="true">' +
            '<svg viewBox="0 0 144 84"><g transform="rotate(-7 72 42)">' +
            '<path fill="#e39326" d="M18 21q26-22 54 0h41q5 0 5 5v14H63l-5 5H44l-5-5H18z"/>' +
            '<path fill="#5260c9" d="M18 44h19l5 5h18l5-5h60q5 0 5 5v15q0 5-5 5H65l-5 5H42l-5-5H18z"/>' +
            '<path stroke="#fff" stroke-linecap="round" stroke-width="4" d="M33 30h24m-24 28h46" opacity=".94"/>' +
            '<rect x="92" y="52" width="26" height="10" rx="5" fill="#f8fbff"/></g></svg></div>' +
            '<h1>New project</h1><p>Choose a category, then drag a block into the workspace.</p>' +
            '<button id="iphone-choose" type="button">Choose blocks</button>' +
            (simulator ? '<button id="iphone-example" type="button">Try an example</button>' : '');
        workspaceWrapper.append(welcome);
        const all = document.createElement('div');
        all.id = 'iphone-category-list';
        all.innerHTML = button('iphone-categories', 'All categories', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', 'aria-haspopup="dialog"', 'All');
        document.querySelector('.workspace').append(all);
        const chooser = document.createElement('dialog');
        chooser.className = 'iphone-sheet iphone-chooser';
        chooser.setAttribute('aria-labelledby', 'iphone-chooser-title');
        chooser.innerHTML = '<form method="dialog"><button class="iphone-dismiss">Close</button></form>' +
            '<h1 id="iphone-chooser-title">All categories</h1><div class="iphone-grid"></div>';
        document.body.append(chooser);
        tools.querySelectorAll('button').forEach(control => { control.disabled = true; readyControls.push(control); });
        const sheet = document.createElement('dialog');
        sheet.className = 'iphone-sheet iphone-connect-sheet';
        sheet.setAttribute('aria-labelledby', 'iphone-sheet-title');
        sheet.innerHTML = '<form method="dialog"><button class="iphone-dismiss" aria-label="Close connection sheet">Close</button></form>' +
            '<h1 id="iphone-sheet-title">Program over Wi-Fi</h1>' +
            '<p>Join the same network as your board. Its MicroBlocks Wi-Fi firmware must already be installed.</p>' +
            '<label for="iphone-board">Board</label><select id="iphone-board"></select>' +
            '<p id="iphone-board-note"></p><form id="iphone-address-form">' +
            '<label for="iphone-address">Board IP address</label>' +
            '<input id="iphone-address" type="text" inputmode="decimal" placeholder="192.168.1.42" autocomplete="off" autocapitalize="off" spellcheck="false" required>' +
            '<button id="iphone-open" type="submit">Connect</button></form>' +
            '<button id="iphone-close" type="button">Close link</button>' +
            '<p id="iphone-sheet-status" role="status"></p>' +
            '<p class="iphone-limit">USB-only boards, including Propeller 2, use the desktop editor. Bluetooth is planned.</p>';
        document.body.append(sheet);
        if (browser) {
            sheet.querySelector('.iphone-limit').textContent = browser.help();
            if (piSession) {
                sheet.querySelector('h1 + p').textContent = 'Join the same network as your Raspberry Pi. Its SmallVM session must already be running.';
            }
            if (browser.runtime === 'pages') {
                sheet.querySelector('h1').textContent = 'Wi-Fi board';
                sheet.querySelector('h1 + p').textContent = 'Use the simulator without hardware. To program a Wi-Fi board, open its local website.';
                sheet.querySelector('.iphone-limit').textContent = 'Safari on iPhone cannot connect to the USB port or Bluetooth here.';
                // Pages never opens a device socket. Keep the normal control
                // disabled, offering only the explicit local site link.
                sheet.querySelector('#iphone-open').hidden = true;
                sheet.querySelector('#iphone-close').hidden = true;
                const openBoard = document.createElement('button');
                openBoard.type = 'button'; openBoard.id = 'mobile-open-board'; openBoard.textContent = 'Open board website';
                sheet.querySelector('#iphone-address-form').append(openBoard);
                openBoard.onclick = () => {
                    try { location.href = browser.boardURL($('iphone-address').value); }
                    catch (error) { $('iphone-sheet-status').textContent = error.message; }
                };
            }
        }
        const $ = id => document.getElementById(id);
        const textKeys = new Map(), labelKeys = new Map();
        ['iphone-save', 'iphone-focus', 'iphone-status', 'iphone-gesture-help', 'iphone-sheet-title', 'iphone-open', 'iphone-close', 'mobile-open-board'].forEach(id => {
            const node = $(id); if (node) textKeys.set(node, node.textContent);
        });
        sheet.querySelectorAll('label, .iphone-dismiss').forEach(node => textKeys.set(node, node.textContent));
        document.querySelectorAll('.iphone-toolbar button, .iphone-view button[aria-label], #iphone-categories')
            .forEach(node => labelKeys.set(node, node.ariaLabel));
        document.querySelectorAll('#iphone-reset, #iphone-unlock, #iphone-install, #iphone-hand, ' +
            '#iphone-welcome h1, #iphone-welcome p, #iphone-welcome button, #iphone-chooser-title, .iphone-chooser .iphone-dismiss, ' +
            '#iphone-blocks span, #iphone-add span, #iphone-simulator span, #iphone-categories span, #iphone-sheet-title + p, #iphone-sheet-title ~ .iphone-limit')
            .forEach(node => textKeys.set(node, node.textContent));
        [restore.querySelector('button'), $('iphone-view')].forEach(node => labelKeys.set(node, node.ariaLabel));
        function refreshLanguage() {
            const desktop = $('mobile-desktop-editor'); if (desktop) textKeys.set(desktop, 'Desktop editor');
            document.querySelectorAll('#iphone-original-menus button, .iphone-toolbar button, #iphone-quick-stop, .iphone-dismiss, #iphone-palette-resize, #iphone-palette-wide, #canvas').forEach(node => {
                if (node.ariaLabel && !labelKeys.has(node)) labelKeys.set(node, node.ariaLabel);
            });
            textKeys.forEach((key, node) => { if (node.id !== 'iphone-status') node.textContent = translate(key); });
            labelKeys.forEach((key, node) => { node.ariaLabel = translate(key); node.title = translate(key); });
            if (profiles.length) profileChanged();
            $('iphone-zoom-status').textContent = translate('Workspace zoom') + ' ' + Math.round(MB_editor.blockSize || 100) + '%';
            document.documentElement.lang = GetText.currentLocale;
            if (!lastPort?.error && !MB_connection.port?.iphonePort) $('iphone-status').textContent = translate('Offline editing');
        }
        GetText.addLocalizable({localize: refreshLanguage});
        let previousKeyboardDelegate = false;
        function closeMenu() {
            menu.hidden = true; $('iphone-menu').setAttribute('aria-expanded', 'false');
            if (typeof Menus !== 'undefined') Menus.close();
        }
        const showSheet = () => {
            closeMenu();
            // Follow the editor's HTML-dialog keyboard contract. Morphic's
            // hidden textarea must not reclaim the keys from this form.
            MB_editor.endOpenEdit();
            previousKeyboardDelegate = MB.delegateKeyboardEvents;
            MB.delegateKeyboardEvents = true;
            sheet.showModal();
        };
        sheet.addEventListener('focusin', () => { MB.delegateKeyboardEvents = true; });
        sheet.addEventListener('close', () => {
            MB.delegateKeyboardEvents = previousKeyboardDelegate;
            if (connectingPort) { MB_connection.disconnect(); connectingPort = null; }
            profileChanged();
        });
        // The 3.0 editor calls the transport and firmware objects directly.
        // Route desktop connection commands to the phone sheet, before any
        // asynchronous profile fetch. The Wi-Fi path keeps the stock handshake.
        const connect = MB_connection.connect.bind(MB_connection);
        MB_connection.connect = async (type, frame) => {
            if (type === 'iphone-wifi' || (type === 'boardie' && simulator?.active() && frame === MB.boardie.iframe)) {
                return connect(type, frame);
            }
            if (!sheet.open) showSheet();
        };
        // A v430 version reply arrives before the editor's initial download
        // and system reset. Do not let Run race that reset after a reconnect.
        const syncing = new WeakSet();
        const justConnected = MB_connection.justConnected.bind(MB_connection);
        MB_connection.justConnected = async () => {
            const port = MB_connection.port;
            syncing.add(port);
            try {
                await justConnected();
                await MB_connection.sendQueue;
            } finally {
                syncing.delete(port);
            }
        };
        const desktopOnly = () => MB_editor.inform('Use the desktop USB editor to manage board firmware.');
        MB_Firmware.installVM = async erase => {
            if (!erase && browser?.board === 'pi5' && window.MicroBlocksPiUpdates) {
                return window.MicroBlocksPiUpdates.open();
            }
            desktopOnly();
        };
        MB_Firmware.installESPFirmwareFromURL = MB_Firmware.installESPFirmwareFromRepo =
            MB_Firmware.installFirmwareFile = async () => desktopOnly();
        MB_editor.toggleBLE = () => MB_editor.inform('Bluetooth is unavailable in the mobile editor.');
        $('iphone-connect').onclick = showSheet;
        if ($('iphone-install')) $('iphone-install').onclick = () => {
            closeMenu();
            window.MicroBlocksPWA.showInstall();
        };
        // The original buttons receive the category action. Never build a
        // parallel palette or unhide advanced or board-specific categories.
        const rail = document.querySelector('.workspace__left');
        const grid = chooser.querySelector('.iphone-grid');
        function prepareChooser(isList) {
            closeMenu();
            grid.replaceChildren();
            grid.classList.toggle('iphone-block-list', isList);
            $('iphone-chooser-title').textContent = translate(isList ? 'Add a block' : 'All categories');
        }
        function showChooser() {
            MB_editor.endOpenEdit();
            previousKeyboardDelegate = MB.delegateKeyboardEvents;
            MB.delegateKeyboardEvents = true;
            chooser.showModal();
            chooser.scrollTop = 0;
        }
        $('iphone-categories').onclick = () => {
            prepareChooser(false);
            for (const original of rail.querySelectorAll('button.category-button, button.libraries__add-button')) {
                if (!original.getClientRects().length) continue;
                const entry = document.createElement('button');
                entry.type = 'button';
                entry.textContent = original.textContent.trim();
                entry.style.setProperty('--category-ink', original.style.backgroundColor || '#0b796e');
                const glyph = original.querySelector('.category-glyph');
                if (glyph) entry.prepend(glyph.cloneNode(true));
                entry.setAttribute('aria-pressed', original.getAttribute('aria-pressed') || 'false');
                entry.onclick = () => {
                    chooser.close();
                    original.scrollIntoView({block:'nearest', inline:'nearest'});
                    original.focus({preventScroll:true});
                    original.click();
                };
                grid.append(entry);
            }
            showChooser();
        };
        // Single-tap equivalent of dragging a template, using only blocks
        // already exposed by the selected category and target. Clone the
        // template as Morphic's hand does. Do not run a clicked template.
        $('iphone-add').onclick = () => {
            prepareChooser(true);
            const templates = MB_editor.palette.contents.children.filter(b =>
                b instanceof BlockMorph && b.isVisible && b.isTemplate);
            if (!templates.length) grid.textContent = translate('No blocks in this category.');
            for (const block of templates) {
                const entry = document.createElement('button');
                entry.type = 'button';
                // Retain the localized block title, omitting Morphic slot codes.
                const title = block.blockSpec.split(' : ')[0].replace(/%[\w.]+/g, '…').trim();
                entry.ariaLabel = !title || !title.replace(/[ …]/g, '') ? block.selector : title;
                const preview = block.fullImage();
                preview.setAttribute('aria-hidden', 'true');
                preview.style.width = Math.ceil(block.width() * 1.14) + 'px';
                entry.append(preview, document.createTextNode('+'));
                entry.onclick = () => {
                    chooser.close();
                    if (block.parent !== MB_editor.palette.contents || !block.isTemplate) return;
                    MB_editor.updateProject();
                    if (MB_editor.undoStack.at(-1) !== MB_editor.project.codeString()) MB_editor.storeUndoState();
                    const copy = block.fullCopy();
                    copy.isTemplate = false;
                    copy.isDraggable = true;
                    copy.reactToTemplateCopy?.();
                    const y = MB_editor.scriptsBottom() - MB_editor.scriptsPane().top() + 22;
                    MB_editor.addBlockToScriptsAt(copy, 20, y);
                    MB_editor.scriptChanged();
                    blocksVisible = false;
                    layout();
                    MicroBlocksIPhone.gestures.fit();
                    $('iphone-blocks').focus({preventScroll:true});
                };
                grid.append(entry);
            }
            showChooser();
        };
        chooser.addEventListener('close', () => {
            MB.delegateKeyboardEvents = previousKeyboardDelegate;
            grid.replaceChildren();
        });
        chooser.addEventListener('click', e => { if (e.target === chooser) chooser.close(); });
        if (simulator) {
            $('iphone-simulator').onclick = () => {
                closeMenu();
                if (blocksVisible) { blocksVisible = false; layout(); }
                simulator.toggle();
            };
            $('iphone-example').onclick = () => { closeMenu(); simulator.example(); };
        }
        $('iphone-choose').onclick = () => $('iphone-blocks').click();
        $('iphone-save').onclick = () => MB_editor.saveProject();
        $('iphone-menu').onclick = () => {
            if (!menu.hidden) closeMenu();
            else { menu.hidden = false; $('iphone-menu').setAttribute('aria-expanded', 'true'); }
        };
        document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
        const setFocus = value => {
            closeMenu(); blocksVisible = false;
            document.body.classList.toggle('iphone-focus', value);
            document.body.classList.remove('iphone-tools-visible');
            $('iphone-view').setAttribute('aria-expanded', 'false'); layout();
        };
        $('iphone-focus').onclick = () => setFocus(true);
        $('iphone-restore').onclick = () => { setFocus(false); $('iphone-menu').focus(); };
        $('iphone-view').onclick = () => {
            const visible = document.body.classList.toggle('iphone-tools-visible');
            $('iphone-view').setAttribute('aria-expanded', String(visible));
        };
        function dismissTools() {
            document.body.classList.remove('iphone-tools-visible');
            $('iphone-view').setAttribute('aria-expanded', 'false');
        }
        document.addEventListener('pointerdown', event => {
            if (!event.target.closest('#iphone-view, #iphone-view-options, .scripts-pane-controls')) dismissTools();
            if (!menu.hidden && !event.target.closest('#iphone-menu, #iphone-menu-panel, [data-ide="menu-container"]')) closeMenu();
        }, true);
        document.addEventListener('keydown', event => { if (event.key === 'Escape') dismissTools(); });
        $('iphone-minus').onclick = () => MicroBlocksIPhone.gestures.zoomOut();
        $('iphone-plus').onclick = () => MicroBlocksIPhone.gestures.zoomIn();
        $('iphone-fit').onclick = () => {
            if (blocksVisible) { blocksVisible = false; layout(); }
            MicroBlocksIPhone.gestures.fit();
        };
        $('iphone-reset').onclick = () => { MicroBlocksIPhone.gestures.resetZoom(); dismissTools(); };
        let paletteWidth = null, widePalette = false;
        const grip = document.createElement('div');
        grip.className = 'iphone-palette-grip';
        grip.innerHTML = '<div id="iphone-palette-resize" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize palette"></div>' +
            '<button id="iphone-palette-wide" type="button" aria-label="Wide palette" aria-pressed="false">' +
            icon('M4 5v14M20 5v14M7 12h10m-4-4 4 4-4 4') + '</button>';
        workspaceWrapper.append(grip);
        const paletteLimits = () => ({min: 90, max: Math.max(90, workspaceWrapper.clientWidth - (widePalette ? 44 : 96))});
        function resizePalette(width) {
            const limits = paletteLimits();
            paletteWidth = Math.max(limits.min, Math.min(limits.max, width));
            MB_editor.paletteWidth = paletteWidth;
            MB_editor.fixLayout();
            grip.style.left = paletteWidth + 'px';
            const handle = $('iphone-palette-resize');
            handle.setAttribute('aria-valuemin', limits.min); handle.setAttribute('aria-valuemax', limits.max);
            handle.setAttribute('aria-valuenow', Math.round(paletteWidth));
            world.changed(); world.updateBroken();
        }
        let resizing = false;
        $('iphone-palette-resize').addEventListener('pointerdown', event => {
            resizing = true; event.currentTarget.setPointerCapture(event.pointerId); event.preventDefault();
        });
        $('iphone-palette-resize').addEventListener('pointermove', event => {
            if (resizing) resizePalette(event.clientX - workspaceWrapper.getBoundingClientRect().left);
        });
        const endResize = () => { resizing = false; };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => $('iphone-palette-resize').addEventListener(type, endResize));
        $('iphone-palette-resize').addEventListener('keydown', event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault(); event.stopPropagation(); const limits = paletteLimits();
            resizePalette(event.key === 'Home' ? limits.min : event.key === 'End' ? limits.max :
                paletteWidth + (event.key === 'ArrowLeft' ? -20 : 20));
        });
        $('iphone-palette-wide').onclick = () => {
            widePalette = !widePalette;
            $('iphone-palette-wide').setAttribute('aria-pressed', String(widePalette));
            resizePalette(widePalette ? paletteLimits().max : Math.min(260, workspaceWrapper.clientWidth * .59));
        };
        function layout() {
            if (typeof world === 'undefined' || !world || !MB_editor.palette) return;
            const compact = window.innerWidth < 600;
            document.body.classList.toggle('iphone-blocks-visible', blocksVisible);
            const show = blocksVisible && !document.body.classList.contains('iphone-focus');
            MB_editor.paletteWidth = show ? Math.max(90, Math.min(paletteLimits().max,
                paletteWidth ?? (compact ? Math.min(260, workspaceWrapper.clientWidth * 0.59) : 256))) : 0;
            if (show) paletteWidth = MB_editor.paletteWidth;
            grip.hidden = !show; grip.style.left = MB_editor.paletteWidth + 'px';
            MB_editor.palette[show ? 'show' : 'hide']();
            if (MB_editor.paletteResizer) MB_editor.paletteResizer.hide();
            IDE.resize();
            MB_editor.fixLayout();
            $('iphone-blocks').setAttribute('aria-pressed', String(blocksVisible));
            if (show) {
                const handle = $('iphone-palette-resize'), limits = paletteLimits();
                handle.setAttribute('aria-valuemin', limits.min); handle.setAttribute('aria-valuemax', limits.max);
                handle.setAttribute('aria-valuenow', Math.round(paletteWidth));
            }
            updateWelcome();
        }
        function updateWelcome() {
            if (!MB_editor.scripts || !MB_editor.project || !world) return;
            const hide = blocksVisible || document.body.classList.contains('iphone-focus') ||
                simulator?.active() || MB_connection.port || world.hand.children.length ||
                MB_editor.scripts.children.length || MB_editor.project.hasUserCode();
            if (welcome.hidden !== !!hide) welcome.hidden = !!hide;
        }
        $('iphone-blocks').onclick = () => {
            closeMenu();
            if (!blocksVisible) {
                if (!$('iphone-unlock').hidden) $('iphone-unlock').click();
                simulator?.minimize();
            }
            blocksVisible = !blocksVisible;
            layout();
            if (blocksVisible) rail.querySelector('.--is-selected')?.scrollIntoView({block:'nearest', inline:'nearest'});
        };
        const canvas = document.querySelector('#canvas');
        canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Programming workspace');
        // Run before gesture capture consumes an empty-space pan.
        canvas.addEventListener('touchstart', closeMenu, {capture: true, passive: true});
        canvas.addEventListener('mousedown', closeMenu);
        window.addEventListener('resize', layout);
        window.visualViewport?.addEventListener('resize', layout);
        $('iphone-close').onclick = () => { MB_connection.disconnect(); connectingPort = null; sheet.close(); };
        $('iphone-address-form').onsubmit = async event => {
            event.preventDefault();
            if (profiles.find(p => p.id === $('iphone-board').value)?.transport !== 'wifi') return;
            if (browser && !browser.canConnect(profiles.find(p => p.id === $('iphone-board').value))) return;
            address = $('iphone-address').value.trim();
            try {
                $('iphone-sheet-status').textContent = translate('Connecting to board.');
                $('iphone-open').disabled = true;
                MB_connection.disconnect();
                await MB_connection.connect('iphone-wifi');
                lastPort = MB_connection.port?.iphonePort;
                if (!lastPort) throw new Error(native() ? 'Native board link was not created' : 'Board link was not created');
                connectingPort = lastPort;
                // Native validation and socket readiness arrive asynchronously.
                // Keep the form visible until the real VM handshake completes.
            } catch (error) {
                connectingPort = null; $('iphone-sheet-status').textContent = error.message; profileChanged();
            }
        };
        try {
            profiles = (await (await fetch('iphone-boards.json')).json()).boards;
            for (const p of profiles) {
                const option = document.createElement('option');
                option.value = p.id; option.textContent = p.name; $('iphone-board').append(option);
            }
            if (browser?.board) $('iphone-board').value = browser.board;
            if (browser?.runtime === 'board') {
                $('iphone-board').disabled = true;
                $('iphone-address').value = location.hostname; $('iphone-address').readOnly = true;
            }
        } catch (_) { $('iphone-sheet-status').textContent = native() ? 'Board profiles could not load. Rebuild the app bundle.' : 'Board choices could not load. Reload and try again.'; }
        function profileChanged() {
            const profile = profiles.find(p => p.id === $('iphone-board').value);
            const fr = {
                rlcd: 'Une carte avec le micrologiciel Wi-Fi est requise. Connecte-toi à son réseau.',
                xrp: 'Le micrologiciel Wi-Fi est requis. Les restrictions sur les actionneurs s’appliquent.',
                'fruit-jam': 'La carte doit déjà être connectée au Wi-Fi. Après une mise hors tension, vérifie son adresse.',
                p4: 'La connexion sans fil est indisponible pour cette carte. Utilise l’éditeur USB sur ordinateur.',
                p2: 'Cette carte exige une connexion USB série sur ordinateur.',
                ble: 'Safari sur iPhone ne permet pas de programmer la carte en Bluetooth.',
                pi5: piSession ? 'Cette session locale permet de programmer le Pi. Le contrôle des GPIO et du MicroDuck est indisponible.' :
                    'Utilise l’éditeur Linux du Raspberry Pi 5 pour les blocs propres à la carte.',
                microduck: 'Utilise l’éditeur Linux du MicroDuck pour piloter le robot.',
                unoq: 'Utilise l’éditeur pour ordinateur pour les fonctions propres à la carte UNO Q.'
            };
            $('iphone-board-note').textContent = (GetText.currentLocale === 'fr' && fr[profile?.id]) || profile?.note || 'Board unavailable';
            $('iphone-open').disabled = profile?.transport !== 'wifi' || !(browser ? browser.canConnect(profile) : native()) || !!connectingPort;
            $('iphone-address').disabled = profile?.transport !== 'wifi';
            if (browser) {
                const openBoard = $('mobile-open-board'); if (openBoard) openBoard.disabled = profile?.transport !== 'wifi';
            } else if (!native()) $('iphone-sheet-status').textContent = 'Browser preview: offline editing only. Install the native app for Wi-Fi.';
        }
        $('iphone-board').onchange = () => {
            if (connectingPort) { MB_connection.disconnect(); connectingPort = null; }
            profileChanged();
        };
        profileChanged();

        // Measure the real workspace: safe-area/keyboard/rotation and toolbar
        // height cannot be represented by the upstream desktop constants.
        IDE.resize = (paint = true) => {
            const wrapper = document.querySelector('[data-ide="canvas-wrapper"]') || document.querySelector('.workspace__canvas-wrapper');
            const canvas = document.querySelector('#canvas');
            if (!wrapper || !canvas || typeof world === 'undefined' || !world) return;
            const rect = wrapper.getBoundingClientRect();
            // Leave the palette's last item and trash target fully reachable.
            const reserved = document.body.classList.contains('iphone-blocks-visible') ? 66 : 0;
            const width = Math.max(1, Math.floor(rect.width)), height = Math.max(1, Math.floor(rect.height) - reserved);
            canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
            // Canvas dimension assignment clears its bitmap even if unchanged.
            // Keep the world at the workspace size during zoom, never window size.
            const rendered = world.worldCanvas;
            rendered.style.position = 'unset';
            for (const surface of new Set([canvas, rendered])) {
                if (surface.width !== width) surface.width = width;
                if (surface.height !== height) surface.height = height;
            }
            world.setExtent(new Point(width, height).divideBy(ZOOM));
            if (MB_editor.palette && MB_editor.scriptsFrame) MB_editor.fixLayout();
            world.changed();
            if (paint) world.updateBroken();
        };
        const timer = setInterval(() => {
            if (typeof world === 'undefined' || !world || !MB_editor.palette) return;
            if (!document.querySelector('.top-bar__controls-run')) return;
            if (!document.querySelector('[data-ide="main-menu"] .--project')) return;
            const preloader = document.querySelector('[data-ide="app-preloader"]');
            if (preloader && getComputedStyle(preloader).visibility !== 'hidden') return;
            clearInterval(timer);
            world.fillPage = () => IDE.resize(false);
            const originalMenus = document.querySelector('[data-ide="main-menu"]');
            $('iphone-original-menus').append(originalMenus);
            const graph = document.querySelector('.top-bar__button-rounded');
            if (graph) originalMenus.append(graph);
            toolbar.append(document.querySelector('.top-bar__controls-run'), document.querySelector('.top-bar__controls-stop'));
            // Keep a quick Stop in focus mode, with the exact stock handler.
            const stop = document.querySelector('.top-bar__controls-stop');
            const quickStop = stop.cloneNode(true); quickStop.id = 'iphone-quick-stop';
            quickStop.setAttribute('aria-label', 'Stop scripts'); quickStop.onclick = () => stop.click();
            restore.append(quickStop);
            refreshLanguage();
            // Pattern the background in scene coordinates, underneath all
            // scripts. Drawing a cached tile costs one fill per clipped area.
            const tile = document.createElement('canvas');
            tile.width = tile.height = 20;
            const pigment = tile.getContext('2d');
            pigment.fillStyle = 'rgba(117,143,174,0.34)';
            pigment.beginPath(); pigment.arc(10, 10, 0.85, 0, Math.PI * 2); pigment.fill();
            const paper = MB_editor.scripts, frame = MB_editor.scriptsFrame;
            for (const layer of [frame, paper]) {
                const render = layer.render;
                let dots;
                layer.render = function (ctx) {
                    render.call(this, ctx);
                    dots ||= ctx.createPattern(tile, 'repeat');
                    ctx.save();
                    const x = (paper.left() - this.left()) % 20;
                    const y = (paper.top() - this.top()) % 20;
                    ctx.translate(x, y);
                    ctx.fillStyle = dots;
                    ctx.fillRect(-x, -y, this.width(), this.height());
                    ctx.restore();
                };
            }
            MicroBlocksIPhone.installGestures(canvas, {
                scaleChanged: (percent, settled) => {
                    const value = Math.round(percent) + '%';
                    if ($('iphone-scale').textContent !== value) $('iphone-scale').textContent = value;
                    if (settled) $('iphone-zoom-status').textContent = translate('Workspace zoom') + ' ' + value;
                },
                paletteDrop: () => { if (blocksVisible) { blocksVisible = false; layout(); } }
            });
            $('iphone-hand').onclick = () => {
                const active = MicroBlocksIPhone.gestures.toggleHand();
                $('iphone-hand').setAttribute('aria-pressed', String(active));
                $('iphone-unlock').hidden = !active;
                closeMenu();
            };
            $('iphone-unlock').onclick = () => $('iphone-hand').click();
            layout();
            readyControls.forEach(control => { control.disabled = false; });
            toolbar.setAttribute('aria-busy', 'false');
            if (simulator && new URL(location.href).searchParams.get('simulate') === '1') simulator.open();
            updateConnection();
        }, 100);
        function updateConnection() {
            const verified = MB_connection.port?.iphonePort?.isConnected() &&
                MB_connection.connectedToBoard() && Number.isInteger(MB_connection.vmVersion) && MB_connection.vmVersion > 0;
            if (connectingPort) {
                if (connectingPort.error || connectingPort.closed) {
                    $('iphone-sheet-status').textContent = connectingPort.error || 'Board link closed. Connect to retry.';
                    $('iphone-sheet-status').scrollIntoView({block: 'nearest'});
                    connectingPort = null; profileChanged();
                } else if (verified && MB_connection.port?.iphonePort === connectingPort) {
                    connectingPort = null; profileChanged(); sheet.close();
                } else $('iphone-sheet-status').textContent = translate('Waiting for board reply.');
            }
            const simulated = simulator?.ready() || false;
            const status = simulated ? translate('Simulator') + ' · VM ' + MB_connection.vmVersion : verified ? (MB_connection.boardType || 'Board') + ' · VM ' + MB_connection.vmVersion :
                lastPort?.error || translate(MB_connection.port?.iphonePort ? 'Waiting for board reply.' : 'Offline editing');
            if ($('iphone-status').textContent !== status) $('iphone-status').textContent = status;
            if (simulator) $('iphone-simulator').setAttribute('aria-pressed', String(simulator.active()));
            updateWelcome();
            $('iphone-status').dataset.connected = String(!!verified);
            $('iphone-connect').dataset.connected = String(!!verified);
            document.body.classList.toggle('iphone-connected', !!verified || simulated);
            // Never leave run/stop enabled against an unverified native link.
            document.querySelectorAll('.top-bar__controls-run, .top-bar__controls-stop').forEach(button => {
                button.disabled = (!verified && !simulated) || (button.classList.contains('top-bar__controls-run') &&
                    syncing.has(MB_connection.port));
            });
        }
        window.addEventListener('simulatorchange', updateConnection);
        setInterval(updateConnection, 500);
    });
})();
