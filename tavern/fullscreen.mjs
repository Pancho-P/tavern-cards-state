/**
 * 秀知院纯爱编年史 · 酒馆助手全宽剧情总入口 (tavern/fullscreen.mjs · Poaries β3-8 规范)
 * 职责：
 * 1. 酒馆顶栏下方挂载「打开剧情界面」按钮 -> 展示 16:9 居中封面 (max-width: 864px, 四周 16px, 底部暗色渐变标题, 整张可点, 失败纯色兜底)
 * 2. 专用属性 data-kgy-fs-hidden + inert + CSS 隐藏 #chat 与输入区（从 #send_textarea 向上优先找 #form_sheld，其次 #send_form），完整保留原节点、消息与输入草稿
 * 3. 宿主页挂载 >=44x44px、带明显键盘聚焦描边的「← 返回聊天」按钮（封面下方 + 剧情界面右上角），切走角色卡或停用脚本自动恢复
 * 4. 通过 new URL('./tavern-entry.mjs', import.meta.url) 相对路径加载前端页面与图床资源
 */
import { fetchStoryFrontendHtml } from './tavern-entry.mjs';

const WORK_TITLE = '秀知院纯爱编年史 ～天才们的跨校恋爱头脑战～';
const COVER_IMAGE_URL = "https://pic.imoe.pw/2026/12/13/4b1d06dfa1616.jpg";
const EXPECTED_CARD_KEYWORD = '秀知院纯爱编年史';
const HIDDEN_ATTR = 'data-kgy-fs-hidden';
const IS_REMOTE_LOADER = true;

const P = (window.parent && window.parent !== window) ? window.parent : window;
const D = P.document || document;

// If remote GitHub loader.js is already active, built-in fallback yields cleanly; if remote loads after built-in, it upgrades cleanly!
if (!IS_REMOTE_LOADER && P.__KAGUYA_FULLSCREEN__ && P.__KAGUYA_FULLSCREEN__.isRemote) {
  // Remote version takes precedence
} else {
  if (P.__KAGUYA_FULLSCREEN__ && typeof P.__KAGUYA_FULLSCREEN__.destroy === 'function') {
    try { P.__KAGUYA_FULLSCREEN__.destroy(); } catch (_) {}
  }

  let currentMode = 'chat'; // 'chat' | 'cover' | 'story'
  let topLaunchBar = null;
  let stageRoot = null;
  let storyIframe = null;
  let storyLoaded = false;
  let styleEl = null;
  const hiddenHostNodes = new Set();
  const cleanupCallbacks = [];

  function injectHostStyles() {
    styleEl = D.getElementById('kgy-beta38-host-style');
    if (!styleEl) {
      styleEl = D.createElement('style');
      styleEl.id = 'kgy-beta38-host-style';
      D.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      [${HIDDEN_ATTR}="true"] {
        display: none !important;
      }
      .kgy-fs-topbar {
        width: 100%;
        padding: 6px 14px;
        background: linear-gradient(90deg, #120D16 0%, #240F18 50%, #120D16 100%);
        border-bottom: 1.5px solid rgba(212, 175, 55, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        z-index: 95;
        box-sizing: border-box;
      }
      .kgy-fs-open-btn, .kgy-fs-back-btn, .kgy-fs-fallback-enter {
        min-width: 44px;
        min-height: 44px;
        padding: 8px 18px;
        border-radius: 999px;
        border: 1.5px solid #D4AF37;
        background: linear-gradient(135deg, #B81422 0%, #E11D2B 100%);
        color: #FFFFFF;
        font-family: 'Noto Serif SC', 'Microsoft YaHei', sans-serif;
        font-size: 13.5px;
        font-weight: 700;
        letter-spacing: 0.04em;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        box-shadow: 0 4px 14px rgba(225, 29, 43, 0.35);
        transition: transform 0.16s ease, filter 0.16s ease;
      }
      .kgy-fs-back-btn {
        background: rgba(18, 14, 24, 0.94);
        color: #F6DC84;
      }
      .kgy-fs-open-btn:hover, .kgy-fs-back-btn:hover, .kgy-fs-fallback-enter:hover {
        filter: brightness(1.12);
        transform: translateY(-1px);
      }
      .kgy-fs-open-btn:focus-visible,
      .kgy-fs-back-btn:focus-visible,
      .kgy-fs-cover-card:focus-visible,
      .kgy-fs-fallback-enter:focus-visible {
        outline: 3px solid #F6DC84 !important;
        outline-offset: 3px !important;
      }
      .kgy-fs-stage {
        position: fixed;
        inset: 0;
        z-index: 1100;
        background: radial-gradient(circle at 50% 25%, #241019 0%, #0B0A0F 72%);
        display: none;
        flex-direction: column;
        overflow-y: auto;
        box-sizing: border-box;
      }
      .kgy-fs-stage.active {
        display: flex;
      }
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
      .kgy-fs-cover-card:hover .kgy-fs-cover-img {
        transform: scale(1.02);
      }
      .kgy-fs-cover-scrim {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(8, 7, 12, 0.08) 0%, rgba(8, 7, 12, 0.35) 52%, rgba(8, 7, 12, 0.94) 100%);
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        padding: 22px 26px;
        color: #F7F5F2;
      }
      .kgy-fs-cover-title {
        font-family: 'Noto Serif SC', Georgia, serif;
        font-size: clamp(20px, 3vw, 29px);
        font-weight: 800;
        color: #F6DC84;
        text-shadow: 0 2px 12px rgba(0, 0, 0, 0.85);
      }
      .kgy-fs-cover-hint {
        margin-top: 6px;
        font-size: 13.5px;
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
        padding: 24px;
        text-align: center;
        background: linear-gradient(135deg, #1C0D14 0%, #100E17 100%);
      }
      .kgy-fs-cover-card.img-failed .kgy-fs-cover-img,
      .kgy-fs-cover-card.img-failed .kgy-fs-cover-scrim {
        display: none;
      }
      .kgy-fs-cover-card.img-failed .kgy-fs-cover-fallback {
        display: flex;
      }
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
        top: 10px;
        right: 16px;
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
    `;
  }

  // Requirement 2: Locate #chat and walk UPWARD from #send_textarea (#form_sheld first, then #send_form).
  // Hide via dedicated attribute + inert + CSS; preserve DOM nodes, messages, and input draft!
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
    // Defensive sweep in case DOM references changed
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
            <div style="font-size:12px;color:#FF7882;font-weight:700;letter-spacing:0.12em;margin-bottom:4px;">⚜ SHUCHIIN PURE LOVE CHRONICLE · 综漫纯爱杯</div>
            <div class="kgy-fs-cover-title">${WORK_TITLE}</div>
            <div class="kgy-fs-cover-hint">✦ 点击整张封面进入 2D 绯金 MVU 剧情终端（34人动态关系星网 · 三级沙盘 · 自由沙盒 · LIME手机）</div>
          </div>
          <div class="kgy-fs-cover-fallback">
            <div class="kgy-fs-cover-title">${WORK_TITLE}</div>
            <span class="kgy-fs-fallback-enter">▸ 进入剧情</span>
          </div>
        </button>
        <button type="button" class="kgy-fs-back-btn" id="kgyFsBackFromCover">← 返回聊天</button>
      </div>

      <div class="kgy-fs-story-hostbar" id="kgyFsStoryHostBar">
        <button type="button" class="kgy-fs-back-btn" id="kgyFsBackFromStory">← 返回聊天</button>
      </div>

      <div class="kgy-fs-story-wrap" id="kgyFsStoryWrap">
        <iframe class="kgy-fs-iframe" id="kgyFsStoryIframe" title="${WORK_TITLE} 2D剧情界面"></iframe>
      </div>
    `;
    D.body.appendChild(stageRoot);

    const coverCard = stageRoot.querySelector('#kgyFsCoverCard');
    const coverImg = stageRoot.querySelector('#kgyFsCoverImg');
    coverImg.addEventListener('error', () => {
      coverCard.classList.add('img-failed');
    });
    coverImg.addEventListener('load', () => {
      coverCard.classList.remove('img-failed');
    });
    coverImg.src = COVER_IMAGE_URL;

    coverCard.addEventListener('click', () => {
      enterStoryFrontend();
    });
    stageRoot.querySelector('#kgyFsBackFromCover').addEventListener('click', () => {
      returnToChat();
    });
    stageRoot.querySelector('#kgyFsBackFromStory').addEventListener('click', () => {
      returnToChat();
    });
    storyIframe = stageRoot.querySelector('#kgyFsStoryIframe');
  }

  function mountTopBarLauncher() {
    if (topLaunchBar && D.body.contains(topLaunchBar)) return;
    topLaunchBar = D.createElement('div');
    topLaunchBar.id = 'kgy-beta38-topbar';
    topLaunchBar.className = 'kgy-fs-topbar';
    topLaunchBar.innerHTML = `
      <button type="button" class="kgy-fs-open-btn" id="kgyFsOpenCoverBtn">🏛️ 打开剧情界面</button>
      <span style="font-size:12px;color:#D8D2E2;">《秀知院纯爱编年史》2D MVU 全景终端（保留聊天记录与输入草稿）</span>
    `;

    const anchor = D.getElementById('top-bar') || D.getElementById('top-settings-holder');
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(topLaunchBar, anchor.nextSibling);
    } else {
      D.body.insertBefore(topLaunchBar, D.body.firstChild);
    }

    topLaunchBar.querySelector('#kgyFsOpenCoverBtn').addEventListener('click', () => {
      openCover();
    });
  }

  function openCover() {
    ensureStageDom();
    hideHostChatAndInput();
    currentMode = 'cover';
    stageRoot.classList.add('active');
    stageRoot.querySelector('#kgyFsCoverWrap').style.display = 'flex';
    stageRoot.querySelector('#kgyFsStoryWrap').style.display = 'none';
    stageRoot.querySelector('#kgyFsStoryHostBar').style.display = 'none';
  }

  async function enterStoryFrontend() {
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
        storyIframe.srcdoc = '<body style="background:#120D16;color:#F6DC84;font-family:sans-serif;padding:40px;text-align:center;"><h2>剧情前端加载失败，请点击右上角「← 返回聊天」重试</h2></body>';
      }
    }
  }

  function returnToChat() {
    currentMode = 'chat';
    if (stageRoot) {
      stageRoot.classList.remove('active');
      stageRoot.querySelector('#kgyFsStoryHostBar').style.display = 'none';
    }
    restoreHostChatAndInput();
  }

  function checkCardActiveOrRestore() {
    try {
      const ctx = P.SillyTavern && typeof P.SillyTavern.getContext === 'function' ? P.SillyTavern.getContext() : null;
      if (!ctx) return;
      const ch = ctx.characters && ctx.characterId != null ? ctx.characters[ctx.characterId] : null;
      const charName = String(ch?.name || ctx.name2 || '');
      if (charName && !charName.includes('秀知院') && !charName.includes('辉夜')) {
        returnToChat();
        if (topLaunchBar) topLaunchBar.style.display = 'none';
      } else if (topLaunchBar) {
        topLaunchBar.style.display = 'flex';
      }
    } catch (_) {}
  }

  function destroy() {
    returnToChat();
    if (topLaunchBar && topLaunchBar.parentNode) topLaunchBar.parentNode.removeChild(topLaunchBar);
    if (stageRoot && stageRoot.parentNode) stageRoot.parentNode.removeChild(stageRoot);
    if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    cleanupCallbacks.forEach((fn) => { try { fn(); } catch (_) {} });
    topLaunchBar = null;
    stageRoot = null;
    storyIframe = null;
    storyLoaded = false;
  }

  injectHostStyles();
  mountTopBarLauncher();

  try {
    const onUnload = () => restoreHostChatAndInput();
    P.addEventListener('pagehide', onUnload);
    P.addEventListener('beforeunload', onUnload);
    cleanupCallbacks.push(() => {
      P.removeEventListener('pagehide', onUnload);
      P.removeEventListener('beforeunload', onUnload);
    });

    if (typeof P.eventOn === 'function') {
      if (P.tavern_events && P.tavern_events.CHAT_CHANGED) {
        P.eventOn(P.tavern_events.CHAT_CHANGED, checkCardActiveOrRestore);
      }
      if (typeof P.getButtonEvent === 'function') {
        P.eventOn(P.getButtonEvent('🏛️ 打开剧情界面'), openCover);
      }
    }
  } catch (_) {}

  P.__KAGUYA_FULLSCREEN__ = {
    isRemote: IS_REMOTE_LOADER,
    openCover,
    enterStoryFrontend,
    returnToChat,
    destroy,
    getMode: () => currentMode,
  };
}

