/**
 * 秀知院纯爱编年史 · V1.0 正式版全景学园与游玩指引总入口 (tavern/fullscreen.mjs)
 */
import { fetchStoryFrontendHtml } from './tavern-entry.mjs';

const WORK_TITLE = '秀知院纯爱编年史 V1.0 ～天才们的跨校恋爱头脑战～';
const COVER_IMAGE_URL = "https://pic.imoe.pw/2026/12/13/f58842c45a6d6.jpg";
const HIDDEN_ATTR = 'data-kgy-fs-hidden';
const IS_REMOTE_LOADER = true;

function resolveHostWindow() {
  try { if (window.document && window.document.getElementById('chat')) return window; } catch (_) {}
  try { if (window.parent && window.parent !== window && window.parent.document && window.parent.document.getElementById('chat')) return window.parent; } catch (_) {}
  try { if (window.top && window.top !== window && window.top.document && window.top.document.getElementById('chat')) return window.top; } catch (_) {}
  return (window.parent && window.parent !== window) ? window.parent : window;
}

const P = resolveHostWindow();
const D = P.document || document;

const BUILD_REV = 2026121304;
const QR_COLLAPSE_KEY = 'kaguya_qr_collapse_v1';

if (!IS_REMOTE_LOADER && P.__KAGUYA_FULLSCREEN__ && P.__KAGUYA_FULLSCREEN__.isRemote && Number(P.__KAGUYA_FULLSCREEN__.buildRev || 0) >= BUILD_REV) {
  // Remote hot-update loader with newer or equal BUILD_REV is active
} else {
  if (P.__KAGUYA_FULLSCREEN__ && typeof P.__KAGUYA_FULLSCREEN__.destroy === 'function') {
    try { P.__KAGUYA_FULLSCREEN__.destroy(); } catch (_) {}
  }

  let currentMode = 'chat';
  let topLaunchBar = null;
  let stageRoot = null;
  let storyIframe = null;
  let storyLoaded = false;
  let styleEl = null;
  let isDestroyed = false;
  let watchTimer = null;
  const pendingTimers = new Set();
  const hiddenHostNodes = new Set();
  const cleanupCallbacks = [];

  // Collapsible Quick-Reply / Script-Button bar controller (inspired by 赛琉弥斯 折叠按钮, zero deps)
  let qrCollapsed = false;
  try { qrCollapsed = P.localStorage.getItem(QR_COLLAPSE_KEY) === '1'; } catch (_) {}
  let qrForm = null;
  let qrBars = [];
  let qrSlot = null;
  let qrToggleBtn = null;
  let qrTransitionTimer = null;
  let qrRafId = null;
  let qrObserver = null;

  function isKaguyaCharObj(ch) {
    if (!ch || typeof ch !== 'object') return false;
    const nm = String(ch.name || (ch.data && ch.data.name) || '');
    const world = String((ch.data && ch.data.extensions && ch.data.extensions.world) || '');
    return nm.indexOf('秀知院') !== -1 || world.indexOf('秀知院') !== -1;
  }

  function isTargetCardActive() {
    try {
      const st = (P && P.SillyTavern) || (typeof SillyTavern !== 'undefined' ? SillyTavern : null);
      if (!st || typeof st.getContext !== 'function') return true;
      const ctx = st.getContext();
      if (!ctx) return false;
      if (ctx.groupId) {
        const groups = Array.isArray(ctx.groups) ? ctx.groups : [];
        const grp = groups.find((g) => g && String(g.id) === String(ctx.groupId));
        const members = Array.isArray(grp && grp.members) ? grp.members : [];
        const chars = Array.isArray(ctx.characters) ? ctx.characters : [];
        return members.some((av) => {
          const m = chars.find((c) => c && (c.avatar === av || c.name === av));
          return isKaguyaCharObj(m);
        });
      }
      const chid = ctx.characterId;
      if (chid === undefined || chid === null || chid === '' || Number(chid) < 0) return false;
      const ch = ctx.characters && ctx.characters[chid];
      if (ch) return isKaguyaCharObj(ch);
      return String(ctx.name2 || '').indexOf('秀知院') !== -1;
    } catch (_) {
      return false;
    }
  }

  function resolveHelperFn(name) {
    try { if (typeof window !== 'undefined' && typeof window[name] === 'function') return window[name]; } catch (_) {}
    try { if (typeof globalThis !== 'undefined' && typeof globalThis[name] === 'function') return globalThis[name]; } catch (_) {}
    try { if (P && typeof P[name] === 'function') return P[name]; } catch (_) {}
    try { if (P && P.TavernHelper && typeof P.TavernHelper[name] === 'function') return P.TavernHelper[name]; } catch (_) {}
    return null;
  }

  function injectHostStyles() {
    styleEl = D.getElementById('kgy-beta38-host-style');
    if (!styleEl) {
      styleEl = D.createElement('style');
      styleEl.id = 'kgy-beta38-host-style';
      D.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      [${HIDDEN_ATTR}="true"] { display: none !important; }
      .kgy-fs-topbar {
        width: 100%;
        padding: 6px 12px;
        background: linear-gradient(90deg, #120D16 0%, #240F18 50%, #120D16 100%);
        border-bottom: 1.5px solid rgba(212, 175, 55, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        z-index: 95;
        box-sizing: border-box;
      }
      .kgy-fs-open-btn, .kgy-fs-sub-btn, .kgy-fs-back-btn, .kgy-fs-fallback-enter {
        min-width: 44px;
        min-height: 44px;
        padding: 8px 15px;
        border-radius: 999px;
        border: 1.5px solid #D4AF37;
        background: linear-gradient(135deg, #B81422 0%, #E11D2B 100%);
        color: #FFFFFF;
        font-family: 'Noto Serif SC', 'Microsoft YaHei', sans-serif;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.03em;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        box-shadow: 0 4px 14px rgba(225, 29, 43, 0.35);
        transition: transform 0.16s ease, filter 0.16s ease;
      }
      .kgy-fs-sub-btn, .kgy-fs-back-btn {
        background: rgba(18, 14, 24, 0.94);
        color: #F6DC84;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
      }
      .kgy-fs-open-btn:hover, .kgy-fs-sub-btn:hover, .kgy-fs-back-btn:hover, .kgy-fs-fallback-enter:hover {
        filter: brightness(1.12);
        transform: translateY(-1px);
      }
      .kgy-fs-open-btn:focus-visible,
      .kgy-fs-sub-btn:focus-visible,
      .kgy-fs-back-btn:focus-visible,
      .kgy-fs-cover-card:focus-visible,
      .kgy-fs-fallback-enter:focus-visible {
        outline: 3px solid #F6DC84 !important;
        outline-offset: 3px !important;
      }
      .kgy-fs-stage {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        z-index: 1100;
        background: radial-gradient(circle at 50% 25%, #241019 0%, #0B0A0F 72%);
        display: none;
        flex-direction: column;
        overflow-y: auto;
        box-sizing: border-box;
        padding-top: env(safe-area-inset-top, 0px);
        padding-bottom: env(safe-area-inset-bottom, 0px);
      }
      .kgy-fs-stage.active { display: flex; }
      .kgy-fs-cover-wrap {
        margin: auto;
        width: 100%;
        max-width: 896px;
        padding: 16px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
      }
      .kgy-fs-cover-card {
        position: relative;
        width: 100%;
        max-width: 864px;
        aspect-ratio: 16 / 9;
        border-radius: 14px;
        overflow: hidden;
        border: 2px solid rgba(212, 175, 55, 0.72);
        background: linear-gradient(135deg, #1B0D14 0%, #0E0D14 55%, #2B101B 100%);
        box-shadow: 0 20px 52px rgba(0, 0, 0, 0.72);
        cursor: pointer;
        padding: 0;
        text-align: left;
        display: block;
      }
      .kgy-fs-cover-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.35s ease;
      }
      .kgy-fs-cover-card:hover .kgy-fs-cover-img { transform: scale(1.02); }
      .kgy-fs-cover-scrim {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(8, 7, 12, 0.08) 0%, rgba(8, 7, 12, 0.36) 50%, rgba(8, 7, 12, 0.94) 100%);
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        padding: 20px 24px;
        color: #F7F5F2;
      }
      .kgy-fs-cover-title {
        font-family: 'Noto Serif SC', Georgia, serif;
        font-size: clamp(17px, 3vw, 28px);
        font-weight: 800;
        color: #F6DC84;
        text-shadow: 0 2px 12px rgba(0, 0, 0, 0.85);
      }
      .kgy-fs-cover-hint {
        margin-top: 5px;
        font-size: clamp(11.5px, 1.8vw, 13.5px);
        color: #EAE4F2;
        opacity: 0.92;
      }
      .kgy-fs-cover-fallback {
        position: absolute;
        inset: 0;
        display: none;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        padding: 20px;
        text-align: center;
        background: linear-gradient(135deg, #1C0D14 0%, #100E17 100%);
      }
      .kgy-fs-cover-card.img-failed .kgy-fs-cover-img,
      .kgy-fs-cover-card.img-failed .kgy-fs-cover-scrim { display: none; }
      .kgy-fs-cover-card.img-failed .kgy-fs-cover-fallback { display: flex; }
      .kgy-fs-story-wrap {
        position: relative;
        flex: 1;
        width: 100%;
        height: 100%;
        display: none;
        flex-direction: column;
      }
      .kgy-fs-story-hostbar {
        position: fixed;
        top: calc(8px + env(safe-area-inset-top, 0px));
        right: 12px;
        z-index: 1250;
        display: none;
      }
      .kgy-fs-iframe {
        flex: 1;
        width: 100%;
        height: 100%;
        border: none;
        background: #0B0B0E;
      }
      @media (max-width: 600px) {
        .kgy-fs-topbar { padding: 5px 8px; gap: 6px; }
        .kgy-fs-open-btn, .kgy-fs-sub-btn { padding: 6px 11px; font-size: 12px; min-height: 40px; }
        .kgy-fs-cover-scrim { padding: 14px 16px; }
        .kgy-fs-back-btn { padding: 6px 12px; font-size: 12.5px; }
      }

      /* Collapsible Quick-Reply / Script-Button Bar (秀知院绯金风格折叠拉手) */
      #send_form.kgy-qr-collapse > .kgy-qr-collapse__bar { min-height: 0; }
      #send_form.kgy-qr-collapse.kgy-qr-collapse--transitioning > .kgy-qr-collapse__bar {
        height: var(--kgy-qr-expanded-height, auto);
        max-height: var(--kgy-qr-expanded-height, none);
        overflow: hidden;
        transition: height 180ms cubic-bezier(0.22, 1, 0.36, 1), max-height 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease-out;
      }
      #send_form.kgy-qr-collapse.kgy-qr-collapse--collapsed > .kgy-qr-collapse__bar {
        height: 0 !important;
        min-height: 0 !important;
        max-height: 0 !important;
        margin-block: 0 !important;
        padding-block: 0 !important;
        overflow: hidden !important;
        border-block-width: 0 !important;
        opacity: 0;
        pointer-events: none;
      }
      #send_form.kgy-qr-collapse > .kgy-qr-collapse__slot {
        order: 2;
        display: flex;
        width: 100%;
        min-width: 0;
        height: 22px;
        align-items: flex-end;
        justify-content: center;
        flex: 0 0 100%;
      }
      #send_form.kgy-qr-collapse > .kgy-qr-collapse__slot[hidden] { display: none !important; }
      .kgy-qr-collapse__toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-width: 58px;
        height: 21px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid rgba(212, 175, 55, 0.65);
        border-bottom: 0;
        border-radius: 7px 7px 0 0;
        color: #F6DC84;
        background: linear-gradient(180deg, rgba(32, 14, 22, 0.94), rgba(16, 12, 20, 0.96));
        font-size: 11.5px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        opacity: 0.86;
        transition: color 150ms ease-out, background 150ms ease-out, opacity 150ms ease-out;
        -webkit-tap-highlight-color: transparent;
      }
      .kgy-qr-collapse__toggle:hover {
        color: #FFFFFF;
        background: linear-gradient(180deg, #B81422, #7A0E18);
        opacity: 1;
      }
      .kgy-qr-collapse__toggle:focus-visible {
        outline: 2px solid #F6DC84;
        outline-offset: 1px;
        opacity: 1;
      }
      @media (prefers-reduced-motion: reduce) {
        #send_form.kgy-qr-collapse.kgy-qr-collapse--transitioning > .kgy-qr-collapse__bar,
        .kgy-qr-collapse__toggle { transition: none; }
      }
    `;
  }

  function clearQrTransition() {
    if (qrTransitionTimer !== null) {
      try { P.clearTimeout(qrTransitionTimer); } catch (_) {}
      qrTransitionTimer = null;
    }
    if (qrForm) qrForm.classList.remove('kgy-qr-collapse--transitioning');
  }

  function teardownQrCollapse() {
    clearQrTransition();
    if (qrRafId !== null) {
      try { P.cancelAnimationFrame(qrRafId); } catch (_) {}
      qrRafId = null;
    }
    if (qrObserver) {
      try { qrObserver.disconnect(); } catch (_) {}
      qrObserver = null;
    }
    if (qrForm) {
      qrForm.classList.remove('kgy-qr-collapse', 'kgy-qr-collapse--collapsed', 'kgy-qr-collapse--transitioning');
    }
    qrBars.forEach((bar) => {
      if (!bar) return;
      bar.classList.remove('kgy-qr-collapse__bar');
      bar.style.removeProperty('--kgy-qr-expanded-height');
      bar.removeAttribute('aria-hidden');
      try { bar.inert = false; } catch (_) {}
    });
    if (qrSlot && qrSlot.parentNode) qrSlot.parentNode.removeChild(qrSlot);
    const straySlot = D.getElementById('kgyQrCollapseSlot');
    if (straySlot && straySlot.parentNode) straySlot.parentNode.removeChild(straySlot);
    qrForm = null;
    qrBars = [];
    qrSlot = null;
    qrToggleBtn = null;
  }

  function updateQrToggleVisuals() {
    if (!qrToggleBtn) return;
    const tip = qrCollapsed ? '展开快捷按钮' : '收起快捷按钮';
    qrToggleBtn.setAttribute('aria-expanded', String(!qrCollapsed));
    qrToggleBtn.setAttribute('aria-label', tip);
    qrToggleBtn.title = tip;
    qrToggleBtn.textContent = qrCollapsed ? '▾ 按钮' : '▴ 收起';
    qrBars.forEach((bar) => {
      if (!bar) return;
      try { bar.inert = qrCollapsed; } catch (_) {}
      bar.setAttribute('aria-hidden', String(qrCollapsed));
    });
  }

  function setQrCollapsed(nextVal, animate) {
    qrCollapsed = !!nextVal;
    try { P.localStorage.setItem(QR_COLLAPSE_KEY, qrCollapsed ? '1' : '0'); } catch (_) {}
    if (!qrForm) return;
    clearQrTransition();
    qrBars.forEach((bar) => {
      if (!bar) return;
      const h = Math.max(bar.scrollHeight || 0, 0) + 'px';
      bar.style.setProperty('--kgy-qr-expanded-height', h);
    });
    if (animate) {
      qrForm.classList.add('kgy-qr-collapse--transitioning');
      void qrForm.offsetHeight;
    }
    qrForm.classList.toggle('kgy-qr-collapse--collapsed', qrCollapsed);
    updateQrToggleVisuals();
    if (animate) {
      qrTransitionTimer = P.setTimeout(() => clearQrTransition(), 200);
    }
  }

  function hasVisibleQrChildren(bar) {
    if (!bar) return false;
    return Array.from(bar.children || []).some((el) => {
      if (!el || el.nodeType !== 1) return false;
      try {
        const cs = P.getComputedStyle ? P.getComputedStyle(el) : null;
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
      } catch (_) {}
      if (el.hidden) return false;
      return Boolean(
        (el.matches && el.matches('button, input, select, textarea, a[href], [role="button"], .qr--button')) ||
        (el.querySelector && el.querySelector('button, input, select, textarea, a[href], [role="button"], .qr--button')) ||
        String(el.textContent || '').trim()
      );
    });
  }

  function syncQrCollapseDom() {
    qrRafId = null;
    if (isDestroyed || !isTargetCardActive()) {
      teardownQrCollapse();
      return;
    }
    const form = D.querySelector('#send_form');
    const nonQr = form ? form.querySelector('#nonQRFormItems') : null;
    if (!form || !nonQr) {
      if (qrForm) teardownQrCollapse();
      return;
    }
    if (qrForm !== form) {
      teardownQrCollapse();
      qrForm = form;
      qrForm.classList.add('kgy-qr-collapse');
    }
    if (!qrSlot || !qrForm.contains(qrSlot)) {
      qrSlot = D.getElementById('kgyQrCollapseSlot') || D.createElement('div');
      qrSlot.id = 'kgyQrCollapseSlot';
      qrSlot.className = 'kgy-qr-collapse__slot';
      qrSlot.innerHTML = '';
      qrToggleBtn = D.createElement('button');
      qrToggleBtn.type = 'button';
      qrToggleBtn.className = 'kgy-qr-collapse__toggle';
      qrToggleBtn.addEventListener('click', () => setQrCollapsed(!qrCollapsed, true));
      qrSlot.appendChild(qrToggleBtn);
      qrForm.insertBefore(qrSlot, nonQr);
    } else if (qrSlot.nextElementSibling !== nonQr) {
      qrForm.insertBefore(qrSlot, nonQr);
    }

    const foundBars = Array.from(qrForm.children || []).filter((el) => el && (el.id === 'qr--bar' || el.id === 'qr-bar'));
    qrBars.forEach((oldBar) => {
      if (!foundBars.includes(oldBar)) {
        oldBar.classList.remove('kgy-qr-collapse__bar');
        oldBar.style.removeProperty('--kgy-qr-expanded-height');
        oldBar.removeAttribute('aria-hidden');
        try { oldBar.inert = false; } catch (_) {}
      }
    });
    qrBars = foundBars;
    qrBars.forEach((bar) => {
      bar.classList.add('kgy-qr-collapse__bar');
      const h = Math.max(bar.scrollHeight || 0, 0) + 'px';
      bar.style.setProperty('--kgy-qr-expanded-height', h);
    });

    const anyVisible = qrBars.some((b) => hasVisibleQrChildren(b));
    if (qrSlot) qrSlot.hidden = !anyVisible;
    if (qrToggleBtn) qrToggleBtn.setAttribute('aria-controls', qrBars.map((b) => b.id).filter(Boolean).join(' '));
    qrForm.classList.toggle('kgy-qr-collapse--collapsed', qrCollapsed && anyVisible);
    updateQrToggleVisuals();

    if (!qrObserver && typeof P.MutationObserver === 'function') {
      qrObserver = new P.MutationObserver(() => scheduleQrSync());
      try { qrObserver.observe(qrForm, { childList: true, subtree: true }); } catch (_) {}
    }
  }

  function scheduleQrSync() {
    if (isDestroyed || !isTargetCardActive()) return;
    if (qrRafId !== null) return;
    if (typeof P.requestAnimationFrame === 'function') {
      qrRafId = P.requestAnimationFrame(syncQrCollapseDom);
    } else {
      syncQrCollapseDom();
    }
  }

  function resolveInputContainer() {
    const ta = D.getElementById('send_textarea');
    if (ta) {
      let cur = ta.parentElement;
      let sendFormCandidate = null;
      while (cur && cur !== D.body) {
        if (cur.id === 'form_sheld') return cur;
        if (cur.id === 'send_form' && !sendFormCandidate) sendFormCandidate = cur;
        cur = cur.parentElement;
      }
      if (sendFormCandidate) return sendFormCandidate;
    }
    return D.getElementById('form_sheld') || D.getElementById('send_form') || null;
  }

  function hideHostChatAndInput() {
    const chatEl = D.getElementById('chat');
    const inputContainer = resolveInputContainer();
    [chatEl, inputContainer].filter(Boolean).forEach((el) => {
      el.setAttribute(HIDDEN_ATTR, 'true');
      el.setAttribute('inert', '');
      try { el.inert = true; } catch (_) {}
      hiddenHostNodes.add(el);
    });
  }

  function restoreHostChatAndInput() {
    hiddenHostNodes.forEach((el) => {
      if (!el) return;
      el.removeAttribute(HIDDEN_ATTR);
      el.removeAttribute('inert');
      try { el.inert = false; } catch (_) {}
    });
    hiddenHostNodes.clear();
    D.querySelectorAll(`[${HIDDEN_ATTR}]`).forEach((el) => {
      el.removeAttribute(HIDDEN_ATTR);
      el.removeAttribute('inert');
      try { el.inert = false; } catch (_) {}
    });
  }

  function ensureStageDom() {
    if (stageRoot && D.body.contains(stageRoot)) return;

    stageRoot = D.createElement('div');
    stageRoot.id = 'kgy-beta38-stage';
    stageRoot.className = 'kgy-fs-stage';
    stageRoot.innerHTML = `
      <div class="kgy-fs-cover-wrap" id="kgyFsCoverWrap">
        <button type="button" class="kgy-fs-cover-card" id="kgyFsCoverCard" aria-label="点击封面进入${WORK_TITLE}剧情界面">
          <img class="kgy-fs-cover-img" id="kgyFsCoverImg" alt="${WORK_TITLE}" />
          <div class="kgy-fs-cover-scrim">
            <div style="font-size:11.5px;color:#FF7882;font-weight:700;letter-spacing:0.12em;margin-bottom:4px;">⚜ SHUCHIIN ACADEMY · V1.0 正式版</div>
            <div class="kgy-fs-cover-title">${WORK_TITLE}</div>
            <div class="kgy-fs-cover-hint">✦ 点击封面进入 2D 全景学园沙盘（动态博弈手账 · 立绘工坊与自定义档案 · 34人关系星网 · LIME 手机）</div>
          </div>
          <div class="kgy-fs-cover-fallback">
            <div class="kgy-fs-cover-title">${WORK_TITLE}</div>
            <span class="kgy-fs-fallback-enter">▸ 进入剧情</span>
          </div>
        </button>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="kgy-fs-open-btn" id="kgyFsDirect2dFromCover">♟️ 进入 2D全景沙盘</button>
          <button type="button" class="kgy-fs-sub-btn" id="kgyFsDirectGuideFromCover">📖 打开游玩指引</button>
          <button type="button" class="kgy-fs-back-btn" id="kgyFsBackFromCover">← 返回聊天（普通正文）</button>
        </div>
      </div>

      <div class="kgy-fs-story-hostbar" id="kgyFsStoryHostBar">
        <button type="button" class="kgy-fs-back-btn" id="kgyFsBackFromStory" aria-label="返回聊天切换普通正文模式">📜 返回聊天（普通正文）</button>
      </div>

      <div class="kgy-fs-story-wrap" id="kgyFsStoryWrap">
        <iframe class="kgy-fs-iframe" id="kgyFsStoryIframe" title="${WORK_TITLE} 剧情界面"></iframe>
      </div>
    `;
    D.body.appendChild(stageRoot);

    const coverCard = stageRoot.querySelector('#kgyFsCoverCard');
    const coverImg = stageRoot.querySelector('#kgyFsCoverImg');
    coverImg.addEventListener('error', () => coverCard.classList.add('img-failed'));
    coverImg.addEventListener('load', () => coverCard.classList.remove('img-failed'));
    coverImg.src = COVER_IMAGE_URL;

    coverCard.addEventListener('click', () => enterStoryFrontend('2d', 'floor'));
    stageRoot.querySelector('#kgyFsDirect2dFromCover').addEventListener('click', () => enterStoryFrontend('2d', 'floor'));
    stageRoot.querySelector('#kgyFsDirectGuideFromCover').addEventListener('click', () => enterStoryFrontend('guide', 'guide'));
    stageRoot.querySelector('#kgyFsBackFromCover').addEventListener('click', () => returnToChat());
    stageRoot.querySelector('#kgyFsBackFromStory').addEventListener('click', () => returnToChat());
    storyIframe = stageRoot.querySelector('#kgyFsStoryIframe');
  }

  function mountTopBarLauncher() {
    if (topLaunchBar && D.body.contains(topLaunchBar)) return;
    topLaunchBar = D.createElement('div');
    topLaunchBar.id = 'kgy-beta38-topbar';
    topLaunchBar.className = 'kgy-fs-topbar';
    topLaunchBar.innerHTML = `
      <button type="button" class="kgy-fs-open-btn" id="kgyFsEnter2dBtn">♟️ 2D前端互动模式</button>
      <button type="button" class="kgy-fs-sub-btn" id="kgyFsOpenGuideBtn">📖 游玩指引</button>
      <button type="button" class="kgy-fs-sub-btn" id="kgyFsCycleProseStyleBtn">🎨 切换书卷/无包裹</button>
    `;

    const anchor = D.getElementById('top-bar') || D.getElementById('top-settings-holder');
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(topLaunchBar, anchor.nextSibling);
    } else {
      D.body.insertBefore(topLaunchBar, D.body.firstChild);
    }

    topLaunchBar.querySelector('#kgyFsEnter2dBtn').addEventListener('click', () => enterStoryFrontend('2d', 'floor'));
    topLaunchBar.querySelector('#kgyFsOpenGuideBtn').addEventListener('click', () => enterStoryFrontend('guide', 'guide'));
    topLaunchBar.querySelector('#kgyFsCycleProseStyleBtn').addEventListener('click', function () {
      if (P.__KAGUYA_PROSE_BEAUTIFIER__ && typeof P.__KAGUYA_PROSE_BEAUTIFIER__.cycleStyle === 'function') {
        const nextStyle = P.__KAGUYA_PROSE_BEAUTIFIER__.cycleStyle();
        this.textContent = '🎨 书卷：' + nextStyle;
      }
    });
  }

  function openCover() {
    if (isDestroyed || !isTargetCardActive()) return;
    ensureStageDom();
    hideHostChatAndInput();
    currentMode = 'cover';
    stageRoot.classList.add('active');
    stageRoot.querySelector('#kgyFsCoverWrap').style.display = 'flex';
    stageRoot.querySelector('#kgyFsStoryWrap').style.display = 'none';
    stageRoot.querySelector('#kgyFsStoryHostBar').style.display = 'none';
  }

  async function enterStoryFrontend(playmode, targetView, charId, actorName, draftText, ocGender) {
    if (isDestroyed || !isTargetCardActive()) return;
    const desiredMode = playmode || '2d';
    const desiredView = targetView || (desiredMode === 'guide' ? 'guide' : 'floor');
    P.__KAGUYA_INITIAL_BOOT__ = {
      playmode: desiredMode,
      view: desiredView,
      charId: charId || null,
      actorName: actorName || null,
      draftText: draftText || null,
      ocGender: ocGender || null,
    };

    ensureStageDom();
    hideHostChatAndInput();
    currentMode = 'story';
    stageRoot.classList.add('active');
    stageRoot.querySelector('#kgyFsCoverWrap').style.display = 'none';
    stageRoot.querySelector('#kgyFsStoryWrap').style.display = 'flex';
    stageRoot.querySelector('#kgyFsStoryHostBar').style.display = 'block';

    if (!storyLoaded && storyIframe) {
      try {
        const htmlContent = await (fetchStoryFrontendHtml());
        storyIframe.srcdoc = htmlContent;
        storyLoaded = true;
      } catch (err) {
        console.error('[KaguyaFullscreen] Failed to load story frontend:', err);
        storyIframe.srcdoc = '<body style="background:#120D16;color:#F6DC84;font-family:sans-serif;padding:40px;text-align:center;"><h2>界面加载未能完成，请点击右上角「📜 返回聊天（普通正文）」稍后重试</h2></body>';
      }
    } else if (storyIframe && storyIframe.contentWindow) {
      try {
        storyIframe.contentWindow.postMessage({
          __kaguya_host_to_panel__: true,
          playmode: desiredMode,
          view: desiredView,
          charId: charId || null,
          actorName: actorName || null,
          draftText: draftText || null,
          ocGender: ocGender || null,
        }, '*');
      } catch (_) {}
    }
  }

  function returnToChat() {
    currentMode = 'chat';
    if (stageRoot) {
      stageRoot.classList.remove('active');
      stageRoot.querySelector('#kgyFsStoryHostBar').style.display = 'none';
    }
    restoreHostChatAndInput();
    if (P.__KAGUYA_PROSE_BEAUTIFIER__ && typeof P.__KAGUYA_PROSE_BEAUTIFIER__.scan === 'function') {
      try { P.__KAGUYA_PROSE_BEAUTIFIER__.scan(); } catch (_) {}
    }
  }

  function onBridgeMessage(ev) {
    if (isDestroyed || !isTargetCardActive()) return;
    const d = ev && ev.data;
    if (!d || !d.__kaguya_bridge__) return;
    if (d.cmd === 'ENTER_2D') {
      if (d.draftText) {
        const ta = D.querySelector('#send_textarea');
        if (ta) {
          ta.value = d.draftText;
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      enterStoryFrontend(d.playmode || '2d', d.view || 'floor', d.charId || null, d.actorName || null, d.draftText || null, d.ocGender || null);
    } else if (d.cmd === 'OPEN_GUIDE') {
      enterStoryFrontend('guide', 'guide');
    } else if (d.cmd === 'EXIT_TO_PROSE') {
      returnToChat();
    } else if (d.cmd === 'SET_PROSE_STYLE' && d.style) {
      if (P.__KAGUYA_PROSE_BEAUTIFIER__ && typeof P.__KAGUYA_PROSE_BEAUTIFIER__.setStylePref === 'function') {
        P.__KAGUYA_PROSE_BEAUTIFIER__.setStylePref(d.style);
      }
    } else if (d.cmd === 'FILL_OR_SEND' && typeof d.text === 'string') {
      const ta = D.querySelector('#send_textarea');
      if (ta) {
        ta.value = d.text;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        if (d.autoSend) {
          const sb = D.querySelector('#send_but');
          if (sb) sb.click();
        } else {
          ta.focus();
        }
      }
    } else if (d.cmd === 'OPEN_PHONE_DM' && d.name) {
      if (P.KaguyaPhone && typeof P.KaguyaPhone.openChatByName === 'function') {
        P.KaguyaPhone.openChatByName(d.name);
      } else if (P.KaguyaPhone && typeof P.KaguyaPhone.open === 'function') {
        P.KaguyaPhone.open();
      }
    }
  }

  function hideOrRemoveInactiveHostUi() {
    returnToChat();
    teardownQrCollapse();
    if (topLaunchBar && topLaunchBar.parentNode) {
      topLaunchBar.parentNode.removeChild(topLaunchBar);
    }
    topLaunchBar = null;
    if (stageRoot && stageRoot.parentNode) {
      stageRoot.parentNode.removeChild(stageRoot);
    }
    stageRoot = null;
    storyIframe = null;
    storyLoaded = false;
    if (styleEl && styleEl.parentNode) {
      styleEl.parentNode.removeChild(styleEl);
    }
    styleEl = null;
  }

  function checkCardActiveOrRestore() {
    if (isDestroyed) return;
    try {
      if (!isTargetCardActive()) {
        hideOrRemoveInactiveHostUi();
      } else {
        injectHostStyles();
        mountTopBarLauncher();
        if (topLaunchBar) topLaunchBar.style.display = 'flex';
        scheduleQrSync();
      }
    } catch (_) {}
  }

  function scheduleActiveSync() {
    if (isDestroyed) return;
    checkCardActiveOrRestore();
    [120, 450].forEach((delay) => {
      const tid = setTimeout(() => {
        pendingTimers.delete(tid);
        checkCardActiveOrRestore();
      }, delay);
      pendingTimers.add(tid);
    });
  }

  function destroy() {
    if (isDestroyed) return;
    isDestroyed = true;
    if (watchTimer !== null) {
      try { clearInterval(watchTimer); } catch (_) {}
      watchTimer = null;
    }
    pendingTimers.forEach((tid) => { try { clearTimeout(tid); } catch (_) {} });
    pendingTimers.clear();
    try { window.removeEventListener('pagehide', destroy); } catch (_) {}
    try { window.removeEventListener('unload', destroy); } catch (_) {}
    hideOrRemoveInactiveHostUi();
    cleanupCallbacks.forEach((fn) => {
      try {
        if (typeof fn === 'function') fn();
        else if (fn && typeof fn.stop === 'function') fn.stop();
      } catch (_) {}
    });
    cleanupCallbacks.length = 0;
    try {
      if (P.__KAGUYA_FULLSCREEN__ === api) delete P.__KAGUYA_FULLSCREEN__;
    } catch (_) {}
  }

  function trackDisposer(d) {
    if (typeof d === 'function' || (d && typeof d.stop === 'function')) {
      cleanupCallbacks.push(d);
    }
  }

  checkCardActiveOrRestore();

  P.addEventListener('message', onBridgeMessage);
  cleanupCallbacks.push(() => P.removeEventListener('message', onBridgeMessage));

  try {
    const onParentUnload = () => restoreHostChatAndInput();
    P.addEventListener('pagehide', onParentUnload);
    P.addEventListener('beforeunload', onParentUnload);
    cleanupCallbacks.push(() => {
      P.removeEventListener('pagehide', onParentUnload);
      P.removeEventListener('beforeunload', onParentUnload);
    });

    window.addEventListener('pagehide', destroy);
    window.addEventListener('unload', destroy);

    const evOn = resolveHelperFn('eventOn');
    const getBtnEv = resolveHelperFn('getButtonEvent');
    const tev = (typeof tavern_events !== 'undefined' ? tavern_events : null) || P.tavern_events || {};
    if (evOn) {
      const switchEvs = Array.from(new Set([
        tev.CHAT_CHANGED,
        tev.CHARACTER_SELECTED,
        tev.GROUP_SELECTED,
        tev.CHAT_LOADED,
      ].filter(Boolean)));
      switchEvs.forEach((ev) => {
        trackDisposer(evOn(ev, scheduleActiveSync));
      });
      if (getBtnEv) {
        const b1 = getBtnEv('♟️ 2D前端互动模式');
        if (b1) trackDisposer(evOn(b1, () => enterStoryFrontend('2d', 'floor')));
        const b2 = getBtnEv('📖 游玩指引');
        if (b2) trackDisposer(evOn(b2, () => enterStoryFrontend('guide', 'guide')));
      }
    }

    const st = (P && P.SillyTavern) || (typeof SillyTavern !== 'undefined' ? SillyTavern : null);
    if (st && typeof st.getContext === 'function') {
      watchTimer = setInterval(() => {
        if (!isDestroyed) checkCardActiveOrRestore();
      }, 1200);
    }
  } catch (_) {}

  const api = {
    isRemote: IS_REMOTE_LOADER,
    version: '1.0.0',
    buildRev: BUILD_REV,
    isTargetCardActive,
    syncVisibility: checkCardActiveOrRestore,
    setQrCollapsed,
    openCover,
    enterStoryFrontend,
    returnToChat,
    destroy,
    getMode: () => currentMode,
  };

  P.__KAGUYA_FULLSCREEN__ = api;
}

