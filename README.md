# 秀知院纯爱编年史 · 2D MVU 全宽前端发布仓库（Poaries β3-8 + GitHub Pages 热更新）

本目录是为你准备好的**完整 GitHub 公开仓库根目录**，全部 56 张美术图片已直连 `https://pic.imoe.pw/...` 图床，无需再传任何大图！

## 一、需一并上传到 GitHub 仓库的文件清单（保持当前目录结构不变）

- `loader.js`（位于 Git 仓库根目录，供 GitHub Pages 固定地址热更新）
- `tavern/fullscreen.mjs`（**酒馆助手唯一需要导入的总入口**，相对 Git 仓库根目录路径为：`tavern/fullscreen.mjs`）
- `tavern/tavern-entry.mjs`（通过 `new URL('../frontend/kaguya-2d-mvu.html', import.meta.url)` 加载前端）
- `frontend/kaguya-2d-mvu.html`（图床直连版 2D MVU 完整前端，约 300 KB）
- `frontend/assets-manifest.json`（56 项图床直链清单）

---

## 二、3 步发布到 GitHub 并开启自动热更新

1. 在 GitHub 新建一个 **Public（公开）** 仓库（例如用户名 `OWNER`，仓库名 `shuchiin-chronicle-ui`）。
2. 打开根目录的 `loader.js`，把第 7～8 行的 `OWNER` 和 `REPO` 改成你的 GitHub 用户名与仓库名，将本文件夹内所有文件推送到 `main` 分支，并打上标签 `v1.0.0`。
3. 进入 GitHub 仓库 **Settings → Pages**，在 **Build and deployment → Source** 选择 `Deploy from a branch`，Branch 选择 `main` + `/ (root)` 并点击 Save。

---

## 三、在酒馆助手（Tavern Helper）里安装（玩家可直接复制粘贴）

> 说明：重新打包后的《秀知院纯爱编年史.png》卡内**已经内置了即开即用的同名全宽脚本**（没推 GitHub 前拖入酒馆也能直接玩！），同时卡内已预置了一条名为 `KaguyaGithubLoader` 的热更新脚本模板。

若需手动在酒馆助手安装或开启远程热更新：
1. 打开角色卡后，点击 **酒馆助手 → 脚本库 → 当前角色卡 → 角色脚本**（最新版角色卡内的 `KaguyaGithubLoader` 已默认为你填好并自动启用；如需手动粘贴安装可复制下面这行）：

```js
import 'https://pancho-p.github.io/tavern-cards-state/loader.js';
```

（如果不使用 GitHub Pages，也可直接按版本号导入国内加速 jsDelivr 地址：）

```js
import 'https://testingcf.jsdelivr.net/gh/Pancho-P/tavern-cards-state@v1.0.2/tavern/fullscreen.mjs';
```

2. **草稿保留基础验收**：
   - 先在酒馆原生底部输入框里打几个字（不发送）；
   - 点击酒馆顶栏下方的 **「🏛️ 打开剧情界面」** → 看到 `16:9` 封面后点击封面进入 2D 剧情终端；
   - 点击右上角 **「← 返回聊天」**；
   - 原生聊天记录完好，刚才打的那几个草稿字仍在输入框中可继续编辑，即代表安装与无损挂载验证通过！
