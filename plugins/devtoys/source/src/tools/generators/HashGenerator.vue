<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { copyText } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { fsService, type FileChecksumResult } from '@/services/fs';
import { pickText } from '@/services/i18n';
import { Copy, FileCheck2 } from '@lucide/vue';

const inputVal = ref('Hello DevToys');
const uppercase = ref(false);
const hasNativeFileSha256 = computed(() => fsService.hasHostSha256());
const fileHashing = ref(false);
const fileChecksum = ref<FileChecksumResult | null>(null);

async function computeLocalFileSha256() {
  if (fileHashing.value) return;
  fileHashing.value = true;
  try {
    const res = await fsService.pickFileSha256(pickText('选择要计算 SHA-256 的文件', 'Select File for SHA-256'));
    if (!res) return;
    fileChecksum.value = res;
    notify(pickText('文件 SHA-256 计算完成', 'File SHA-256 computed'), 'success');
  } catch (e: any) {
    notify(pickText('计算文件摘要失败: ', 'File checksum failed: ') + (e?.message || e), 'error');
  } finally {
    fileHashing.value = false;
  }
}

const formattedFileSha256 = computed(() => {
  if (!fileChecksum.value) return '';
  return uppercase.value ? fileChecksum.value.sha256.toUpperCase() : fileChecksum.value.sha256.toLowerCase();
});

const md5Result = ref('');
const sha1Result = ref('');
const sha256Result = ref('');
const sha384Result = ref('');
const sha512Result = ref('');

// 纯前端轻量 MD5 算法
function md5(string: string): string {
  function md5_RotateLeft(lValue: number, iShiftBits: number) {
    return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits));
  }
  function md5_AddUnsigned(lX: number, lY: number) {
    const lX4 = lX & 0x40000000;
    const lY4 = lY & 0x40000000;
    const lX8 = lX & 0x80000000;
    const lY8 = lY & 0x80000000;
    const lResult = (lX & 0x3fffffff) + (lY & 0x3fffffff);
    if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
    if (lX4 | lY4) {
      if (lResult & 0x40000000) return lResult ^ 0xc0000000 ^ lX8 ^ lY8;
      else return lResult ^ 0x40000000 ^ lX8 ^ lY8;
    } else {
      return lResult ^ lX8 ^ lY8;
    }
  }
  function md5_F(x: number, y: number, z: number) { return (x & y) | (~x & z); }
  function md5_G(x: number, y: number, z: number) { return (x & z) | (y & ~z); }
  function md5_H(x: number, y: number, z: number) { return x ^ y ^ z; }
  function md5_I(x: number, y: number, z: number) { return y ^ (x | ~z); }
  function md5_FF(a: number, b: number, c: number, d: number, x: number, s: number, ac: number) {
    a = md5_AddUnsigned(a, md5_AddUnsigned(md5_AddUnsigned(md5_F(b, c, d), x), ac));
    return md5_AddUnsigned(md5_RotateLeft(a, s), b);
  }
  function md5_GG(a: number, b: number, c: number, d: number, x: number, s: number, ac: number) {
    a = md5_AddUnsigned(a, md5_AddUnsigned(md5_AddUnsigned(md5_G(b, c, d), x), ac));
    return md5_AddUnsigned(md5_RotateLeft(a, s), b);
  }
  function md5_HH(a: number, b: number, c: number, d: number, x: number, s: number, ac: number) {
    a = md5_AddUnsigned(a, md5_AddUnsigned(md5_AddUnsigned(md5_H(b, c, d), x), ac));
    return md5_AddUnsigned(md5_RotateLeft(a, s), b);
  }
  function md5_II(a: number, b: number, c: number, d: number, x: number, s: number, ac: number) {
    a = md5_AddUnsigned(a, md5_AddUnsigned(md5_AddUnsigned(md5_I(b, c, d), x), ac));
    return md5_AddUnsigned(md5_RotateLeft(a, s), b);
  }

  function md5_ConvertToWordArray(string: string) {
    let lWordCount;
    const lMessageLength = string.length;
    const lNumberOfWords_temp1 = lMessageLength + 8;
    const lNumberOfWords_temp2 = (lNumberOfWords_temp1 - (lNumberOfWords_temp1 % 64)) / 64;
    const lNumberOfWords = (lNumberOfWords_temp2 + 1) * 16;
    const lWordArray = Array(lNumberOfWords - 1);
    let lBytePosition = 0;
    let lByteCount = 0;
    while (lByteCount < lMessageLength) {
      lWordCount = (lByteCount - (lByteCount % 4)) / 4;
      lBytePosition = (lByteCount % 4) * 8;
      lWordArray[lWordCount] = lWordArray[lWordCount] | (string.charCodeAt(lByteCount) << lBytePosition);
      lByteCount++;
    }
    lWordCount = (lByteCount - (lByteCount % 4)) / 4;
    lBytePosition = (lByteCount % 4) * 8;
    lWordArray[lWordCount] = lWordArray[lWordCount] | (0x80 << lBytePosition);
    lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
    lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
    return lWordArray;
  }

  function md5_WordToHex(lValue: number) {
    let WordToHexValue = '', WordToHexValue_temp = '', lByte, lCount;
    for (lCount = 0; lCount <= 3; lCount++) {
      lByte = (lValue >>> (lCount * 8)) & 255;
      WordToHexValue_temp = '0' + lByte.toString(16);
      WordToHexValue = WordToHexValue + WordToHexValue_temp.substr(WordToHexValue_temp.length - 2, 2);
    }
    return WordToHexValue;
  }

  const x = md5_ConvertToWordArray(unescape(encodeURIComponent(string)));
  let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476;
  const S11 = 7, S12 = 12, S13 = 17, S14 = 22;
  const S21 = 5, S22 = 9, S23 = 14, S24 = 20;
  const S31 = 4, S32 = 11, S33 = 16, S34 = 23;
  const S41 = 6, S42 = 10, S43 = 15, S44 = 21;

  for (let k = 0; k < x.length; k += 16) {
    const AA = a, BB = b, CC = c, DD = d;
    a = md5_FF(a, b, c, d, x[k + 0], S11, 0xd76aa478);
    d = md5_FF(d, a, b, c, x[k + 1], S12, 0xe8c7b756);
    c = md5_FF(c, d, a, b, x[k + 2], S13, 0x242070db);
    b = md5_FF(b, c, d, a, x[k + 3], S14, 0xc1bdceee);
    a = md5_FF(a, b, c, d, x[k + 4], S11, 0xf57c0faf);
    d = md5_FF(d, a, b, c, x[k + 5], S12, 0x4787c62a);
    c = md5_FF(c, d, a, b, x[k + 6], S13, 0xa8304613);
    b = md5_FF(b, c, d, a, x[k + 7], S14, 0xfd469501);
    a = md5_FF(a, b, c, d, x[k + 8], S11, 0x698098d8);
    d = md5_FF(d, a, b, c, x[k + 9], S12, 0x8b44f7af);
    c = md5_FF(c, d, a, b, x[k + 10], S13, 0xffff5bb1);
    b = md5_FF(b, c, d, a, x[k + 11], S14, 0x895cd7be);
    a = md5_FF(a, b, c, d, x[k + 12], S11, 0x6b901122);
    d = md5_FF(d, a, b, c, x[k + 13], S12, 0xfd987193);
    c = md5_FF(c, d, a, b, x[k + 14], S13, 0xa679438e);
    b = md5_FF(b, c, d, a, x[k + 15], S14, 0x49b40821);

    a = md5_GG(a, b, c, d, x[k + 1], S21, 0xf61e2562);
    d = md5_GG(d, a, b, c, x[k + 6], S22, 0xc040b340);
    c = md5_GG(c, d, a, b, x[k + 11], S23, 0x265e5a51);
    b = md5_GG(b, c, d, a, x[k + 0], S24, 0xe9b6c7aa);
    a = md5_GG(a, b, c, d, x[k + 5], S21, 0xd62f105d);
    d = md5_GG(d, a, b, c, x[k + 10], S22, 0x2441453);
    c = md5_GG(c, d, a, b, x[k + 15], S23, 0xd8a1e681);
    b = md5_GG(b, c, d, a, x[k + 4], S24, 0xe7d3fbc8);
    a = md5_GG(a, b, c, d, x[k + 9], S21, 0x21e1cde6);
    d = md5_GG(d, a, b, c, x[k + 14], S22, 0xc33707d6);
    c = md5_GG(c, d, a, b, x[k + 3], S23, 0xf4d50d87);
    b = md5_GG(b, c, d, a, x[k + 8], S24, 0x455a14ed);
    a = md5_GG(a, b, c, d, x[k + 13], S21, 0xa9e3e905);
    d = md5_GG(d, a, b, c, x[k + 2], S22, 0xfcefa3f8);
    c = md5_GG(c, d, a, b, x[k + 7], S23, 0x676f02d9);
    b = md5_GG(b, c, d, a, x[k + 12], S24, 0x8d2a4c8a);

    a = md5_HH(a, b, c, d, x[k + 5], S31, 0xfffa3942);
    d = md5_HH(d, a, b, c, x[k + 8], S32, 0x8771f681);
    c = md5_HH(c, d, a, b, x[k + 11], S33, 0x6d9d6122);
    b = md5_HH(b, c, d, a, x[k + 14], S34, 0xfde5380c);
    a = md5_HH(a, b, c, d, x[k + 1], S31, 0xa4beea44);
    d = md5_HH(d, a, b, c, x[k + 4], S32, 0x4bdecfa9);
    c = md5_HH(c, d, a, b, x[k + 7], S33, 0xf6bb4b60);
    b = md5_HH(b, c, d, a, x[k + 10], S34, 0xbebfbc70);
    a = md5_HH(a, b, c, d, x[k + 13], S31, 0x289b7ec6);
    d = md5_HH(d, a, b, c, x[k + 0], S32, 0xeaa127fa);
    c = md5_HH(c, d, a, b, x[k + 3], S33, 0xd4ef3085);
    b = md5_HH(b, c, d, a, x[k + 6], S34, 0x4881d05);
    a = md5_HH(a, b, c, d, x[k + 9], S31, 0xd9d4d039);
    d = md5_HH(d, a, b, c, x[k + 12], S32, 0xe6db99e5);
    c = md5_HH(c, d, a, b, x[k + 15], S33, 0x1fa27cf8);
    b = md5_HH(b, c, d, a, x[k + 2], S34, 0xc4ac5665);

    a = md5_II(a, b, c, d, x[k + 0], S41, 0xf4292244);
    d = md5_II(d, a, b, c, x[k + 7], S42, 0x432aff97);
    c = md5_II(c, d, a, b, x[k + 14], S43, 0xab9423a7);
    b = md5_II(b, c, d, a, x[k + 5], S44, 0xfc93a039);
    a = md5_II(a, b, c, d, x[k + 12], S41, 0x655b59c3);
    d = md5_II(d, a, b, c, x[k + 3], S42, 0x8f0ccc92);
    c = md5_II(c, d, a, b, x[k + 10], S43, 0xffeff47d);
    b = md5_II(b, c, d, a, x[k + 1], S44, 0x85845dd1);
    a = md5_II(a, b, c, d, x[k + 8], S41, 0x6fa87e4f);
    d = md5_II(d, a, b, c, x[k + 15], S42, 0xfe2ce6e0);
    c = md5_II(c, d, a, b, x[k + 6], S43, 0xa3014314);
    b = md5_II(b, c, d, a, x[k + 13], S44, 0x4e0811a1);
    a = md5_II(a, b, c, d, x[k + 4], S41, 0xf7537e82);
    d = md5_II(d, a, b, c, x[k + 11], S42, 0xbd3af235);
    c = md5_II(c, d, a, b, x[k + 2], S43, 0x2ad7d2bb);
    b = md5_II(b, c, d, a, x[k + 9], S44, 0xeb86d391);

    a = md5_AddUnsigned(a, AA);
    b = md5_AddUnsigned(b, BB);
    c = md5_AddUnsigned(c, CC);
    d = md5_AddUnsigned(d, DD);
  }

  return (md5_WordToHex(a) + md5_WordToHex(b) + md5_WordToHex(c) + md5_WordToHex(d)).toLowerCase();
}

async function computeSubtleHash(algorithm: string, text: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(text);
  const hashBuffer = await crypto.subtle.digest(algorithm, data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const computeAllHashes = async () => {
  const str = inputVal.value;
  if (!str) {
    md5Result.value = '';
    sha1Result.value = '';
    sha256Result.value = '';
    sha384Result.value = '';
    sha512Result.value = '';
    return;
  }

  const rawMd5 = md5(str);
  const rawSha1 = await computeSubtleHash('SHA-1', str);
  const rawSha256 = await computeSubtleHash('SHA-256', str);
  const rawSha384 = await computeSubtleHash('SHA-384', str);
  const rawSha512 = await computeSubtleHash('SHA-512', str);

  const applyCase = (val: string) => uppercase.value ? val.toUpperCase() : val.toLowerCase();

  md5Result.value = applyCase(rawMd5);
  sha1Result.value = applyCase(rawSha1);
  sha256Result.value = applyCase(rawSha256);
  sha384Result.value = applyCase(rawSha384);
  sha512Result.value = applyCase(rawSha512);
};

watch([inputVal, uppercase], () => {
  computeAllHashes();
}, { immediate: true });

const copyHash = async (val: string, name: string) => {
  if (!val) return;
  const ok = await copyText(val);
  if (ok) notify(`已复制 ${name} 散列值`, 'success');
};
</script>

<template>
  <div class="hash-container">
    <div class="input-card">
      <div class="card-header">
        <label class="card-title">输入待计算文本</label>
        <label class="checkbox-label">
          <input v-model="uppercase" type="checkbox" />
          <span>大写字母 (UPPERCASE)</span>
        </label>
      </div>
      <textarea
        v-model="inputVal"
        class="hash-textarea"
        rows="4"
        placeholder="在此输入文本..."
      />
    </div>

    <!-- 本地大文件流式 SHA-256 校验 (ctx.files.sha256) -->
    <div v-if="hasNativeFileSha256" class="input-card">
      <div class="card-header">
        <span class="card-title">{{ pickText('本地文件 SHA-256 流式校验 (原生零内存占用)', 'Local File SHA-256 Checksum (Native Streaming)') }}</span>
        <button class="tb-btn tb-btn-primary tb-btn-sm" :disabled="fileHashing" @click="computeLocalFileSha256">
          <FileCheck2 :size="13" />
          <span>{{ fileHashing ? pickText('计算中...', 'Computing...') : pickText('选择本地文件并计算', 'Pick File & Compute SHA-256') }}</span>
        </button>
      </div>
      <div v-if="fileChecksum" class="hash-row">
        <span class="hash-name">File SHA-256</span>
        <input :value="formattedFileSha256" type="text" readonly class="hash-input mono" />
        <button class="copy-btn" @click="copyHash(formattedFileSha256, 'File SHA-256')">
          <Copy :size="12" />
          <span>{{ pickText('复制', 'Copy') }}</span>
        </button>
      </div>
      <div v-if="fileChecksum" style="font-size:11.5px;color:var(--color-ink-muted);word-break:break-all;">
        {{ fileChecksum.path }} ({{ (fileChecksum.size / 1024).toFixed(1) }} KB)
      </div>
    </div>

    <!-- 哈希计算结果集 -->
    <div class="hash-results">
      <div class="hash-row">
        <span class="hash-name">MD5 (128-bit)</span>
        <input :value="md5Result" type="text" readonly class="hash-input mono" />
        <button class="copy-btn" @click="copyHash(md5Result, 'MD5')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>

      <div class="hash-row">
        <span class="hash-name">SHA-1 (160-bit)</span>
        <input :value="sha1Result" type="text" readonly class="hash-input mono" />
        <button class="copy-btn" @click="copyHash(sha1Result, 'SHA-1')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>

      <div class="hash-row">
        <span class="hash-name">SHA-256 (256-bit)</span>
        <input :value="sha256Result" type="text" readonly class="hash-input mono" />
        <button class="copy-btn" @click="copyHash(sha256Result, 'SHA-256')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>

      <div class="hash-row">
        <span class="hash-name">SHA-384 (384-bit)</span>
        <input :value="sha384Result" type="text" readonly class="hash-input mono" />
        <button class="copy-btn" @click="copyHash(sha384Result, 'SHA-384')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>

      <div class="hash-row">
        <span class="hash-name">SHA-512 (512-bit)</span>
        <input :value="sha512Result" type="text" readonly class="hash-input mono" />
        <button class="copy-btn" @click="copyHash(sha512Result, 'SHA-512')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hash-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.input-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--color-ink);
  cursor: pointer;
}

.hash-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  font-family: ui-monospace, monospace;
  font-size: 13px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface-2, var(--color-surface));
  color: var(--color-ink);
  resize: vertical;
  outline: none;
}

.hash-textarea:focus {
  border-color: var(--color-brand);
  background: var(--color-surface);
}

.hash-results {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hash-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.hash-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-ink-muted);
  width: 140px;
  flex-shrink: 0;
}

.hash-input {
  flex: 1;
  padding: 6px 10px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface-2, var(--color-surface));
  color: var(--color-ink);
  outline: none;
}

.hash-input.mono {
  font-family: ui-monospace, 'Cascadia Code', monospace;
}

.copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  font-size: 11.5px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
  flex-shrink: 0;
}

.copy-btn:hover {
  border-color: var(--color-brand);
  color: var(--color-brand);
}
</style>
