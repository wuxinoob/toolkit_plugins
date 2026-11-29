# Toolkit Plugins

[Toolkit](https://github.com/wuxinoob/toolkit) 桌面工具箱的官方与社区**插件及软件商店**索引仓库，维护 `catalog.json` 目录、插件发行包（`package.zip`）及精选便携/装机软件资源。

---

## 关于 Toolkit 宿主端

**Toolkit**（[wuxinoob/toolkit](https://github.com/wuxinoob/toolkit)）是一款基于 **Tauri 2 + Vue 3 + Rust** 构建的可扩展 Windows x64 桌面工具箱，将进程管理、桌面原生能力、大模型服务与插件生态统一在同一工作台中：

| 核心能力 | 说明 |
| :--- | :--- |
| **Processes 进程管理** | 保存运行配置，在终端中启动、查看输出和停止进程，支持定时启动与有上限的自动重启。 |
| **Store 插件与软件商店** | 内置商店模块，读取本仓库 `catalog.json`，支持一键安装、更新与卸载外置插件，并直接下载或通过 `winget` 安装推荐软件。 |
| **宿主模型服务** | 集中管理 DeepSeek、OpenAI、Gemini、Claude、SiliconFlow 等 API 连接（API Key 存放在 Windows Credential Manager），按插件授权调用，支持视觉与思考等级调节。 |
| **桌面原生能力** | 为插件提供剪贴板读写、窗口/区域截图、鼠标与窗口定位、全局热键、原生文件对话框与区间读写。 |
| **独立插件窗口** | 支持置顶、透明、自绘标题栏、物理像素定位与无激活展示（`SW_SHOWNA`），适合浮窗、悬浮胶囊、便签卡片等场景。 |
| **原生 Sidecar 与 IPC** | 通过 Windows 命名管道与双向二进制 IPC 高效连接 Rust / C++ 原生辅助进程，不依赖前端中转。 |

> 宿主端安装包与更新说明请前往 [Toolkit Releases](https://github.com/wuxinoob/toolkit/releases/latest)。

---

## 关于插件商店

在 Toolkit 侧栏打开 **插件商店（Store）** 即可在线浏览本仓库内容：
- **外置插件区**：自动从 jsDelivr CDN（失败时自动回退 GitHub Raw）拉取 `package.zip` 并解压到宿主插件目录，安装或更新后即时生效。
- **推荐软件区**：汇总日常效率、系统维护与开发工具，提供便携单文件直链、官方安装包直链及 `winget` 一键安装入口。

### 已收录插件

| 插件 ID | 名称 | 说明 |
| :--- | :--- | :--- |
| `devtoys` | **前端常用小工具** | 20 款离线纯前端瑞士军刀（二维码生成与剪贴板识别、JSON/YAML/SQL 格式化、JWT/Cron、正则、文本 Diff、SHA-256 校验等）。 |
| `devtool` | **开发助手** | Windows 端口占用探测与清理、文件锁排查、进程句柄分析、PATH 诊断、防休眠、Hosts/DNS、Defender 加白与开发服务管家。 |
| `eyecare.demo` | **护眼助手** | 定时护眼提醒、自绘悬浮胶囊、穿透锁定与多屏高 DPI 全屏休息遮罩，内置原生键鼠空闲检测 Sidecar。 |
| `custom.moment-notes` | **拾光便签** | 高颜值桌面便签，支持独立置顶悬浮窗、跨窗口双向同步、原生文件导出与 WebDAV 备份。 |
| `selection-lens` | **划词智镜** | 全局 UIA 免剪贴板划词感知、局部窗口/区域截图 OCR 与单窗口可自定义微标 AI 多模态浮窗助手。 |

### 推荐软件目录

- **系统与装机**：Geek Uninstaller、7-Zip、WinNTSetup（单文件版）、DiskGenius（x64 便携版）、Microsoft PowerToys
- **日常效率**：Everything、Everything 整合版（IbEverythingExt 中文拼音检索）、Snipaste、PDFgear、青简输入法
- **开发与网络**：Visual Studio Code、Git for Windows、Clash Verge Rev

---

## 目录结构

```text
toolkit_plugins/
├── catalog.json          # 插件商店与推荐软件主索引（HOST Store 读取入口）
├── plugins/              # 各独立插件发布目录（metadata.json / package.zip / README.md / 可选 source/）
│   ├── devtoys/          # 前端常用小工具
│   ├── devtool/          # 开发助手
│   ├── eyecare/          # 护眼助手
│   ├── moment-notes/     # 拾光便签
│   └── selection-lens/   # 划词智镜
├── software/             # 推荐软件详情说明与仓库托管便携包
│   ├── clash-verge/
│   ├── diskgenius/
│   ├── everything-ext/
│   ├── git/
│   ├── pdfgear/
│   ├── powertoys/
│   ├── qingjian/
│   ├── snipaste/
│   ├── vscode/
│   └── winntsetup/
└── README.md
```

---

## 插件开发规范（HOST_API 14）

每个 Toolkit 外置插件为一个独立目录，核心文件包括：
- `plugin.json`：插件元数据清单（ID、名称、版本、`api: 14`、视图插槽、全局热键、权限声明等）
- `main.js`：插件前端 ESM 单文件入口（导出 `activate(ctx)` 与可选的独立窗口 `mountWindow(bridge)`）
- 可选原生 Sidecar：如 Rust / C++ 编写的后台辅助可执行文件（`.exe`）

完整 SDK、权限与通信协议文档见宿主仓库 [docs/plugin-dev/README.md](https://github.com/wuxinoob/toolkit/blob/main/docs/plugin-dev/README.md)。
