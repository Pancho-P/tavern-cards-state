/**
 * 秀知院纯爱编年史 · GitHub Pages 固定热更新入口 (loader.js)
 * 玩家在酒馆助手角色脚本中只需永久导入：
 *   import 'https://OWNER.github.io/REPO/loader.js';
 * 后续发新版时只需修改下方 RELEASE_TAG (如 'v1.0.1') 并推送 main 分支，所有玩家刷新酒馆即自动升级！
 */
const OWNER = 'Pancho-P';
const REPO = 'tavern-cards-state';
const RELEASE_TAG = 'v1.0.0';

const PRIMARY_CDN = `https://testingcf.jsdelivr.net/gh/${OWNER}/${REPO}@${RELEASE_TAG}/tavern/fullscreen.mjs`;
const FALLBACK_CDN = `https://cdn.jsdelivr.net/gh/${OWNER}/${REPO}@${RELEASE_TAG}/tavern/fullscreen.mjs`;

import(PRIMARY_CDN).catch(() => import(FALLBACK_CDN));
