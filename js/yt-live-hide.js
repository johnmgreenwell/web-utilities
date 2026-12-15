// ==UserScript==
// @name         yt-live-hide
// @namespace    http://tampermonkey.net/
// @version      1.23
// @description  Hide currently active live videos on youtube subscriptions page
// @author       John Greenwell (adapted)
// @match        https://www.youtube.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const CONTAINER_SELECTOR = [
        'ytd-rich-item-renderer',
        'ytd-grid-video-renderer',
        'ytd-compact-video-renderer',
        'ytd-video-renderer'
    ].join(', ');

    function resetChecked() {
        document.querySelectorAll('[data-live-checked]').forEach(el => {
            delete el.dataset.liveChecked;
        });
    }

    // Collect and exclude using query selector elements
    function hideElements() {
        if (!window.location.pathname.startsWith('/feed/subscriptions')) return;

        document.querySelectorAll(CONTAINER_SELECTOR).forEach(element => {
            // Skip elements already checked or hidden
            if (element.dataset.liveChecked === 'true' || element.style.display === 'none') return;

            const badgeText = element.querySelector('.yt-badge-shape__text, .badge-shape-wiz__text, ytd-badge-supported-renderer')?.textContent.trim().toUpperCase() || '';
            const hasActiveAria = element.querySelector('[aria-label*="live now" i], [aria-label*="is live" i], [aria-label*="upcoming" i], [aria-label*="premiere" i]');
            const hasLiveOverlay = element.querySelector('ytd-thumbnail-overlay-time-status-renderer');
            const hasWatchingText = /(?:\d[\d,.kKmM]*\s+)?watching\b/i.test(element.textContent);

            const isExcluded =
                /\b(LIVE|UPCOMING|PREMIERE)\b/.test(badgeText)
                || element.querySelector('.badge-style-type-live-now, .badge-style-type-live-now-alternate, .yt-spec-avatar-shape--live-ring, ytd-thumbnail-overlay-badge-renderer')
                || hasActiveAria
                || hasWatchingText
                || (hasLiveOverlay && /^LIVE$/i.test(hasLiveOverlay.textContent.trim()));

            if (isExcluded) {
                element.style.display = 'none';
                element.dataset.liveChecked = 'true';
            } else if (element.querySelector('#video-title, #dismissible')) {
                element.dataset.liveChecked = 'true';
            }
        });
    }

    // Rate-limit operational load with leading-edge operation
    function throttle(fn, delay = 250) {
        let timeoutId = null;
        let lastExecTime = 0;

        return function wrapper(...args) {
            const now = Date.now();
            const elapsed = now - lastExecTime;

            if (elapsed >= delay) {
                lastExecTime = now;
                fn.apply(this, args);
            } else if (!timeoutId) {
                timeoutId = setTimeout(() => {
                    lastExecTime = Date.now();
                    timeoutId = null;
                    fn.apply(this, args);
                }, delay - elapsed);
            }
        };
    }

    // Execute and maintain observation
    const run = throttle(hideElements);
    const onNav = () => {
        if (window.location.pathname.startsWith('/feed/subscriptions')) {
            resetChecked();
        }
        run();
    };
    run();
    new MutationObserver(run).observe(document.querySelector('#page-manager') || document.documentElement, { childList: true, subtree: true });
    window.addEventListener('yt-navigate-finish', onNav);
    window.addEventListener('popstate', onNav);
})();

// EOF
