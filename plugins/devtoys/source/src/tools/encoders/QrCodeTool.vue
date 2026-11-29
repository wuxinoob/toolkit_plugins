<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { clipboardService, usePendingPayload } from '@/services/clipboard';
import { notifyService } from '@/services/notify';
import { fsService } from '@/services/fs';
import { pickText } from '@/services/i18n';
import {
  QrCode,
  ScanLine,
  Copy,
  Download,
  UploadCloud,
  FileCode,
  ExternalLink,
  Check,
  RefreshCw,
  Sparkles,
  Link,
  Image as ImageIcon,
  ClipboardPaste
} from '@lucide/vue';

const emit = defineEmits<{
  (e: 'navigate', toolId: string, initialValue?: string): void;
}>();

const currentTab = ref<'generate' | 'scan'>('generate');

// ================= 1. 生成二维码 =================
const genText = ref('https://github.com/DevToys-app/DevToys');
const errorCorrectionLevel = ref<'L' | 'M' | 'Q' | 'H'>('M');
const qrWidth = ref(240);
const margin = ref(2);
const darkColor = ref('#000000');
const lightColor = ref('#ffffff');

const qrCanvas = ref<HTMLCanvasElement | null>(null);
const svgOutput = ref('');
const isGenerating = ref(false);
const genError = ref('');

async function renderQrCode() {
  if (!genText.value.trim()) {
    svgOutput.value = '';
    genError.value = '';
    if (qrCanvas.value) {
      const ctx = qrCanvas.value.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, qrCanvas.value.width, qrCanvas.value.height);
    }
    return;
  }

  isGenerating.value = true;
  genError.value = '';
  try {
    const opts: QRCode.QRCodeRenderersOptions = {
      errorCorrectionLevel: errorCorrectionLevel.value,
      margin: margin.value,
      width: qrWidth.value,
      color: {
        dark: darkColor.value,
        light: lightColor.value
      }
    };

    if (qrCanvas.value) {
      await QRCode.toCanvas(qrCanvas.value, genText.value, opts);
    }

    // 生成 SVG 字符串
    svgOutput.value = await QRCode.toString(genText.value, {
      ...opts,
      type: 'svg'
    });
  } catch (err: any) {
    genError.value = err?.message || '生成二维码失败';
  } finally {
    isGenerating.value = false;
  }
}

async function copyPngImage() {
  if (!qrCanvas.value) return;
  try {
    qrCanvas.value.toBlob(async (blob) => {
      if (!blob) {
        notifyService.warning('生成图片流失败');
        return;
      }
      try {
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          const item = new ClipboardItem({ 'image/png': blob });
          await navigator.clipboard.write([item]);
          notifyService.success('二维码 PNG 图片已复制到系统剪贴板');
        } else {
          notifyService.warning('当前环境不支持直接复制图片对象，建议点击下载 PNG');
        }
      } catch (e: any) {
        notifyService.warning('剪切板写入图片受限，请使用下载按钮');
      }
    }, 'image/png');
  } catch (e: any) {
    notifyService.error(`复制图片异常: ${e.message}`);
  }
}

async function copySvgString() {
  if (!svgOutput.value) return;
  const ok = await clipboardService.copy(svgOutput.value);
  if (ok) notifyService.success('SVG 矢量代码已复制到剪贴板');
}

async function downloadPng() {
  if (!qrCanvas.value) return;
  try {
    if (fsService.hasHostFs()) {
      const blob = await new Promise<Blob | null>((resolve) =>
        qrCanvas.value?.toBlob(resolve, 'image/png'),
      );
      if (blob) {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const savedPath = await fsService.writeBytes(
          pickText('保存二维码 PNG', 'Save QR Code PNG'),
          `qrcode_${Date.now()}.png`,
          bytes,
        );
        if (savedPath) {
          notifyService.success(pickText('二维码 PNG 已保存: ', 'Saved QR PNG: ') + savedPath);
        }
        return;
      }
    }
    const dataUrl = qrCanvas.value.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `qrcode_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notifyService.success(pickText('已触发二维码 PNG 下载', 'QR PNG download started'));
  } catch (e: any) {
    notifyService.error(pickText('下载失败: ', 'Download failed: ') + (e?.message || e));
  }
}

async function saveSvgFile() {
  if (!svgOutput.value) return;
  try {
    const savedPath = await fsService.writeText(
      pickText('保存二维码 SVG', 'Save QR Code SVG'),
      `qrcode_${Date.now()}.svg`,
      svgOutput.value,
    );
    if (savedPath) {
      notifyService.success(pickText('二维码 SVG 已保存: ', 'Saved QR SVG: ') + savedPath);
    }
  } catch (e: any) {
    notifyService.error(pickText('保存 SVG 失败: ', 'Save SVG failed: ') + (e?.message || e));
  }
}

async function openImageViaHostFs() {
  try {
    const res = await fsService.openBytes(pickText('选择二维码图片', 'Select QR Code Image'));
    if (!res) return;
    const ext = (res.path.split('.').pop() || 'png').toLowerCase();
    const mime =
      ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
      ext === 'webp' ? 'image/webp' :
      ext === 'bmp' ? 'image/bmp' :
      ext === 'gif' ? 'image/gif' :
      'image/png';
    const file = new File([res.bytes], res.path.split(/[\\/]/).pop() || 'qr.' + ext, { type: mime });
    processImageFile(file);
  } catch (e: any) {
    notifyService.error(pickText('读取图片失败: ', 'Failed to read image: ') + (e?.message || e));
  }
}

async function decodeClipboardImageNow(revision?: number) {
  try {
    const pngBytes = await clipboardService.readImage(revision);
    if (!pngBytes || pngBytes.length === 0) {
      notifyService.warning(pickText('系统剪贴板中没有可用图片', 'No image found in system clipboard'));
      return;
    }
    const blob = new Blob([pngBytes], { type: 'image/png' });
    const file = new File([blob], 'clipboard-qr.png', { type: 'image/png' });
    processImageFile(file);
  } catch (e: any) {
    notifyService.error(pickText('读取剪贴板图片失败: ', 'Clipboard image read failed: ') + (e?.message || e));
  }
}

// ================= 2. 识别二维码 =================
const scanResult = ref('');
const scanError = ref('');
const isScanning = ref(false);
const previewImageUrl = ref('');
const isDragOver = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

function processImageFile(file: File) {
  if (!file.type.startsWith('image/')) {
    notifyService.warning('请选择合法的图片文件 (PNG/JPG/WEBP/BMP)');
    return;
  }

  isScanning.value = true;
  scanError.value = '';
  scanResult.value = '';

  const reader = new FileReader();
  reader.onload = (e) => {
    const dataUrl = e.target?.result as string;
    previewImageUrl.value = dataUrl;

    const img = new Image();
    img.onload = () => {
      try {
        const cvs = document.createElement('canvas');
        cvs.width = img.naturalWidth || img.width;
        cvs.height = img.naturalHeight || img.height;
        const ctx = cvs.getContext('2d');
        if (!ctx) {
          scanError.value = '无法创建 2D 绘图上下文';
          isScanning.value = false;
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, cvs.width, cvs.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth'
        });

        if (code && code.data) {
          scanResult.value = code.data;
          notifyService.success('成功识别二维码内容！');
        } else {
          scanError.value = '未能从该图片中识别出有效二维码。请确认图片清晰度，或尝试裁剪并拉正二维码。';
        }
      } catch (err: any) {
        scanError.value = `解析异常: ${err?.message || String(err)}`;
      } finally {
        isScanning.value = false;
      }
    };
    img.onerror = () => {
      scanError.value = '载入图片对象失败';
      isScanning.value = false;
    };
    img.src = dataUrl;
  };
  reader.readAsDataURL(file);
}

// 粘贴图片监听 (Ctrl + V)
function handlePaste(event: ClipboardEvent) {
  if (currentTab.value !== 'scan') return;
  const items = event.clipboardData?.items;
  if (!items) return;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.type.indexOf('image') !== -1) {
      const file = item.getAsFile();
      if (file) {
        event.preventDefault();
        processImageFile(file);
        return;
      }
    }
  }
}

// 拖拽
function handleDrop(e: DragEvent) {
  isDragOver.value = false;
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    processImageFile(files[0]);
  }
}

function handleFileInputChange(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    processImageFile(target.files[0]);
  }
}

async function copyScanResult() {
  if (!scanResult.value) return;
  const ok = await clipboardService.copy(scanResult.value);
  if (ok) notifyService.success('识别结果已复制到剪贴板');
}

function loadSampleQr() {
  // 生成并载入当前示例的二维码图片
  if (!qrCanvas.value) return;
  qrCanvas.value.toBlob((blob) => {
    if (blob) {
      const file = new File([blob], 'sample_qr.png', { type: 'image/png' });
      processImageFile(file);
    }
  });
}

const isResultUrl = ref(false);
watch(scanResult, (val) => {
  isResultUrl.value = /^https?:\/\//i.test(val.trim());
});

watch([genText, errorCorrectionLevel, qrWidth, margin, darkColor, lightColor], () => {
  renderQrCode();
});

onMounted(() => {
  renderQrCode();
  window.addEventListener('paste', handlePaste);
});

usePendingPayload('qr-code', async (payload) => {
  if (payload.subTab === 'scan' || payload.kind === 'image-clipboard' || payload.kind === 'file-drop') {
    currentTab.value = 'scan';
  }
  if (payload.kind === 'image-clipboard') {
    await decodeClipboardImageNow(payload.imageRevision);
  } else if (payload.kind === 'text' && payload.text) {
    currentTab.value = 'generate';
    genText.value = payload.text;
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('paste', handlePaste);
});
</script>

<template>
  <div class="qr-container">
    <!-- 顶部子标签切换 -->
    <div class="sub-tabs">
      <button
        class="sub-tab-btn"
        :class="{ active: currentTab === 'generate' }"
        @click="currentTab = 'generate'"
      >
        <QrCode :size="13" />
        <span>生成二维码 (Generator)</span>
      </button>
      <button
        class="sub-tab-btn"
        :class="{ active: currentTab === 'scan' }"
        @click="currentTab = 'scan'"
      >
        <ScanLine :size="13" />
        <span>识别二维码 (Reader / 粘贴截图)</span>
      </button>
    </div>

    <!-- 1. 生成二维码面板 -->
    <div v-if="currentTab === 'generate'" class="generate-layout">
      <!-- 左侧：参数与输入 -->
      <div class="gen-left">
        <div class="field-card">
          <label class="field-label">二维码文本 / 网址输入:</label>
          <textarea
            v-model="genText"
            class="tb-textarea"
            placeholder="在此输入文本、网址或 Wi-Fi 配置信息..."
            rows="6"
            spellcheck="false"
          ></textarea>
        </div>

        <div class="options-grid">
          <!-- 容错率 -->
          <div class="opt-item">
            <label class="opt-label">容错率 (ECL):</label>
            <select v-model="errorCorrectionLevel" class="tb-select">
              <option value="L">L - 约 7% 容错 (低密度)</option>
              <option value="M">M - 约 15% 容错 (标准)</option>
              <option value="Q">Q - 约 25% 容错 (较高)</option>
              <option value="H">H - 约 30% 容错 (高损损毁仍可读)</option>
            </select>
          </div>

          <!-- 像素尺寸 -->
          <div class="opt-item">
            <label class="opt-label">尺寸 (像素):</label>
            <select v-model.number="qrWidth" class="tb-select">
              <option :value="160">160 × 160 px (小标贴)</option>
              <option :value="240">240 × 240 px (标准)</option>
              <option :value="320">320 × 320 px (高清)</option>
              <option :value="400">400 × 400 px (大图)</option>
            </select>
          </div>

          <!-- 边距 -->
          <div class="opt-item">
            <label class="opt-label">静区边距 (Margin):</label>
            <select v-model.number="margin" class="tb-select">
              <option :value="1">1 格紧凑</option>
              <option :value="2">2 格标准</option>
              <option :value="4">4 格宽边距</option>
            </select>
          </div>

          <!-- 前景色 -->
          <div class="opt-item">
            <label class="opt-label">前景色 (Dark):</label>
            <div class="color-picker-wrap">
              <input v-model="darkColor" type="color" class="color-input" />
              <span class="color-hex">{{ darkColor }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：实时渲染画布与导出 -->
      <div class="gen-right">
        <div class="preview-card">
          <div class="preview-header">
            <span class="preview-title">实时预览</span>
            <span v-if="genError" class="error-badge">{{ genError }}</span>
          </div>

          <div class="canvas-wrapper">
            <canvas ref="qrCanvas" class="qr-canvas"></canvas>
            <div v-if="!genText.trim()" class="empty-hint">请输入文本生成二维码</div>
          </div>

          <!-- 操作按钮栏 -->
          <div class="actions-row">
            <button
              class="tb-btn tb-btn-sm"
              :disabled="!genText.trim()"
              @click="copyPngImage"
            >
              <Copy :size="12" />
              <span>复制 PNG 图片</span>
            </button>
            <button
              class="tb-btn tb-btn-sm"
              :disabled="!genText.trim() || !svgOutput"
              @click="copySvgString"
            >
              <FileCode :size="12" />
              <span>{{ pickText('复制 SVG', 'Copy SVG') }}</span>
            </button>
            <button
              v-if="fsService.hasHostFs()"
              class="tb-btn tb-btn-sm"
              :disabled="!genText.trim() || !svgOutput"
              @click="saveSvgFile"
            >
              <Download :size="12" />
              <span>{{ pickText('保存 SVG', 'Save SVG') }}</span>
            </button>
            <button
              class="tb-btn tb-btn-primary tb-btn-sm"
              :disabled="!genText.trim()"
              @click="downloadPng"
            >
              <Download :size="12" />
              <span>{{ pickText('保存 PNG', 'Save PNG') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. 识别二维码面板 -->
    <div v-else class="scan-layout">
      <!-- 拖拽与粘贴区 -->
      <div
        class="drop-zone"
        :class="{ active: isDragOver, 'has-preview': !!previewImageUrl }"
        @dragover.prevent="isDragOver = true"
        @dragleave.prevent="isDragOver = false"
        @drop.prevent="handleDrop"
        @click="fileInput?.click()"
      >
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          style="display: none;"
          @change="handleFileInputChange"
        />

        <div v-if="previewImageUrl" class="preview-box">
          <img :src="previewImageUrl" alt="上传预览" class="upload-img" />
          <div class="preview-overlay">
            <UploadCloud :size="20" />
            <span>点击或拖入新图片更换</span>
          </div>
        </div>

        <div v-else class="drop-prompt">
          <div class="drop-icon-box">
            <ScanLine :size="32" />
          </div>
          <div class="drop-main-text">
            <span>支持直接按 </span>
            <kbd class="kbd">Ctrl + V</kbd>
            <span> 粘贴截图，或将图片拖拽至此</span>
          </div>
          <div class="drop-sub-text">支持 PNG, JPG, WEBP, BMP 等常见格式 · 纯前端本地离线解析，隐私零外泄</div>
          <div class="btn-group-inline">
            <button
              v-if="clipboardService.canReadImage()"
              class="tb-btn tb-btn-primary tb-btn-sm"
              @click.stop="decodeClipboardImageNow()"
            >
              <ClipboardPaste :size="13" />
              <span>{{ pickText('读取剪贴板图片', 'From Clipboard Image') }}</span>
            </button>
            <button
              class="tb-btn tb-btn-sm"
              @click.stop="fsService.hasHostFs() ? openImageViaHostFs() : fileInput?.click()"
            >
              <UploadCloud :size="13" />
              <span>{{ pickText('选择图片文件', 'Pick Image File') }}</span>
            </button>
            <button class="tb-btn tb-btn-sm" @click.stop="loadSampleQr">
              <RefreshCw :size="13" />
              <span>{{ pickText('载入示例二维码', 'Sample QR') }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 解析结果区 -->
      <div class="scan-result-card">
        <div class="result-header">
          <div class="result-title-box">
            <span class="result-title">解析结果</span>
            <span v-if="scanResult" class="success-badge">
              <Check :size="11" />
              <span>已解码 ({{ scanResult.length }} 字符)</span>
            </span>
          </div>

          <div v-if="scanResult" class="result-actions">
            <button class="tb-btn tb-btn-sm" @click="copyScanResult">
              <Copy :size="12" />
              <span>复制结果</span>
            </button>
            <button
              v-if="isResultUrl"
              class="tb-btn tb-btn-primary tb-btn-sm"
              @click="emit('navigate', 'url-params-parser', scanResult)"
            >
              <Link :size="12" />
              <span>送至 URL 参数拆解</span>
            </button>
          </div>
        </div>

        <div v-if="scanError" class="scan-error-box">
          {{ scanError }}
        </div>

        <div v-else-if="scanResult" class="result-body">
          <textarea
            :value="scanResult"
            class="tb-textarea result-textarea"
            readonly
            rows="6"
          ></textarea>
        </div>

        <div v-else class="empty-result">
          <span>暂无解码内容，请先粘贴或上传二维码图片</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.qr-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
}

.sub-tabs {
  display: flex;
  gap: 6px;
  padding: 4px;
  background: var(--color-surface-2, var(--color-surface));
  border-radius: 6px;
  border: 1px solid var(--color-line);
  align-self: flex-start;
}

.sub-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  font-size: 12px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.sub-tab-btn:hover {
  color: var(--color-ink);
}

.sub-tab-btn.active {
  background: var(--color-surface);
  color: var(--color-brand);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

/* 生成布局 */
.generate-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 16px;
}

@media (max-width: 860px) {
  .generate-layout {
    grid-template-columns: 1fr;
  }
}

.gen-left {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-ink);
}

.options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  border-radius: 6px;
}

.opt-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.opt-label {
  font-size: 11.5px;
  color: var(--color-ink-muted);
}

.color-picker-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-input {
  width: 32px;
  height: 28px;
  border: 1px solid var(--color-line);
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  padding: 0;
}

.color-hex {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: var(--color-ink);
}

/* 右侧预览 */
.gen-right {
  display: flex;
  flex-direction: column;
}

.preview-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  border-radius: 6px;
}

.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.preview-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-ink);
}

.error-badge {
  font-size: 11px;
  color: var(--color-danger);
}

.canvas-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: var(--color-canvas);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  min-height: 240px;
  width: 100%;
}

.qr-canvas {
  max-width: 100%;
  height: auto;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
  border-radius: 4px;
}

.actions-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: 100%;
  justify-content: center;
}

/* 识别布局 */
.scan-layout {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.drop-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 16px;
  border: 2px dashed var(--color-line-strong);
  border-radius: 8px;
  background: var(--color-surface-2);
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.drop-zone:hover,
.drop-zone.active {
  border-color: var(--color-brand);
  background: color-mix(in srgb, var(--color-brand) 6%, transparent);
}

.drop-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
}

.drop-icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-brand) 15%, transparent);
  color: var(--color-brand);
}

.drop-main-text {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--color-ink);
}

.kbd {
  display: inline-block;
  padding: 2px 6px;
  font-family: ui-monospace, monospace;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--color-brand);
  background: var(--color-surface);
  border: 1px solid var(--color-line-strong);
  border-radius: 4px;
  box-shadow: 0 1px 1px rgba(0,0,0,0.1);
}

.drop-sub-text {
  font-size: 12px;
  color: var(--color-ink-muted);
}

.btn-group-inline {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.preview-box {
  position: relative;
  max-width: 320px;
  max-height: 240px;
  border-radius: 6px;
  overflow: hidden;
}

.upload-img {
  max-width: 100%;
  max-height: 240px;
  object-fit: contain;
  border-radius: 6px;
}

.preview-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.2s ease;
  font-size: 12px;
}

.preview-box:hover .preview-overlay {
  opacity: 1;
}

/* 结果卡片 */
.scan-result-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  border-radius: 6px;
}

.result-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.result-title-box {
  display: flex;
  align-items: center;
  gap: 8px;
}

.result-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.success-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 15%, transparent);
  padding: 1px 6px;
  border-radius: 10px;
}

.result-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.scan-error-box {
  padding: 12px;
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-danger) 25%, transparent);
  border-radius: 6px;
  color: var(--color-danger);
  font-size: 12px;
}

.result-textarea {
  width: 100%;
  font-family: ui-monospace, "Cascadia Code", monospace;
  font-size: 12.5px;
  line-height: 1.5;
}

.empty-result {
  padding: 24px;
  text-align: center;
  color: var(--color-ink-muted);
  font-size: 12px;
}
</style>
