# 前端常用小工具 (Frontend Tools)

面向 Toolkit 宿主的纯前端轻量级开发者工具集（瑞士军刀型全能工具箱）。

## 核心特性

- **直接挂载二级菜单**：无需独立窗口，直接挂载至 Toolkit 宿主左侧工具栏二级菜单 (`slot: "tool"`, viewId: `main`)。
- **剪贴板聚焦智能感知**：当前页面被激活展示时，聚焦窗口自动识别剪贴板数据类型（JSON、JWT、带参 URL、时间戳、Base64、Cron 等），并弹出轻量卡片提示一键流转处理，支持随时免打扰关闭。
- **20 款纯前端实用工具**：
  - **编解码**：二维码生成与识别（支持文本实时生成 PNG/SVG，支持直接按 Ctrl+V 粘贴截图或拖入本地图片离线识别解码）、URL 编解码、URL 参数拆解与拼装（支持 Base64 嵌套值智能识别与一键解密还原）、Base64 编解码（UTF-8 中文与 URL-Safe）、HTML 实体编解码、JWT 令牌解码。
  - **转换器**：JSON <> YAML 双向转换、Unix 时间戳转换、2/8/10/16 任意数基大数互转、Cron 表达式解析与未来执行时间预测。
  - **格式化**：JSON 格式化与压缩（支持 Key 排序）、SQL 格式化美化、XML/SVG 紧凑化。
  - **生成器**：UUID/GUID v4 批量生成器、Hash 散列计算（MD5/SHA-1/SHA-256/SHA-512）、Lorem Ipsum 假文生成（支持中文与拉丁文）、密码生成器。
  - **文本与代码**：文本差异对比（Diff）、文本统计与大小写命名风格转换（camelCase/snake_case/kebab-case/PascalCase）、正则表达式测试与替换。
- **纯前端零运行时依赖**：所有样式与图标内联打包，单个 ESM 文件（~620 KB，gzip ~165 KB）分发，极速启动。
- **完美深浅色自适应**：严格契合 Toolkit 官方 Canonical Tokens 设计规范，深浅色主题无缝切换。
- **组件惰性加载与 KeepAlive**：按需实例化工具模块，切换保留输入内容与会话状态，并在宿主存储中持久化用户收藏。

## 安装方式

- **商店一键安装**：通过 Toolkit 插件商店一键安装或更新。
- **手动安装**：解压至 `%APPDATA%\com.tan18.toolkit\plugins\devtoys`。
- **源码构建**：发布包内附完整源码，在 `source/` 下执行 `npm install && npm run build` 即可自行编译。
