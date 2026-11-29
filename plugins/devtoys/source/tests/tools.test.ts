import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';

describe('前端常用小工具核心功能自动化检查', () => {

  // 1. JSON <> YAML
  describe('JSON <> YAML 转换', () => {
    it('正确将 JSON 转换为 YAML', () => {
      const jsonStr = '{"name":"DevToys","version":1,"tools":["json","yaml"]}';
      const parsed = JSON.parse(jsonStr);
      const yamlStr = yaml.dump(parsed, { indent: 2 });
      assert.ok(yamlStr.includes('name: DevToys'));
      assert.ok(yamlStr.includes('version: 1'));
      assert.ok(yamlStr.includes('- json'));
    });

    it('正确将 YAML 转换为 JSON', () => {
      const yamlStr = `
name: DevToys
version: 1.0.0
active: true
`;
      const parsed = yaml.load(yamlStr);
      const jsonStr = JSON.stringify(parsed);
      assert.equal(jsonStr, '{"name":"DevToys","version":"1.0.0","active":true}');
    });
  });

  // 2. 时间戳转换
  describe('时间戳转换', () => {
    it('秒级时间戳转换为标准 ISO 与本地时间', () => {
      const timestampSec = 1700000000;
      const date = new Date(timestampSec * 1000);
      assert.equal(date.toISOString(), '2023-11-14T22:13:20.000Z');
      assert.equal(date.getTime(), 1700000000000);
    });

    it('日期字符串解析为时间戳', () => {
      const dateStr = '2023-11-14T22:13:20.000Z';
      const parsed = new Date(dateStr);
      assert.equal(Math.floor(parsed.getTime() / 1000), 1700000000);
    });
  });

  // 3. 进制转换 (大数支持)
  describe('进制转换 (BigInt)', () => {
    it('支持 10 进制向 2, 8, 16 进制任意互转', () => {
      const num = BigInt('255');
      assert.equal(num.toString(2), '11111111');
      assert.equal(num.toString(8), '377');
      assert.equal(num.toString(16), 'ff');
    });

    it('支持超长 64 位大数无精度丢失转换', () => {
      const hex = '1fffffffffffff';
      const num = BigInt('0x' + hex);
      assert.equal(num.toString(10), '9007199254740991');
    });
  });

  // 4. URL 编解码
  describe('URL 编解码', () => {
    it('正确转义与还原特殊 URI 字符及中文', () => {
      const raw = 'https://toolkit.local/search?q=开发者工具&sort=asc&filter=a+b';
      const encoded = encodeURIComponent(raw);
      assert.ok(encoded.includes('%E5%BC%80%E5%8F%91%E8%80%85'));
      const decoded = decodeURIComponent(encoded);
      assert.equal(decoded, raw);
    });
  });

  // 5. Base64 编解码 (支持中文 UTF-8)
  describe('Base64 编解码', () => {
    const encodeBase64 = (str: string) => {
      const utf8Bytes = new TextEncoder().encode(str);
      let binary = '';
      utf8Bytes.forEach(b => binary += String.fromCharCode(b));
      return btoa(binary);
    };

    const decodeBase64 = (b64: string) => {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    };

    it('支持包含多字节中文字符的 Base64 编码解码', () => {
      const text = 'Hello 开发者工具箱 🚀';
      const b64 = encodeBase64(text);
      assert.equal(decodeBase64(b64), text);
    });

    it('支持 URL-Safe 变种换算', () => {
      const normal = 'a+b/c==';
      const urlSafe = normal.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      assert.equal(urlSafe, 'a-b_c');
    });
  });

  // 6. HTML 实体转义
  describe('HTML 实体编解码', () => {
    const escapeHtml = (str: string) => {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };

    const unescapeHtml = (str: string) => {
      return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'");
    };

    it('完整转义 XSS 危险字符', () => {
      const raw = '<script>alert("xss & \'attack\'")</script>';
      const escaped = escapeHtml(raw);
      assert.equal(escaped, '&lt;script&gt;alert(&quot;xss &amp; &#039;attack&#039;&quot;)&lt;/script&gt;');
      assert.equal(unescapeHtml(escaped), raw);
    });
  });

  // 7. JWT 解码器
  describe('JWT 解码器', () => {
    it('正确解析 JWT Header 与 Payload', () => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      const [headerB64, payloadB64] = token.split('.');
      
      const decodePart = (b64Url: string) => {
        let b64 = b64Url.replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        return JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      };

      const header = decodePart(headerB64);
      const payload = decodePart(payloadB64);

      assert.equal(header.alg, 'HS256');
      assert.equal(header.typ, 'JWT');
      assert.equal(payload.sub, '1234567890');
      assert.equal(payload.name, 'John Doe');
      assert.equal(payload.iat, 1516239022);
    });
  });

  // 8. JSON 格式化与压缩
  describe('JSON 格式化与压缩', () => {
    it('正确进行规范缩进与键名排序', () => {
      const messy = '{"b": 2,  "a": 1}';
      const parsed = JSON.parse(messy);
      const sortedKeys: Record<string, any> = {};
      Object.keys(parsed).sort().forEach(k => sortedKeys[k] = parsed[k]);

      const formatted = JSON.stringify(sortedKeys, null, 2);
      assert.equal(formatted, '{\n  "a": 1,\n  "b": 2\n}');

      const minified = JSON.stringify(parsed);
      assert.equal(minified, '{"b":2,"a":1}');
    });
  });

  // 9. UUID 生成器
  describe('UUID v4 生成器', () => {
    it('生成符合 RFC 4122 v4 规范的 GUID', () => {
      const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      const id = crypto.randomUUID();
      assert.ok(uuidV4Regex.test(id));
    });
  });

  // 10. Hash 散列计算
  describe('Hash 散列计算', () => {
    it('计算 SHA-256 与已知标准测试向量一致', async () => {
      const text = 'hello';
      const msgBuffer = new TextEncoder().encode(text);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      // 标准 SHA-256("hello")
      assert.equal(hashHex, '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
    });
  });

  // 11. 文本 Diff
  describe('文本 Diff (差异比对)', () => {
    it('准确识别两段文本的增删行', () => {
      const oldLines = ['const a = 1;', 'const b = 2;'];
      const newLines = ['const a = 1;', 'const b = 3;', 'const c = 4;'];

      const diffs: { type: string; text: string }[] = [];
      oldLines.forEach(l => {
        if (!newLines.includes(l)) diffs.push({ type: 'delete', text: l });
      });
      newLines.forEach(l => {
        if (!oldLines.includes(l)) diffs.push({ type: 'add', text: l });
      });

      assert.deepEqual(diffs, [
        { type: 'delete', text: 'const b = 2;' },
        { type: 'add', text: 'const b = 3;' },
        { type: 'add', text: 'const c = 4;' }
      ]);
    });
  });

  // 12. 文本统计与命名风格转换
  describe('文本统计与命名风格转换', () => {
    it('正确转换 camelCase, snake_case, kebab-case, PascalCase', () => {
      const text = 'hello world dev toys';
      const words = text.split(/\s+/);
      const camelCase = words.map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      const snakeCase = words.map(w => w.toLowerCase()).join('_');
      const kebabCase = words.map(w => w.toLowerCase()).join('-');
      const pascalCase = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');

      assert.equal(camelCase, 'helloWorldDevToys');
      assert.equal(snakeCase, 'hello_world_dev_toys');
      assert.equal(kebabCase, 'hello-world-dev-toys');
      assert.equal(pascalCase, 'HelloWorldDevToys');
    });

    it('正确统计字数与字符数', () => {
      const content = 'Hello 开发者 123';
      const charCount = content.length;
      const wordCount = (content.match(/[\p{L}\p{N}_]+/gu) || []).length;
      assert.equal(charCount, 13);
      assert.equal(wordCount, 3); // 'Hello', '开发者', '123'
    });
  });

  // 13. 正则表达式测试器
  describe('正则表达式测试', () => {
    it('正确匹配并捕获分组', () => {
      const pattern = '(\\d{4})-(\\d{2})-(\\d{2})';
      const flags = 'g';
      const text = 'Birthdays: 1998-05-12 and 2002-11-20';
      const re = new RegExp(pattern, flags);

      const matches = Array.from(text.matchAll(re));
      assert.equal(matches.length, 2);
      assert.equal(matches[0][1], '1998');
      assert.equal(matches[0][2], '05');
      assert.equal(matches[0][3], '12');
      assert.equal(matches[1][1], '2002');
    });

    it('正确执行正则替换', () => {
      const text = '2023-11-14';
      const re = /(\d{4})-(\d{2})-(\d{2})/;
      const replaced = text.replace(re, '$2/$3/$1');
      assert.equal(replaced, '11/14/2023');
    });
  });

  // 14. 密码生成器与信息熵
  describe('随机密码生成器', () => {
    it('生成符合指定字符集和长度的密码', () => {
      const length = 16;
      const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const lower = 'abcdefghijklmnopqrstuvwxyz';
      const digits = '0123456789';
      const symbols = '!@#$%^&*()_+';
      const pool = upper + lower + digits + symbols;

      const randomBytes = new Uint32Array(length);
      crypto.getRandomValues(randomBytes);
      let pwd = '';
      for (let i = 0; i < length; i++) {
        pwd += pool[randomBytes[i] % pool.length];
      }

      assert.equal(pwd.length, 16);
      const entropy = Math.round(length * Math.log2(pool.length));
      assert.ok(entropy > 90);
    });
  });

  // 15. URL 参数拆解与 Base64 识别
  describe('URL 参数拆解与 Base64 识别', () => {
    it('正确解析 URL Query 参数并识别 Base64 嵌套值', () => {
      const url = 'https://api.example.com/v1/auth/callback?service=toolkit&state=eyJ1c2VySWQiOjEwMn0%3D#profile';
      const parsed = new URL(url);
      
      assert.equal(parsed.protocol, 'https:');
      assert.equal(parsed.host, 'api.example.com');
      assert.equal(parsed.pathname, '/v1/auth/callback');
      assert.equal(parsed.hash, '#profile');

      assert.equal(parsed.searchParams.get('service'), 'toolkit');
      const stateB64 = parsed.searchParams.get('state');
      assert.ok(stateB64);
      
      // 解码 Base64
      const decodedJson = atob(stateB64);
      const stateObj = JSON.parse(decodedJson);
      assert.equal(stateObj.userId, 102);

      // 修改参数并重新拼装
      parsed.searchParams.set('service', 'devtoys');
      parsed.searchParams.set('version', '2.0');
      assert.equal(
        parsed.toString(),
        'https://api.example.com/v1/auth/callback?service=devtoys&state=eyJ1c2VySWQiOjEwMn0%3D&version=2.0#profile'
      );
    });
  });

  // 16. 二维码生成与离线识别
  describe('二维码生成与识别', () => {
    it('正确生成 SVG 格式二维码', async () => {
      const QRCode = (await import('qrcode')).default;
      const text = 'https://toolkit.tan18.dev';
      const svg = await QRCode.toString(text, { type: 'svg' });
      assert.ok(svg.includes('<svg'));
      assert.ok(svg.includes('</svg>'));
    });
  });

  // 17. 剪贴板聚焦智能感知 (Smart Detection)
  describe('剪贴板聚焦智能感知', () => {
    it('正确嗅探识别 JSON / JWT / URL 参数 / 时间戳 / Base64', async () => {
      const { detectClipboardContent } = await import('../src/services/smartDetector.ts');

      // 1. JSON
      const jsonRes = detectClipboardContent('{"foo":"bar","num":123}');
      assert.ok(jsonRes);
      assert.equal(jsonRes.type, 'json');
      assert.equal(jsonRes.actions[0].toolId, 'json-formatter');

      // 2. JWT
      const jwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      const jwtRes = detectClipboardContent(jwtToken);
      assert.ok(jwtRes);
      assert.equal(jwtRes.type, 'jwt');
      assert.equal(jwtRes.actions[0].toolId, 'jwt-decoder');

      // 3. 带参数 URL
      const urlRes = detectClipboardContent('https://example.com/search?keyword=toolkit&page=1');
      assert.ok(urlRes);
      assert.equal(urlRes.type, 'url-params');
      assert.equal(urlRes.actions[0].toolId, 'url-params-parser');

      // 4. Unix 时间戳 (秒级)
      const tsRes = detectClipboardContent('1700000000');
      assert.ok(tsRes);
      assert.equal(tsRes.type, 'timestamp');
      assert.equal(tsRes.actions[0].toolId, 'timestamp');

      // 5. 普通短文本不误判
      const plainRes = detectClipboardContent('hello world');
      assert.equal(plainRes, null);
    });
  });

  // 18. 宿主上下文模块隔离（禁止污染或误读 window.__TOOLKIT_CTX__）
  describe('宿主上下文隔离', () => {
    it('initStorage / initNotify / initFs 不读写 window.__TOOLKIT_CTX__', async () => {
      const foreignCtx = { id: 'custom.moment-notes' };
      (globalThis as any).window = { __TOOLKIT_CTX__: foreignCtx };

      const stored: Record<string, any> = {};
      const devtoysCtx = {
        id: 'devtoys',
        storage: {
          get: async (k: string) => stored[k] ?? null,
          set: async (k: string, v: any) => { stored[k] = v; },
          remove: async (k: string) => { delete stored[k]; }
        },
        ui: {
          notify: () => { throw new Error('should not touch foreign ctx'); }
        },
        fs: {
          open: async () => null,
          createWriter: async () => null
        }
      };

      const { storageService } = await import('../src/services/storage.ts');
      const { notifyService } = await import('../src/services/notify.ts');
      const { fsService } = await import('../src/services/fs.ts');

      storageService.init(devtoysCtx);
      notifyService.init(devtoysCtx);
      fsService.init(devtoysCtx);

      // 不应覆盖其他插件在 window 上的标记（或全局字段）
      assert.equal((globalThis as any).window.__TOOLKIT_CTX__, foreignCtx);
      assert.equal(fsService.hasHostFs(), true);

      await storageService.set('ctx_test', { ok: true });
      assert.deepEqual(stored['devtoys_ctx_test'], { ok: true });

      storageService.dispose();
      notifyService.dispose();
      fsService.dispose();

      // dispose 后也不应回退读取 window.__TOOLKIT_CTX__
      assert.equal(fsService.hasHostFs(), false);
      delete (globalThis as any).window;
    });
  });
});
