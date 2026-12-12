/**
 * 秀知院纯爱编年史 · 前端资源加载器 (tavern/tavern-entry.mjs)
 * 使用 new URL(..., import.meta.url) 相对路径加载图床版 2D MVU 前端 HTML 与图床清单。
 */
export const FRONTEND_HTML_URL = new URL('../frontend/kaguya-2d-mvu.html', import.meta.url).href;
export const ASSETS_MANIFEST_URL = new URL('../frontend/assets-manifest.json', import.meta.url).href;

export async function fetchStoryFrontendHtml() {
  const resp = await fetch(FRONTEND_HTML_URL, { cache: 'no-cache' });
  if (!resp.ok) {
    throw new Error('HTTP ' + resp.status + ' loading ' + FRONTEND_HTML_URL);
  }
  return await resp.text();
}
