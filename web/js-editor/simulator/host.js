// SPDX-License-Identifier: MPL-2.0
// Boot only inside our own same-origin panel. Boardie accepts program bytes,
// files and keyboard messages from its parent, never from other windows.
(() => {
    'use strict';
    if (window === parent || window.frameElement?.id !== 'mb-simulator-screen' || location.hash) return;
    window.addEventListener('message', event => {
        if (event.source !== parent || event.origin !== location.origin ||
            !(event.data instanceof Uint8Array || Array.isArray(event.data))) {
            event.stopImmediatePropagation();
        }
    }, true);

    // Upstream enumerates storage on startup and uses file names as keys.
    // Keep this virtual filesystem separate from ALL other same-origin apps.
    for (const name of ['localStorage', 'sessionStorage']) {
        Object.defineProperty(window, name, {value: Object.create(null)});
    }
    // Set the virtual LED default to match the display block. A program
    // changing its display color still controls the actual canvas pixels.
    window.mbDisplayColor = 0xff5368;
    const screen = document.getElementById('screen');
    screen.addEventListener('pointerdown', event => {
        screen.setPointerCapture(event.pointerId);
        // Boardie reads touch position on move, which may never fire for a tap.
        screen.dispatchEvent(new PointerEvent('pointermove', event));
    });
    screen.addEventListener('pointercancel', () => { window.mouseDown = false; });
    window.addEventListener('blur', () => {
        window.keys?.clear();
        window.mouseDown = false;
    });
    const failed = () => parent.postMessage('mb-simulator-failed', location.origin);
    window.Module = {onAbort: failed};
    function load(src, next) {
        const script = document.createElement('script');
        script.src = src;
        script.onerror = failed;
        if (next) script.onload = next;
        document.head.append(script);
    }
    load('boardie.js', () => load('run_boardie.js'));
})();
