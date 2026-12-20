// SPDX-License-Identifier: MPL-2.0
// Add icons to the editor's own buttons so keyboard shortcuts, right-click
// menus, library updates and localized labels keep working across targets.
(() => {
    'use strict';
    const glyphs = {
        Output: 'M9 17h6m-5 4h4M8 14a7 7 0 1 1 8 0l-1 3H9z',
        Input: 'M3 12h4l3-8 4 16 3-8h4',
        Pins: 'M6 4v6m6-6v6m6-6v6M4 10h16v8H4zM8 18v3m8-3v3',
        Comm: 'M3 9a14 14 0 0 1 18 0M6 13a9 9 0 0 1 12 0m-9 4a5 5 0 0 1 6 0m-3 3h.01',
        Control: 'M20 10V9a4 4 0 0 0-4-4H5m3-3L5 5l3 3M4 14v1a4 4 0 0 0 4 4h11m-3-3 3 3-3 3',
        Operators: 'M4 7h7M7.5 3.5v7M14 7h6M5 15l5 5m0-5-5 5m9-5h6m-6 4h6',
        Variables: 'M8 4H4v16h4M16 4h4v16h-4M9 9l6 6M9 15l6-6',
        Data: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
        'My Blocks': 'M4 4h5v2a3 3 0 0 0 6 0V4h5v16H4z',
        library: 'M4 4v16M9 4v16m5-15 4-1 3 15-4 1z'
    };
    function install() {
        const rail = document.querySelector('.workspace__left');
        if (!rail) return;
        const style = document.createElement('style');
        style.textContent = `
        .workspace__left .category-button {
            display:flex; gap:9px; align-items:center; position:relative; margin-left:0; border-radius:10px;
            min-height:34px; box-sizing:border-box; background:transparent !important; color:white;
            padding:5px 9px; transition:background-color .12s; text-align:left;
        }
        .workspace__left .category-button.--is-hidden {display:none}
        .workspace__left .category-button.--is-selected {background:#ffffff20 !important;box-shadow:inset 3px 0 var(--category-ink)}
        .category-glyph {color:var(--category-ink); width:20px; height:20px; flex:none; stroke:currentColor;
            fill:none; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round;}
        .workspace__left .category-glyph { color:color-mix(in srgb, var(--category-ink), white 42%) }
        .workspace__left .categories__list, .workspace__left .libraries { padding-inline:8px }
        @media (hover:hover) { .workspace__left .category-button:hover {background:#ffffff15 !important} }
        @media (prefers-reduced-motion:reduce) { .workspace__left .category-button { transition:none } }
        `;
        document.head.append(style);
        function decorate() {
            rail.querySelectorAll('.category-button').forEach(button => {
                if (!button.querySelector('svg')) {
                    const key = button.querySelector('l-')?.key?.replace(/^cat;/, '');
                    const glyph = button.closest('.categories__list') && glyphs[key] || glyphs.library;
                    button.style.setProperty('--category-ink', button.style.backgroundColor || '#0b796e');
                    button.insertAdjacentHTML('afterbegin', '<svg class="category-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyph + '"/></svg>');
                    // Use the translated visible text as accessible name.
                    button.removeAttribute('aria-label');
                    button.removeAttribute('aria-description');
                }
                button.setAttribute('aria-pressed', String(button.classList.contains('--is-selected')));
            });
        }
        decorate();
        new MutationObserver(decorate).observe(rail, {
            subtree:true, childList:true, attributes:true, attributeFilter:['class']
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
    else install();
})();
