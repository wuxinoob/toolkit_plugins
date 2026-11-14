# 本地开发目录与发布指引（Local Dev Guide）

> 本文件用于记录本机 **Toolkit 宿主**、**各插件原始源码工程**、**运行时调试目录** 与 **发布仓库（`toolkit_plugins`）** 之间的映射关系与开发规范，防止遗忘原始开发路径。

---

## 一、整体四层目录映射

```text
1. 插件原始源码工程 (D:\code\agents box\{devtool, eyecare.demo, moment-notes})
        │  编译 / npm run build:plugin / install.bat
        ▼
2. Toolkit 运行时加载目录 (%APPDATA%\com.tan18.toolkit\plugins\<targetDir>)
        │  在 Toolkit 中点击「Rescan」热重载与实测
        ▼
3. 商店发布仓库 (D:\code\agents box\toolkit_plugins)
        │  更新 package.zip / metadata.json / catalog.json 后提交推送
        ▼
4. GitHub 商店源 (wuxinoob/toolkit_plugins) ──▶ 客户端「插件商店」拉取安装/更新
```

---

## 二、核心目录速查表

### 1. 插件原始源码目录

| 插件 ID | 名称 | 本机源码目录 | Git Remote | 构建 / 同步方式 |
| :--- | :--- | :--- | :--- | :--- |
| `devtoys` | 前端常用小工具 | `D:\code\agents box\devtoys` | 无独立 `.git`（已汇入本仓库 `plugins/devtoys/`） | 执行 `npm test` 单元测试；执行 `npm run build`（输出单文件 ESM `dist/main.js` 并自动热同步至 `%APPDATA%\com.tan18.toolkit\plugins\devtoys`） |
| `devtool` | 开发助手 | `D:\code\agents box\devtool` | 无独立 `.git` | Rust sidecar 在 `sidecar/` 下 `cargo build --release` 编译为 `devtool.exe`；运行根目录 `install.bat` 同步到 `%APPDATA%` 并执行 `Unblock-File`（签名辅助：`sign_helper.ps1`） |
| `eyecare.demo` | 护眼助手 | `D:\code\agents box\eyecare.demo` | 本地有 `.git`（无 remote） | Sidecar 编译：`gcc -O2 -mwindows -o idle.exe idle.c`；早期 Rust 原型位于 `D:\code\rust\eyecare` |
| `custom.moment-notes` | 拾光便签 | `D:\code\agents box\moment-notes` | `origin`: `git@github.com:wuxinoob/moment-notes.git`<br>`upstream`: `https://github.com/LingLingDayo/moment-notes` | 执行 `npm run build:plugin`（通过 `vite.config.plugin.ts` 输出到 `dist-plugin/` 并自动复制到 `%APPDATA%\com.tan18.toolkit\plugins\moment-notes`） |

### 2. Toolkit 宿主与官方开发文档

| 用途 | 本机路径 | 说明 |
| :--- | :--- | :--- |
| 宿主主程序源码 | `D:\code\rust\toolkit` | Tauri 2 + Vue 3（`origin`: `git@github.com:wuxinoob/toolkit.git`） |
| 插件开发手册 | `D:\code\rust\toolkit\docs\plugin-dev\README.md` | 含 `manifest.md`、`api.md`、`bridge.md`、`ui.md`、`storage.md`、`debugging.md`、`recipes.md` |
| 插件商店前端实现 | `D:\code\rust\toolkit\src\plugins\store.js` | 读取远程 `catalog.json`、下载并解压 `package.zip` |
| 外部插件扫描器 (Rust) | `D:\code\rust\toolkit\src-tauri\src\services\external.rs` | `scan_at` / `info_at` / `read_entry_at` 实现 |
| 外部插件加载器 (JS) | `D:\code\rust\toolkit\src\host\external.js` | 通过 Blob URL 动态 `import()` 入口脚本 |
| 拾光便签踩坑补充 | `D:\code\agents box\moment-notes\TOOLKIT_PLUGIN_DEV_ERRATA.md` | 多窗口 `plugin-*` ACL、独立窗口 `pluginwin.html` 等实战避坑记录 |

### 3. Toolkit 本机运行时与调试路径

| 项目 | 路径 |
| :--- | :--- |
| 已安装插件目录 | `%APPDATA%\com.tan18.toolkit\plugins`（即 `C:\Users\Tan18\AppData\Roaming\com.tan18.toolkit\plugins`） |
| 当前已装插件子目录 | `devtoys\`、`devtool\`、`eyecare.demo\`、`moment-notes\`（需与 `catalog.json` 中 `targetDir` 一致） |
| 启动与加载日志 | `%APPDATA%\com.tan18.toolkit\debug.log` |

### 4. 发布仓库（本仓库）

| 项目 | 路径 / 地址 |
| :--- | :--- |
| 本机目录 | `D:\code\agents box\toolkit_plugins` |
| Git Remote | `origin` -> `git@github.com:wuxinoob/toolkit_plugins.git` |

---

## 三、各插件开发与验证常用命令

### 1. `moment-notes`（拾光便签）

```powershell
cd "D:\code\agents box\moment-notes"

# 单元测试（Vitest）
npm test

# TypeScript 类型检查 & 代码规范检查
npx vue-tsc --noEmit
npm run lint

# 构建 Toolkit 单文件插件产物（输出到 dist-plugin/ 并自动同步到 %APPDATA%）
npm run build:plugin
```

* 注意：提交前会触发 `.husky` / `lint-staged` 检查 ESLint；纯前端构建（Web / GitHub Pages）使用 `npm run build`。

### 2. `devtool`（开发助手）

```powershell
# 若修改了 Rust Sidecar（D:\code\agents box\devtool\sidecar）
cd "D:\code\agents box\devtool\sidecar"
cargo build --release
copy target\release\devtool.exe ..\devtool.exe

# 复制插件到 Toolkit 运行时目录并解除下载标记
cd "D:\code\agents box\devtool"
.\install.bat
```

### 3. `eyecare.demo`（护眼助手）

```powershell
cd "D:\code\agents box\eyecare.demo"

# 若修改了 C 语言空闲检测 Sidecar
gcc -O2 -mwindows -o idle.exe idle.c

# 手动拷贝 plugin.json、main.js、idle.exe、README.md 至：
# %APPDATA%\com.tan18.toolkit\plugins\eyecare.demo\
```

### 4. `devtoys`（前端常用小工具）

```powershell
cd "D:\code\agents box\devtoys"

# 自动化单元测试（覆盖 16 组套件、21 项核心功能测试）
npm test

# 构建并自动热同步至 %APPDATA%\com.tan18.toolkit\plugins\devtoys
npm run build
```

---

## 四、连同源码打包 & 发布检查清单

已核对 Toolkit 宿主（`src/plugins/store.js`、`src-tauri/src/services/external.rs`、`src-tauri/src/services/proc.rs`）：**连同源码一起打包不会影响任何插件识别，也不需要改动宿主接口**，但打包时需遵守以下结构约定：

1. **运行时文件必须在压缩包根目录**：`package.zip` 解压后，根目录必须直接包含 `plugin.json`、`main.js`（以及 `logo.png`、sidecar `.exe` 等运行时文件），不能在最外层多套一层文件夹。
2. **源码放在子目录中**：如 `source/` 或 `src/`，宿主 `scan_at` 只检查 `%APPDATA%\com.tan18.toolkit\plugins` 的**一级子目录**，且仅读取根目录 `plugin.json` 与 `entry` 文件计算 FNV-1a 摘要，子目录中的源码不参与扫描、不影响性能。
3. **严禁打入依赖与构建缓存**：打包前务必排除 `node_modules/`、`target/`、`.git/`、`dist/` 等大目录，以免拖慢下载解压或触及 CDN 单文件体积限制。
4. **版本号必须同步递增**（否则插件商店通过 `compareSemver` 会判定为“已安装”而不提示更新）：
   * 插件工程内的 `plugin.json`（及代码中导出的 `manifest.version`，如 `moment-notes/src/entry-toolkit.ts`）
   * 本仓库对应插件目录下的 `plugins/<name>/metadata.json`
   * 本仓库根目录的 `catalog.json`（同步更新 `version` 与 `size`）
5. **商店缓存刷新提示**：
   * `toolkit_plugins` 推送至 `main` 后，jsDelivr CDN（`cdn.jsdelivr.net/gh/wuxinoob/toolkit_plugins@main/catalog.json`）可能存在短暂缓存延迟；客户端插件商店点击右上角 **刷新** 时会自动附带时间戳参数 `?_t=...` 请求。
   * `D:\code\rust\toolkit\src\plugins\store.js` 中的 `DEFAULT_CATALOG` 仅作首次离线兜底使用，在线刷新后即以远程 `catalog.json` 为准。
