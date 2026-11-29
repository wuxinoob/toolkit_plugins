# Selection Lens (`划词智镜`) — Toolkit 插件 (HOST_API 14)

Windows 全局文本选区智能感知、局部窗口/区域截图 OCR 与单窗口可自定义微标悬浮窗助手。

---

## 核心特性

1. **UIA 免剪贴板污染感知**：
   - 基于原生 Windows UI Automation (UIA) COM (`TextPattern` / `TextPattern2`) 与低级鼠标钩子 (`WH_MOUSE_LL`)，在鼠标抬起结束选取后捕获选区文本与屏幕物理像素矩形，不模拟 `Ctrl+C` 破坏剪贴板；
   - 自动跳过密码框、忽略 Toolkit 自身与白名单进程 (`code.exe`、`devenv.exe` 等)。
2. **局部窗口 / 区域截图 OCR（`HOST_API 11` + `HOST_API 13`）**：
   - 按全局热键 `Alt+Shift+O`（需先在 Toolkit Settings → Hotkeys 开启）拖拽框选屏幕区域；
   - 选区落在应用可见窗体内时优先使用 `screen.captureResource({ target: { kind: 'window' } })`，跨窗口自动回退 `desktop`；通过 `binary.export` / `import` 一次性票据安全交接给浮窗侧交由视觉大模型识别。
3. **单窗口两阶段微标→卡片交互**：
   - 仅复用单个透明无边框窗口 `plugin-selection-lens-popup`，节省内存且保持零焦点抢占；
   - 支持**三选一触发模式**：先微标（悬停或点击展开）/ 先微标（仅点击展开）/ 直接展开完整卡片；
   - 插件设置页支持微标尺寸滑块（`20–56 px`，默认 `32×32`）、主题色微阴影、内置图标切换及自定义图片上传。
4. **双语国际化与宿主深度集成（`HOST_API 14` + `HOST_API 12`）**：
   - 清单与视图/浮窗全面接入 `ctx.i18n` / `bridge.i18n`，支持简体中文与 English 实时无刷切换（不破坏测试选区与输入状态）；
   - 集中管理主力模型、OCR 视觉模型、动态思考等级 (`reasoningEffort`) 及浮窗自定义 Prompt 增删改排。

---

## 目录结构

```text
listener/
├── plugin.json                 # 权威清单与权限声明 (HOST_API 14)
├── main.js                     # 插件 ESM 入口 (activate/deactivate) 与浮窗渲染 (mountWindow)
├── selection-lens.exe          # C++ 编译的原生 UIA + 框选 Sidecar
├── install.ps1 / install.bat   # 同步安装至 %APPDATA%\com.tan18.toolkit\plugins\selection-lens
├── test_sidecar.js             # Sidecar 启动与框选取消自检脚本
├── TOOLKIT-HANDOFF.md          # 早期第一阶段设计备忘
├── src/sidecar/
│   ├── main.cpp                # Sidecar 入口、DPI 感知与 Stdin 控制循环
│   ├── uia_tracker.hpp         # COM MTA UIA 选区追踪与防抖
│   ├── mouse_hook.hpp          # 低级鼠标钩子与半透明框选遮罩
│   ├── window_utils.hpp        # 进程名与自身浮窗识别过滤
│   ├── json_utils.hpp          # UTF-16 转 UTF-8 与 JSON 安全转义
│   └── build.bat               # MinGW-w64 编译脚本
└── README.md
```

---

## 编译与部署

### 1. 编译 Sidecar (`selection-lens.exe`)

需安装 MinGW-w64 (`g++`)：

```powershell
cd "D:\code\agents box\listener\src\sidecar"
.\build.bat
```

### 2. 部署到 Toolkit 插件目录

```powershell
powershell -ExecutionPolicy Bypass -File "D:\code\agents box\listener\install.ps1"
```

安装完成后，在 Toolkit 插件页点击 **Rescan（重新扫描插件）**，并在 **Settings → Language models** 勾选授权 `selection-lens`、在 **Settings → Hotkeys** 启用 `ctrl+alt+l` 与 `alt+shift+o` 即可使用。
