import type { LocaleTag } from './i18n';

export interface DetectionAction {
  label: string;
  toolId: string;
  subTab?: string;
}

export interface DetectionResult {
  type: 'json' | 'jwt' | 'url-params' | 'timestamp' | 'base64' | 'cron' | 'image';
  typeName: string;
  summary: string;
  preview: string;
  imageRevision?: number;
  actions: DetectionAction[];
}

export function detectClipboardImage(revision: number, locale: LocaleTag = 'zh-CN'): DetectionResult {
  const en = locale === 'en-US';
  return {
    type: 'image',
    typeName: en ? 'Clipboard Image' : '剪贴板图片',
    summary: en ? 'Detected bitmap image in system clipboard' : '检测到系统剪贴板中的图片数据',
    preview: en ? 'Click to decode QR code offline via ctx.clipboard.readImage()' : '点击即可直接通过原生通道读取图片并解码二维码',
    imageRevision: revision,
    actions: [
      { label: en ? 'Decode QR Image' : '识别二维码图片', toolId: 'qr-code', subTab: 'scan' },
    ],
  };
}

export function detectClipboardContent(raw: string, locale: LocaleTag = 'zh-CN'): DetectionResult | null {
  const en = locale === 'en-US';
  const text = raw.trim();
  if (!text || text.length < 3 || text.length > 50000) {
    return null;
  }

  // 1. JSON 检测
  if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
    try {
      JSON.parse(text);
      return {
        type: 'json',
        typeName: en ? 'JSON Data' : 'JSON 数据',
        summary: en ? `Valid JSON detected (${text.length} chars)` : `检测到 ${text.length} 字符的有效 JSON 结构`,
        preview: text.length > 80 ? text.substring(0, 80) + '...' : text,
        actions: [
          { label: en ? 'Format & Minify' : '格式化与压缩', toolId: 'json-formatter' },
          { label: en ? 'Convert to YAML' : '转为 YAML', toolId: 'json-yaml' },
        ],
      };
    } catch {
      // continue
    }
  }

  // 2. JWT 检测
  const jwtParts = text.split('.');
  if (jwtParts.length === 3 && jwtParts[0].length > 10 && jwtParts[1].length > 10) {
    try {
      const headerRaw = atob(jwtParts[0].replace(/-/g, '+').replace(/_/g, '/'));
      if (headerRaw.includes('typ') || headerRaw.includes('alg')) {
        return {
          type: 'jwt',
          typeName: en ? 'JWT Token' : 'JWT 鉴权令牌',
          summary: en ? 'Valid JSON Web Token structure detected' : '检测到格式符合规范的 JSON Web Token',
          preview: text.substring(0, 45) + '...',
          actions: [
            { label: en ? 'Decode JWT Payload' : '一键解码 Payload', toolId: 'jwt-decoder' },
          ],
        };
      }
    } catch {
      // ignore
    }
  }

  // 3. URL Query 检测
  if (/^https?:\/\/[^\s]+[?&][^=]+=[^&]*/i.test(text)) {
    return {
      type: 'url-params',
      typeName: en ? 'URL with Query' : '带参数的 URL',
      summary: en ? 'Full URL with query parameters detected' : '检测到带有 Query 查询参数的完整链接',
      preview: text.length > 70 ? text.substring(0, 70) + '...' : text,
      actions: [
        { label: en ? 'Inspect Query Params' : '拆解与拼装参数', toolId: 'url-params-parser' },
        { label: en ? 'URL Encode / Decode' : 'URL 编解码', toolId: 'url-encoder' },
      ],
    };
  }

  // 4. Unix 时间戳检测
  if (/^\d{10}$/.test(text) || /^\d{13}$/.test(text)) {
    const num = parseInt(text, 10);
    const ms = text.length === 10 ? num * 1000 : num;
    const date = new Date(ms);
    const year = date.getFullYear();
    if (!isNaN(date.getTime()) && year >= 2000 && year <= 2099) {
      return {
        type: 'timestamp',
        typeName: en ? 'Unix Timestamp' : 'Unix 时间戳',
        summary: (en ? 'Local Time: ' : '对应时间: ') + date.toLocaleString(),
        preview: text,
        actions: [
          { label: en ? 'Convert Timestamp' : '时间戳双向转换', toolId: 'timestamp' },
        ],
      };
    }
  }

  // 5. Cron 表达式检测
  const cronSegments = text.split(/\s+/);
  if ((cronSegments.length === 5 || cronSegments.length === 6) &&
      /^(\*|\d+|,|-|\/)+$/.test(cronSegments[0]) &&
      cronSegments.some(s => s.includes('/') || s.includes('*') || s.includes('-'))) {
    return {
      type: 'cron',
      typeName: en ? 'Cron Schedule' : 'Cron 调度表达式',
      summary: en ? 'Standard Cron expression detected' : '检测到标准定时调度 Cron 表达式',
      preview: text,
      actions: [
        { label: en ? 'Explain & Preview Runs' : '解析执行时间', toolId: 'cron-parser' },
      ],
    };
  }

  // 6. Base64 编码检测
  if (text.length >= 8 && /^[A-Za-z0-9+/=_-]+$/.test(text) && !/^\d+$/.test(text)) {
    try {
      let b64 = text.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4 !== 0) b64 += '=';
      const binary = atob(b64);
      if (binary.length > 3) {
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        if (/^[\x20-\x7E\s\u4e00-\u9fa5]+$/.test(decoded) && decoded.length > 3) {
          return {
            type: 'base64',
            typeName: en ? 'Base64 String' : 'Base64 编码文本',
            summary: (en ? 'Decoded: ' : '解码内容: ') + (decoded.length > 50 ? decoded.substring(0, 50) + '...' : decoded),
            preview: text.length > 50 ? text.substring(0, 50) + '...' : text,
            actions: [
              { label: en ? 'Decode Base64' : '前往 Base64 解码', toolId: 'base64-encoder' },
            ],
          };
        }
      }
    } catch {
      // ignore
    }
  }

  return null;
}
