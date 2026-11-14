export interface DetectionAction {
  label: string;
  toolId: string;
}

export interface DetectionResult {
  type: 'json' | 'jwt' | 'url-params' | 'timestamp' | 'base64' | 'cron';
  typeName: string;
  summary: string;
  preview: string;
  actions: DetectionAction[];
}

export function detectClipboardContent(raw: string): DetectionResult | null {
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
        typeName: 'JSON 数据',
        summary: `检测到 ${text.length} 字符的有效 JSON 结构`,
        preview: text.length > 80 ? text.substring(0, 80) + '...' : text,
        actions: [
          { label: '格式化与压缩', toolId: 'json-formatter' },
          { label: '转为 YAML', toolId: 'json-yaml' }
        ]
      };
    } catch {
      // 容错继续
    }
  }

  // 2. JWT 令牌检测 (三段 Base64 格式)
  const jwtParts = text.split('.');
  if (jwtParts.length === 3 && jwtParts[0].length > 10 && jwtParts[1].length > 10) {
    try {
      const headerRaw = atob(jwtParts[0].replace(/-/g, '+').replace(/_/g, '/'));
      if (headerRaw.includes('typ') || headerRaw.includes('alg')) {
        return {
          type: 'jwt',
          typeName: 'JWT 鉴权令牌',
          summary: '检测到格式符合规范的 JSON Web Token',
          preview: text.substring(0, 45) + '...',
          actions: [
            { label: '一键解码 Payload', toolId: 'jwt-decoder' }
          ]
        };
      }
    } catch {
      // 忽略
    }
  }

  // 3. URL Query 参数检测
  if (/^https?:\/\/[^\s]+[?&][^=]+=[^&]*/i.test(text)) {
    return {
      type: 'url-params',
      typeName: '带参数的 URL',
      summary: '检测到带有 Query 查询参数的完整链接',
      preview: text.length > 70 ? text.substring(0, 70) + '...' : text,
      actions: [
        { label: '拆解与拼装参数', toolId: 'url-params-parser' },
        { label: 'URL 编解码', toolId: 'url-encoder' }
      ]
    };
  }

  // 4. Unix 时间戳检测 (10 位秒级 / 13 位毫秒级数字)
  if (/^\d{10}$/.test(text) || /^\d{13}$/.test(text)) {
    const num = parseInt(text, 10);
    const ms = text.length === 10 ? num * 1000 : num;
    const date = new Date(ms);
    // 有效年份在 2000 - 2099 之间
    const year = date.getFullYear();
    if (!isNaN(date.getTime()) && year >= 2000 && year <= 2099) {
      return {
        type: 'timestamp',
        typeName: 'Unix 时间戳',
        summary: `对应时间: ${date.toLocaleString()}`,
        preview: text,
        actions: [
          { label: '时间戳双向转换', toolId: 'timestamp' }
        ]
      };
    }
  }

  // 5. Cron 表达式检测 (5~6段空格分隔)
  const cronSegments = text.split(/\s+/);
  if ((cronSegments.length === 5 || cronSegments.length === 6) &&
      /^(\*|\d+|,|-|\/)+$/.test(cronSegments[0]) &&
      cronSegments.some(s => s.includes('/') || s.includes('*') || s.includes('-'))) {
    return {
      type: 'cron',
      typeName: 'Cron 调度表达式',
      summary: '检测到标准定时调度 Cron 表达式',
      preview: text,
      actions: [
        { label: '解析执行时间', toolId: 'cron-parser' }
      ]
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
            typeName: 'Base64 编码文本',
            summary: `解码内容: ${decoded.length > 50 ? decoded.substring(0, 50) + '...' : decoded}`,
            preview: text.length > 50 ? text.substring(0, 50) + '...' : text,
            actions: [
              { label: '前往 Base64 解码', toolId: 'base64-encoder' }
            ]
          };
        }
      }
    } catch {
      // 忽略
    }
  }

  return null;
}
