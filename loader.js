/**
 * 秀知院纯爱编年史 · V1.0 正式版 GitHub Pages 固定热更新入口 (loader.js)
 * 线上固定地址：https://pancho-p.github.io/tavern-cards-state/loader.js
 */
const OWNER = 'Pancho-P';
const REPO = 'tavern-cards-state';
const RELEASE_TAG = 'v1.0.6';
const BUILD_REV = 2026121308;

const PRIMARY_CDN = `https://testingcf.jsdelivr.net/gh/${OWNER}/${REPO}@${RELEASE_TAG}/tavern/fullscreen.mjs`;
const FALLBACK_CDN = `https://cdn.jsdelivr.net/gh/${OWNER}/${REPO}@${RELEASE_TAG}/tavern/fullscreen.mjs`;

import(PRIMARY_CDN).catch(() => import(FALLBACK_CDN));
