// SPDX-License-Identifier: MPL-2.0
// Touch navigation for the pinned Morphic editor. No CSS camera or VM writes.
(() => {
    'use strict';
    MicroBlocksIPhone.installGestures = (canvas, callbacks) => {
        let mode = null, handMode = false, primary = null, fromPalette = false;
        let basis = null, pending = null, raf = 0, pinched = false, needsLayout = false, paletteScroll = null;
        const frame = () => MB_editor.scriptsFrame;
        const pane = () => MB_editor.scriptsPane();
        const hand = () => world.hand;
        const point = touch => {
            const r = canvas.getBoundingClientRect();
            return new Point((touch.clientX - r.left) / ZOOM + world.left(),
                (touch.clientY - r.top) / ZOOM + world.top());
        };
        const center = touches => {
            if (touches.length === 1) return {clientX: touches[0].clientX, clientY: touches[0].clientY};
            return {clientX: (touches[0].clientX + touches[1].clientX) / 2,
                clientY: (touches[0].clientY + touches[1].clientY) / 2};
        };
        const distance = touches => touches.length < 2 ? 0 :
            Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
        const owns = (morph, owner) => morph && morph.allParents().includes(owner);
        const stop = event => { event.preventDefault(); event.stopImmediatePropagation(); };
        const clearHand = () => {
            clearInterval(hand().touchHoldTimeout);
            hand().mouseButton = hand().clickTarget = hand().inputTarget = hand().morphToGrab = null;
        };
        // A small script near (0,0) needs room above and to the left to be
        // centered. The stock scroll frame only has space below and to the
        // right. Preserve the project origin when a resize merges the pane
        // with the frame, otherwise zooming changes every saved coordinate.
        const scripts = pane(), adjustBounds = scripts.adjustBounds;
        scripts.adjustBounds = function () {
            const origin = this.position().copy();
            adjustBounds.call(this);
            if (!origin.eq(this.position()) && (this.children.length || hand().children.length)) {
                this.bounds.origin = origin;
                frame().adjustScrollBars();
            }
        };
        // The uncovered margin is a valid destination too. By default the
        // frame handles drops as trash, even if the finger is on blank space.
        frame().selectForEdit = () => hand().morphAtPointer() === frame() ? pane() : frame();
        const onDrop = scripts.reactToDropOf;
        scripts.reactToDropOf = function (block, pointer) {
            // The file format starts at (0,0). For a drop in the new margin,
            // pan the view just enough to put that origin under the block.
            // Other scripts keep their coordinates and the block stays put.
            const position = block.position().copy();
            const origin = this.position().min(position.max(frame().position()));
            this.setPosition(origin);
            block.setPosition(position);
            onDrop.call(this, block, pointer);
        };
        // Stock drag auto-scroll would snap the whole inset to zero at the
        // first edge crossing. Consume it at the normal scrolling speed.
        for (const [scroll, edge, move] of [['scrollX', 'left', 'setLeft'], ['scrollY', 'top', 'setTop']]) {
            const previous = frame()[scroll];
            frame()[scroll] = function (step) {
                if (!hand().children.length || scripts[edge]() <= this[edge]()) return previous.call(this, step);
                if (step < 0) scripts[move](Math.max(this[edge](), scripts[edge]() + step));
            };
        }
        const projectBounds = () => pane().scriptsBounds()?.translateBy(pane().position().neg());
        const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
        function panTo(position, bounds) {
            // Move the entire tree once per frame, keeping enough of a small
            // script in reach to drag it back. Bounds are in project units.
            const f = frame(), inset = 20 / ZOOM;
            pane().setPosition(bounds ? new Point(
                clamp(position.x, f.left() + inset - bounds.right(), f.right() - inset - bounds.left()),
                clamp(position.y, f.top() + inset - bounds.bottom(), f.bottom() - inset - bounds.top())
            ) : f.position());
            f.adjustScrollBars();
        }
        function viewport() {
            // Scene window in screen pixels, excluding the bottom tools. On
            // landscape phones the free space beside the simulator can be
            // larger than the strip below it.
            const rect = canvas.getBoundingClientRect();
            const left = MB_editor.paletteWidth, width = rect.width - left;
            const dock = MB_editor.paletteWidth || document.body.classList.contains('iphone-focus') ? 0 : 66;
            const height = Math.max(1, frame().height() * ZOOM - dock);
            const area = {x: left, y: 0, width, height};
            const sim = document.getElementById('mb-simulator')?.getBoundingClientRect();
            if (sim?.width && sim.bottom > rect.top && sim.top < rect.top + height && sim.right > rect.left + left) {
                const side = sim.left - rect.left - left, below = rect.top + height - sim.bottom;
                if (side > 44 && side * height > below * width) area.width = side;
                else if (below > 44) { area.y = height - below; area.height = below; }
            }
            return area;
        }
        const viewCenter = area => new Point(area.x + area.width / 2, area.y + area.height / 2).divideBy(ZOOM);
        const saveScale = () => {
            if (!pinched) return;
            // Keep cached block drawings throughout the gesture. Rebuild text
            // once, after navigation stops, and paint before returning to the
            // browser. Rebuilding the entire palette on every move stutters.
            if (needsLayout) {
                const position = pane().position().copy();
                const palette = MB_editor.palette;
                MB_editor.relayoutBlocks();
                pane().setPosition(position);
                pane().adjustBounds();
                // Relayout rebuilds the palette at the top. Keep a scrolled
                // library in place when zooming the adjacent workspace.
                if (paletteScroll) {
                    palette.scrollX(paletteScroll.x); palette.scrollY(paletteScroll.y); palette.adjustScrollBars();
                    paletteScroll = null;
                }
                world.changed(); world.updateBroken();
                needsLayout = false;
            }
            callbacks.scaleChanged(MB_editor.blockSize, true);
            try {
                const prefs = MB_editor.readUserPreferences();
                prefs.blockSizePercent = MB_editor.blockSize;
                localStorage['user-prefs'] = JSON.stringify(prefs);
            } catch (_) { /* Navigation also works when browser storage is unavailable. */ }
            pinched = false;
        };
        function begin(touches) {
            clearHand(); frame().step = nop;
            basis = {anchor: point(center(touches)).subtract(pane().position()),
                distance: distance(touches), scale: ZOOM, bounds: projectBounds()};
            mode = 'navigate';
        }
        function apply() {
            raf = 0;
            if (!pending || !basis) return;
            const update = pending; pending = null;
            if (basis.distance > 0 && update.distance > 0) {
                // Ignore tiny spacing noise during a two-finger pan.
                const ratio = Math.abs(update.distance - basis.distance) < 1 ? 1 : update.distance / basis.distance;
                const percent = clamp(basis.scale * 100 * ratio, 50, 250);
                if (percent !== MB_editor.blockSize) {
                    const palette = MB_editor.palette;
                    if (!needsLayout && palette.isVisible) {
                        paletteScroll = palette.contents.position().subtract(palette.position());
                    }
                    MB_editor.blockSize = percent;
                    world.zoom(percent / 100);
                    standardSettings.mouseScrollAmount = touchScreenSettings.mouseScrollAmount = 120 / ZOOM;
                    pinched = needsLayout = true;
                    callbacks.scaleChanged(percent, false);
                }
            }
            panTo(point(update.center).subtract(basis.anchor), basis.bounds);
            // Scale and anchor translation appear in the same presented frame,
            // independent of the order of Morphic's animation callback.
            world.changed(); world.updateBroken();
        }
        function flush() { if (raf) cancelAnimationFrame(raf); apply(); }
        function reset() {
            flush();
            if (mode === 'navigate' && !needsLayout) pane().adjustBounds();
            saveScale();
            basis = pending = null; primary = null; fromPalette = false;
            mode = null; clearHand();
        }
        function interrupted() {
            // Finish an already grabbed block at its last valid pointer location.
            // Never leave it owned by the hand after an OS interruption.
            if (hand().children.length) hand().processMouseUp();
            reset();
        }
        canvas.addEventListener('touchstart', event => {
            // Fingers on the simulator and palette grip do not belong to
            // this gesture. Waiting for their lift would leave it stuck.
            const touches = Array.from(event.targetTouches);
            if (mode === 'drain') { stop(event); return; }
            if (mode === 'navigate') { flush(); begin(touches); stop(event); return; }
            if (mode === 'stock' && touches.length > 1) {
                // An actual block grab owns its primary finger until lift.
                // Do not send the secondary lift to upstream's unconditional drop.
                if (hand().children.length) { stop(event); return; }
                if (touches.every(t => frame().bounds.containsPoint(point(t)))) {
                    begin(touches); stop(event);
                }
                return;
            }
            if (mode) return;
            primary = touches[0].identifier;
            const pos = point(touches[0]), hit = world.topMorphAt(pos);
            const inScripts = frame().bounds.containsPoint(pos) && owns(hit, frame());
            if (inScripts && (touches.length > 1 || handMode || hit === pane() || hit === frame())) {
                MB_editor.endOpenEdit(); begin(touches); stop(event);
            } else {
                mode = 'stock'; fromPalette = owns(hit, MB_editor.palette);
            }
        }, {capture: true, passive: false});
        canvas.addEventListener('touchmove', event => {
            if (mode === 'drain') { stop(event); return; }
            if (mode === 'navigate') {
                const touches = event.targetTouches;
                pending = {center: center(touches), distance: distance(touches)};
                if (!raf) raf = requestAnimationFrame(apply);
                stop(event);
            } else if (mode === 'stock' && event.touches.length > 1) stop(event);
        }, {capture: true, passive: false});
        canvas.addEventListener('touchend', event => {
            if (mode === 'navigate') {
                flush();
                // Remaining fingers stay navigation; a single remaining finger
                // pans without a scale jump or a fresh block grab.
                if (event.targetTouches.length) begin(event.targetTouches);
                else reset();
                stop(event); return;
            }
            if (mode === 'drain') { if (!event.targetTouches.length) reset(); stop(event); return; }
            if (mode === 'stock') {
                if (Array.from(event.targetTouches).some(t => t.identifier === primary)) { stop(event); return; }
                const dropped = fromPalette && hand().children[0];
                mode = event.targetTouches.length ? 'drain' : null;
                clearInterval(hand().touchHoldTimeout);
                // Upstream performs the actual drop first. An inserted block
                // can have a block parent, so top-level script counts cannot
                // establish success.
                setTimeout(() => {
                    if (dropped && owns(dropped, pane())) callbacks.paletteDrop();
                }, 0);
            }
        }, {capture: true, passive: false});
        canvas.addEventListener('touchcancel', event => { interrupted(); stop(event); }, {capture: true, passive: false});
        window.addEventListener('blur', interrupted);
        window.addEventListener('resize', interrupted);
        document.addEventListener('visibilitychange', () => { if (document.hidden) interrupted(); });
        // Zoom buttons preserve the visible center. Fit measures again after
        // text layout, and starts at the top left if 50% still cannot fit.
        function zoom(percent, fit = false) {
            if (!Number.isFinite(percent) || mode || hand().children.length) return;
            const area = viewport(), anchor = viewCenter(area).subtract(pane().position());
            const bounds = projectBounds();
            if (fit && bounds) {
                percent = Math.min(150, Math.floor(100 * Math.min(
                    (area.width - 32) / bounds.width(), (area.height - 32) / bounds.height())));
            }
            frame().step = nop;
            MB_editor.applyBlockSize(clamp(percent, 50, 250));
            const box = projectBounds();
            let target = viewCenter(area).subtract(anchor);
            if (fit && box) {
                target = new Point(
                    (area.x + Math.max(16, (area.width - box.width() * ZOOM) / 2)) / ZOOM - box.left(),
                    (area.y + Math.max(16, (area.height - box.height() * ZOOM) / 2)) / ZOOM - box.top());
            }
            panTo(target, box);
            pane().adjustBounds();
            world.changed(); world.updateBroken();
            pinched = true; saveScale();
        }
        MB_editor.setBlockScalePercent = async percent => zoom(percent);
        MB_editor.restoreZoom = () => MB_editor.setBlockScalePercent(100);
        callbacks.scaleChanged(MB_editor.blockSize, true);
        MicroBlocksIPhone.gestures = {
            fit: () => zoom(100, true),
            resetZoom: () => MB_editor.restoreZoom(),
            zoomIn: () => MB_editor.zoomIn(),
            zoomOut: () => MB_editor.zoomOut(),
            toggleHand() {
                handMode = !handMode; canvas.classList.toggle('iphone-hand-active', handMode);
                return handMode;
            }
        };
    };
})();
