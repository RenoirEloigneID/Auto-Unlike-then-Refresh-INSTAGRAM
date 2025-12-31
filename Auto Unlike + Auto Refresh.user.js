// ==UserScript==
// @name         Auto Unlike + Auto Refresh INSTAGRAM (Tampermonkey)
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Unlikes items in bulk then auto-refresh. Batch size 100. If 'Select' not found then refresh.
// @author       RenoirEloigneID
// @match        https://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const UNLIKE_BATCH_SIZE = 100;
    const SCROLL_ATTEMPTS = 6;
    const DELAY_BETWEEN_SCROLLS_MS = 1200;
    const DELAY_BETWEEN_CHECKBOX_CLICKS_MS = 60;
    const REFRESH_DELAY_MS = 8000;

      const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const clickElement = async (el) => {
        if (!el) return;
        try {
            el.scrollIntoView({ behavior: 'auto', block: 'center' });
        } catch (e) { /* ignore */ }
        el.click();
        await delay(250);
    };

    const refreshBrowser = async (msg) => {
        if (msg) console.log('[AutoRefresh] ', msg);
        await delay(REFRESH_DELAY_MS);
        try {
            location.reload();
        } catch (e) {
            console.error('[AutoRefresh] reload failed', e);
        }
    };

    const scrollCollectionContainer = async (maxScrolls = SCROLL_ATTEMPTS, delayMs = DELAY_BETWEEN_SCROLLS_MS) => {
        const container = document.querySelector('[data-bloks-name="bk.components.Collection"]') || document.scrollingElement || document.documentElement;
        if (!container) return;
        let prevHeight = 0;
        for (let i = 0; i < maxScrolls; i++) {
            try {
                container.scrollBy(0, container.scrollHeight || 1000);
            } catch (e) { window.scrollBy(0, window.innerHeight); }
            await delay(delayMs);
            const currentHeight = container.scrollHeight || document.body.scrollHeight;
            if (currentHeight === prevHeight) break;
            prevHeight = currentHeight;
        }
    };

    const findAndClickBothUnlikeButtons = async () => {
        try {

            const redUnlikeSpans = Array.from(document.querySelectorAll('span')).filter(span =>
                span.textContent === 'Unlike' &&
                (span.style.color === 'rgb(237, 73, 86)' || span.style.color === '#ED4956' || span.style.fontWeight === '700')
            );

            if (redUnlikeSpans.length > 0) {
                let elToClick = redUnlikeSpans[0];
                let parent = elToClick.parentElement;
                while (parent) {
                    if (parent.tagName === 'BUTTON' || parent.onclick || parent.getAttribute('onclick')) {
                        elToClick = parent;
                        break;
                    }
                    parent = parent.parentElement;
                }
                await clickElement(elToClick);
                await delay(700);
            }

            const unlikeButtons = Array.from(document.querySelectorAll('button')).filter(button => {
                const div = button.querySelector('div._ap3a._aacp._aacw._aac-._aad6');
                return div && div.textContent === 'Unlike';
            });

            if (unlikeButtons.length > 0) {
                await clickElement(unlikeButtons[0]);
            } else {
                const unlikeDivs = Array.from(document.querySelectorAll('div._ap3a._aacp._aacw._aac-._aad6')).filter(div =>
                    div.textContent === 'Unlike'
                );
                if (unlikeDivs.length > 0) await clickElement(unlikeDivs[0]);
            }
        } catch (e) {
            console.error('[findAndClickBothUnlikeButtons] Error', e);
        }
    };

    const waitForElementOnce = async (text, timeout = 3000) => {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            const all = document.querySelectorAll('*');
            const found = Array.from(all).find(el => el.textContent === text);
            if (found) return found;
            await delay(150);
        }
        return null;
    };

    const unlikeSelectedComments = async () => {
        await findAndClickBothUnlikeButtons();
        await delay(900);
    };

    const unlikeActivity = async () => {
        try {

            const selectButton = await waitForElementOnce('Select', 3000);

            if (!selectButton) {
                console.log('[UnlikeBot] Tombol "Select" tidak ditemukan. Akan langsung melakukan refresh.');
                await refreshBrowser('Select not found -> forced refresh');
                return;
            }

            await clickElement(selectButton);
            await delay(600);
            await scrollCollectionContainer();

            const checkboxes = document.querySelectorAll('[aria-label="Toggle checkbox"]');
            const countToSelect = Math.min(UNLIKE_BATCH_SIZE, checkboxes.length);

            if (countToSelect === 0) {
                console.log('[UnlikeBot] Tidak ada item untuk dipilih. Selesai. Akan refresh.');
                await refreshBrowser('No items -> refresh');
                return;
            }

            for (let i = 0; i < countToSelect; i++) {
                try {
                    checkboxes[i].click();
                    await delay(DELAY_BETWEEN_CHECKBOX_CLICKS_MS);
                } catch (e) {
                }
            }

            await unlikeSelectedComments();
            await delay(1200);

            setTimeout(() => {
                try { unlikeActivity(); } catch (e) { console.error(e); }
            }, 800);

        } catch (err) {
            console.error('[UnlikeBot] Error utama:', err);
            await delay(1800);
            await refreshBrowser('Error occured -> refresh');
        }
    };

    setTimeout(() => {
        try { unlikeActivity(); } catch (e) { console.error(e); }
    }, 1200);

})();
