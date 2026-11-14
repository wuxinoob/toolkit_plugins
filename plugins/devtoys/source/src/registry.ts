import type { ToolMeta, CategoryInfo, ToolCategory } from './types';

export const CATEGORIES: CategoryInfo[] = [
  { id: 'all', name: '全部工具', icon: 'Grid' },
  { id: 'converters', name: '转换器', icon: 'ArrowRightLeft' },
  { id: 'encoders', name: '编解码器', icon: 'Code' },
  { id: 'formatters', name: '格式化', icon: 'AlignLeft' },
  { id: 'generators', name: '生成器', icon: 'Wand2' },
  { id: 'text', name: '文本与代码', icon: 'FileText' }
];

export const TOOLS: ToolMeta[] = [
  // 转换器 (Converters)
  {
    id: 'json-yaml',
    name: 'JSON <> YAML 转换',
    description: 'JSON 与 YAML 格式双向互转，支持自定义缩进与格式校验',
    category: 'converters',
    icon: 'ArrowRightLeft',
    keywords: ['json', 'yaml', 'yml', 'convert', '转换'],
    loader: () => import('./tools/converters/JsonYamlConverter.vue')
  },
  {
    id: 'timestamp',
    name: '时间戳转换',
    description: 'Unix 秒级/毫秒级时间戳与本地时间、UTC、ISO 8601 双向转换及相对时间计算',
    category: 'converters',
    icon: 'Clock',
    keywords: ['timestamp', 'time', 'date', 'epoch', '时间戳', '日期'],
    loader: () => import('./tools/converters/TimestampConverter.vue')
  },
  {
    id: 'number-base',
    name: '进制转换',
    description: '二进制 (2)、八进制 (8)、十进制 (10)、十六进制 (16) 任意数基大数互转',
    category: 'converters',
    icon: 'Binary',
    keywords: ['base', 'binary', 'hex', 'octal', 'decimal', '进制', '二进制', '十六进制'],
    loader: () => import('./tools/converters/NumberBaseConverter.vue')
  },
  {
    id: 'cron-parser',
    name: 'Cron 表达式解析',
    description: 'Cron 调度表达式中文可读化拆解，预测未来 5 次触发执行时刻',
    category: 'converters',
    icon: 'Calendar',
    keywords: ['cron', 'schedule', 'timing', '定时任务', '表达式'],
    loader: () => import('./tools/converters/CronParser.vue')
  },

  // 编解码器 (Encoders)
  {
    id: 'url-encoder',
    name: 'URL 编解码',
    description: '标准 URL 与 URI Component 百分比转义字符编码及解码',
    category: 'encoders',
    icon: 'Link',
    keywords: ['url', 'uri', 'encode', 'decode', '编解码', '百分号'],
    loader: () => import('./tools/encoders/UrlEncoder.vue')
  },
  {
    id: 'url-params-parser',
    name: 'URL 参数拆解与拼装',
    description: '长 URL 参数可视化表格拆解、修改增删、Base64 嵌套值自动识别与完整 URL 实时拼装',
    category: 'encoders',
    icon: 'Link',
    keywords: ['url', 'query', 'params', 'query string', 'base64', '参数', '拆解', '拼装'],
    loader: () => import('./tools/encoders/UrlParamsParser.vue')
  },
  {
    id: 'base64-encoder',
    name: 'Base64 编解码',
    description: '文本与 Base64 格式互转，完美支持 UTF-8 中文与 URL-Safe 变种',
    category: 'encoders',
    icon: 'FileCode',
    keywords: ['base64', 'b64', 'encode', 'decode', '编码', '解码'],
    loader: () => import('./tools/encoders/Base64Encoder.vue')
  },
  {
    id: 'html-encoder',
    name: 'HTML 实体编解码',
    description: '转义或反转义 HTML 特殊字符实体（如 &lt;, &gt;, &amp;, &quot; 等）',
    category: 'encoders',
    icon: 'Code',
    keywords: ['html', 'entities', 'escape', 'unescape', '实体', '转义'],
    loader: () => import('./tools/encoders/HtmlEncoder.vue')
  },
  {
    id: 'jwt-decoder',
    name: 'JWT 解码器',
    description: '解析 JSON Web Token 的 Header 与 Payload，展示过期与签发状态',
    category: 'encoders',
    icon: 'KeyRound',
    keywords: ['jwt', 'token', 'decode', 'auth', '鉴权', '令牌'],
    loader: () => import('./tools/encoders/JwtDecoder.vue')
  },
  {
    id: 'qr-code',
    name: '二维码生成与识别',
    description: '文本与网址实时生成高清二维码 (PNG/SVG)，并支持直接粘贴截图或拖入图片离线解码',
    category: 'encoders',
    icon: 'QrCode',
    keywords: ['qr', 'qrcode', 'scan', 'generate', '二维码', '扫码', '识别', '条码'],
    loader: () => import('./tools/encoders/QrCodeTool.vue')
  },

  // 格式化 (Formatters)
  {
    id: 'json-formatter',
    name: 'JSON 格式化与美化',
    description: '格式化、压缩 JSON，支持自定义缩进排版与对象键名排序',
    category: 'formatters',
    icon: 'Braces',
    keywords: ['json', 'format', 'minify', 'beautify', '格式化', '压缩'],
    loader: () => import('./tools/formatters/JsonFormatter.vue')
  },
  {
    id: 'sql-formatter',
    name: 'SQL 格式化',
    description: '美化与规范化 SQL 查询语句，关键字自动大写与子句对齐',
    category: 'formatters',
    icon: 'Database',
    keywords: ['sql', 'format', 'query', 'database', '格式化', '数据库'],
    loader: () => import('./tools/formatters/SqlFormatter.vue')
  },
  {
    id: 'xml-formatter',
    name: 'XML 格式化与压缩',
    description: '规范缩进与换行排版 XML / SVG 文本，支持紧凑压缩与标签合法性校验',
    category: 'formatters',
    icon: 'FileText',
    keywords: ['xml', 'svg', 'format', 'minify', '格式化', '压缩'],
    loader: () => import('./tools/formatters/XmlFormatter.vue')
  },

  // 生成器 (Generators)
  {
    id: 'uuid-generator',
    name: 'UUID / GUID 生成器',
    description: '批量生成符合 RFC 4122 v4 规范的唯一标识符，支持大小写与连字符选项',
    category: 'generators',
    icon: 'Fingerprint',
    keywords: ['uuid', 'guid', 'generate', 'random', '生成器', '唯一ID'],
    loader: () => import('./tools/generators/UuidGenerator.vue')
  },
  {
    id: 'hash-generator',
    name: 'Hash 散列生成',
    description: '基于 Web Crypto 计算 MD5, SHA-1, SHA-256, SHA-384, SHA-512 哈希指纹',
    category: 'generators',
    icon: 'Hash',
    keywords: ['hash', 'md5', 'sha1', 'sha256', 'sha512', '散列', '哈希'],
    loader: () => import('./tools/generators/HashGenerator.vue')
  },
  {
    id: 'lorem-generator',
    name: 'Lorem Ipsum 假文生成',
    description: '生成指定数量的段落、句子或字词，支持经典拉丁文与现代中文排版假文',
    category: 'generators',
    icon: 'Pilcrow',
    keywords: ['lorem', 'ipsum', 'placeholder', 'text', '假文', '占位符'],
    loader: () => import('./tools/generators/LoremIpsumGenerator.vue')
  },
  {
    id: 'password-generator',
    name: '随机密码生成器',
    description: '自定义长度与字符集的高强度随机密码生成，附带信息熵评分与防歧义过滤',
    category: 'generators',
    icon: 'Lock',
    keywords: ['password', 'random', 'security', '密码', '生成器', '安全'],
    loader: () => import('./tools/generators/PasswordGenerator.vue')
  },

  // 文本与代码 (Text)
  {
    id: 'text-diff',
    name: '文本差异比对 (Diff)',
    description: '直观对比两段文本的逐行差异，高亮增删改动并统计变动行数',
    category: 'text',
    icon: 'GitCompare',
    keywords: ['diff', 'compare', 'text', 'code', '差异', '比对'],
    loader: () => import('./tools/text/TextDiff.vue')
  },
  {
    id: 'text-inspector',
    name: '文本统计与大小写转换',
    description: '统计字数、字符数、行数、字节大小，一键转换 camelCase, snake_case 等命名风格',
    category: 'text',
    icon: 'FileSearch',
    keywords: ['text', 'count', 'words', 'case', 'camelCase', 'snake_case', '统计', '大小写'],
    loader: () => import('./tools/text/TextInspector.vue')
  },
  {
    id: 'regex-tester',
    name: '正则表达式测试',
    description: '实时测试正则表达式匹配，直观展示捕获组结果并支持正则替换模式预览',
    category: 'text',
    icon: 'Regex',
    keywords: ['regex', 'regexp', 'pattern', 'test', '正则', '测试'],
    loader: () => import('./tools/text/RegexTester.vue')
  }
];
