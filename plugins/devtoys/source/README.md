# 前端常用小工具 (Frontend Tools)

面向 Toolkit 宿主的纯前端轻量级开发者工具集（瑞士军刀型全能工具箱）。

## 特性亮点

1. **直接挂载二级菜单**：无需独立无边框窗口，直接注册挂载至宿主主窗口工具菜单 (`slot: "tool"`, `id: "main"`，图标 `lucide:puzzle`)。
2. **剪贴板聚焦智能感知**：当前页面被激活展示时，聚焦窗口自动识别剪贴板数据类型（JSON、JWT、带参 URL、时间戳、Base64、Cron 等），并弹出轻量卡片提示一键流转处理，支持随时一键免打扰关闭。
3. **零闪烁内部惰性加载**：内置按需加载机制（Deferred Tool Loader），初始挂载时仅占用首屏组件内存，切换具体工具时才实例化对应模块，兼顾极速启动与资源节约。
4. **KeepAlive 会话缓存**：常用工具切换保留编辑上下文，避免切换工具后用户输入数据丢失。
5. **单文件无依赖分发**：所有 CSS 及 Lucide 图标均经打包器内联入单一 `main.js`，完全遵循宿主 Blob URL 单文件 ESM 插件加载规范。
6. **偏好与状态持久化**：深度适配 `ctx.storage` 与 `ctx.clipboard`，自动持久化用户收藏夹、最近使用与上次停留工具。
7. **极致自适应设计**：严格契合 Toolkit 官方 Canonical Tokens 设计规范，深浅色模式无缝自适应，0 突兀色差。
8. **自动化测试守底线**：包含完整的无依赖自动化单元测试（`npm test`），覆盖 18 组测试套件、23 项核心功能测试。

## 包含的 20 款实用小工具

- **编解码器 (Encoders)**：
  - 二维码生成与识别 (支持文本实时生成高清矢量/位图二维码，支持直接按 Ctrl+V 粘贴截图或拖入图片离线识别解码)
  - URL 编解码 (标准 URL / URI Component)
  - URL 参数拆解与拼装 (可视化表格拆解、修改增删、Base64 嵌套值自动识别与实时拼装)
  - Base64 编解码 (支持 UTF-8 中文与 URL-Safe 变种，内嵌 URL 参数与 Base64 嵌套解封子分支)
  - HTML 实体转义与反转义
  - JWT 解码器 (Header / Payload / 状态解析)
- **转换器 (Converters)**：
  - JSON <> YAML 转换
  - 时间戳转换 (Unix / UTC / 本地时间 / ISO 8601)
  - 进制转换 (2 / 8 / 10 / 16 进制大数互转)
  - Cron 表达式解析与未来触发时间预测
- **格式化 (Formatters)**：
  - JSON 格式化与紧凑压缩 (支持 Key 排序)
  - SQL 格式化与美化
  - XML / SVG 格式化与紧凑化
- **生成器 (Generators)**：
  - UUID / GUID 批量生成器 (v4 规范)
  - Hash 散列生成 (Web Crypto 原生计算 MD5/SHA-1/SHA-256/SHA-512)
  - Lorem Ipsum 假文生成 (支持拉丁文与现代中文排版假文)
  - 随机密码生成器 (高强度、信息熵评估、防易混淆字符)
- **文本与代码 (Text)**：
  - 文本差异比对 (Diff，逐行改动与统计)
  - 文本统计与大小写转换 (字数/字符/命名风格 camelCase, snake_case 等)
  - 正则表达式测试与替换预览

## 本地构建与同步

```bash
npm install
npm test      # 自动化单元测试
npm run build # 生产构建并自动热同步
```
构建产物 `dist/main.js` 与 `dist/plugin.json` 将自动同步至 `%APPDATA%\com.tan18.toolkit\plugins\devtoys`。
