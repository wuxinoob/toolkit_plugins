<script setup lang="ts">
import { ref, computed } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import { usePendingPayload } from '@/services/clipboard';
import { ShieldCheck, ShieldAlert, Clock, Key } from '@lucide/vue';

// 演示默认 Token
const sampleHeader = { alg: 'HS256', typ: 'JWT' };
const samplePayload = {
  sub: 'user_123456789',
  name: 'DevToys Explorer',
  role: 'admin',
  iat: Math.floor(Date.now() / 1000) - 3600,
  exp: Math.floor(Date.now() / 1000) + 7200
};

const toB64Url = (obj: any) => {
  const json = JSON.stringify(obj);
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const defaultJwt = `${toB64Url(sampleHeader)}.${toB64Url(samplePayload)}.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c`;

const jwtInput = ref(defaultJwt);
const errorMsg = ref('');

usePendingPayload('jwt-decoder', (payload) => {
  if (payload.text) {
    jwtInput.value = payload.text;
  }
});

const base64UrlDecode = (str: string): string => {
  let output = str.replace(/-/g, '+').replace(/_/g, '/');
  switch (output.length % 4) {
    case 0: break;
    case 2: output += '=='; break;
    case 3: output += '='; break;
    default: throw new Error('非法的 Base64Url 长度');
  }
  const decoded = atob(output);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) {
    bytes[i] = decoded.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
};

const decodedResult = computed(() => {
  errorMsg.value = '';
  const token = jwtInput.value.trim();
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 3) {
    errorMsg.value = '无效的 JWT 格式（必须由 2 个点分为 3 段）';
    return null;
  }

  try {
    const headerStr = base64UrlDecode(parts[0]);
    const payloadStr = base64UrlDecode(parts[1]);
    const signature = parts[2];

    const header = JSON.parse(headerStr);
    const payload = JSON.parse(payloadStr);

    let isExpired = false;
    let expDate = null;
    let iatDate = null;

    if (payload.exp) {
      expDate = new Date(payload.exp * 1000);
      isExpired = expDate.getTime() < Date.now();
    }
    if (payload.iat) {
      iatDate = new Date(payload.iat * 1000);
    }

    return {
      headerJson: JSON.stringify(header, null, 2),
      payloadJson: JSON.stringify(payload, null, 2),
      signature,
      header,
      payload,
      isExpired,
      expDate: expDate ? expDate.toLocaleString('zh-CN', { hour12: false }) : null,
      iatDate: iatDate ? iatDate.toLocaleString('zh-CN', { hour12: false }) : null
    };
  } catch (err: any) {
    errorMsg.value = err.message || 'JWT 解码解析失败';
    return null;
  }
});
</script>

<template>
  <div class="jwt-container">
    <CodeEditor
      v-model="jwtInput"
      label="输入 JSON Web Token (JWT)"
      placeholder="在此粘贴形如 eyJhbGciOi... 的 JWT 字符串..."
      :error="errorMsg"
      :rows="5"
    />

    <div v-if="decodedResult" class="jwt-details">
      <!-- 状态摘要横幅 -->
      <div
        class="status-banner"
        :class="decodedResult.isExpired ? 'expired' : 'valid'"
      >
        <div class="status-icon">
          <ShieldAlert v-if="decodedResult.isExpired" :size="18" />
          <ShieldCheck v-else :size="18" />
        </div>
        <div class="status-content">
          <span class="status-title">
            {{ decodedResult.isExpired ? 'Token 已过期' : 'Token 仍在有效期内' }}
          </span>
          <div class="status-meta">
            <span v-if="decodedResult.iatDate" class="meta-item">
              <Clock :size="12" /> 签发时间 (iat): {{ decodedResult.iatDate }}
            </span>
            <span v-if="decodedResult.expDate" class="meta-item">
              <Clock :size="12" /> 到期时间 (exp): {{ decodedResult.expDate }}
            </span>
            <span v-if="decodedResult.header.alg" class="meta-item">
              <Key :size="12" /> 签名算法: {{ decodedResult.header.alg }}
            </span>
          </div>
        </div>
      </div>

      <!-- 解码展示双栏 -->
      <div class="parts-grid">
        <div class="part-col">
          <CodeEditor
            :model-value="decodedResult.headerJson"
            label="标头 (Header - 算法与令牌类型)"
            readonly
            :rows="12"
          />
        </div>
        <div class="part-col">
          <CodeEditor
            :model-value="decodedResult.payloadJson"
            label="有效载荷 (Payload - 数据声明)"
            readonly
            :rows="12"
          />
        </div>
      </div>

      <!-- 签名原始串 -->
      <div class="signature-box">
        <span class="sig-label">签名字符串 (Signature):</span>
        <span class="sig-val mono">{{ decodedResult.signature }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.jwt-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.jwt-details {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.status-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 6px;
  border: 1px solid transparent;
}

.status-banner.valid {
  background: color-mix(in srgb, var(--color-success) 10%, var(--color-surface));
  border-color: color-mix(in srgb, var(--color-success) 30%, transparent);
  color: var(--color-success);
}

.status-banner.expired {
  background: color-mix(in srgb, var(--color-danger) 10%, var(--color-surface));
  border-color: color-mix(in srgb, var(--color-danger) 30%, transparent);
  color: var(--color-danger);
}

.status-title {
  font-size: 13.5px;
  font-weight: 700;
  display: block;
  margin-bottom: 3px;
}

.status-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 11.5px;
  color: var(--color-ink-muted);
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.parts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 768px) {
  .parts-grid {
    grid-template-columns: 1fr;
  }
}

.signature-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--color-surface-2, var(--color-surface));
  border: 1px solid var(--color-line);
  border-radius: 4px;
  font-size: 12px;
}

.sig-label {
  font-weight: 600;
  color: var(--color-ink-muted);
}

.sig-val.mono {
  font-family: ui-monospace, monospace;
  color: var(--color-ink);
  word-break: break-all;
}
</style>
