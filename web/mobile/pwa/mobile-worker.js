// SPDX-License-Identifier: MIT
// Generated with a fixed index of public editor files. No request is cached.
'use strict';
const files = /* FILE_INDEX */ {};
const digest = '__PACK_SHA256__';
const expectedSize = Math.max(...Object.values(files).map(([, end]) => end));
const scope = self.registration.scope;
const prefix = 'microblocks-touch:' + scope + ':';
const release = prefix + digest;
const offlineURL = new URL('mobile-offline.pack?v=' + digest, scope).href;
const types = {
    html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
    js: 'text/javascript; charset=utf-8', json: 'application/json',
    svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', wasm: 'application/wasm', ttf: 'font/ttf'
};

async function download(cache) {
    const response = await fetch(offlineURL, {cache: 'no-store', credentials: 'omit', redirect: 'error'});
    if (!response.ok) throw new Error('Offline package unavailable');
    const packed = await response.blob();
    const hash = await crypto.subtle.digest('SHA-256', await packed.arrayBuffer());
    const actual = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
    if (actual !== digest) throw new Error('Offline package version mismatch');
    const archive = await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
    await cache.put(offlineURL, new Response(archive));
    return archive;
}

// Do not force an update onto an open project. A new release takes over
// when all clients using the old worker have closed.
self.addEventListener('install', event => {
    event.waitUntil(caches.open(release).then(download));
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== release);
        await Promise.all(old.map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});

let pending, retryAfter = 0;
async function archive() {
    const cache = await caches.open(release);
    const response = await cache.match(offlineURL);
    // A partial cache entry can otherwise produce a blank index.html with
    // HTTP 200, preventing even the page's own recovery code from running.
    const blob = response && await response.blob().catch(() => null);
    return blob?.size === expectedSize ? blob : download(cache);
}

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET' || !req.url.startsWith(scope) || req.headers.has('range') ||
        req.headers.has('authorization')) return;
    const path = req.url.slice(scope.length).split('?')[0];
    let key;
    try { key = decodeURIComponent(path || 'index.html'); } catch { return; }
    if (!Object.hasOwn(files, key) || Date.now() < retryAfter) return;
    const [start, end] = files[key];
    const type = types[key.split('.').pop()] || 'text/plain; charset=utf-8';
    // Blob slices share the cached data. A single pending read serves all
    // simultaneous requests, with a network fallback if storage is evicted.
    pending ||= archive().catch(() => {
        // After eviction, Pages may already be serving a newer archive.
        // Try once per minute, never once per asset. The current tab can
        // still load over the network while an updated worker installs.
        retryAfter = Date.now() + 60000;
        pending = null;
        self.registration.update().catch(() => {});
        return null;
    });
    event.respondWith(pending.then(blob => blob ? new Response(blob.slice(start, end, type), {
        headers: {'X-Content-Type-Options': 'nosniff', 'Content-Type': type}
    }) : fetch(req)));
});
