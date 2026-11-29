/**
 * 宿主文件流与原生校验摘要适配服务 (HOST_API 14)
 * 使用 ctx.fs (rpc:fs) 进行 256 KiB 分块流式读写，使用 ctx.files.sha256 (rpc:dialog) 零内存计算本地文件 SHA-256。
 */

let hostCtx: any = null;

export function initFs(ctx: any) {
  hostCtx = ctx ?? null;
}

export function disposeFs() {
  hostCtx = null;
}

function getCtx() {
  return hostCtx;
}

export function hasHostFs(): boolean {
  const ctx = getCtx();
  return !!(ctx?.fs?.open && ctx?.fs?.createWriter);
}

export function hasHostSha256(): boolean {
  const ctx = getCtx();
  return typeof ctx?.files?.sha256 === 'function';
}

export async function openBytesViaFs(title: string): Promise<{ path: string; bytes: Uint8Array } | null> {
  const ctx = getCtx();
  if (!ctx?.fs?.open) return null;
  const reader = await ctx.fs.open({ title });
  if (!reader) return null;
  try {
    const stat = await reader.stat().catch(() => null);
    const total = Number(stat?.size ?? reader.size ?? 0);
    const chunks: Uint8Array[] = [];
    let offset = 0;
    while (offset < total) {
      const len = Math.min(reader.maxChunkBytes, total - offset);
      const buf = await reader.readAt(offset, len);
      const view =
        buf instanceof ArrayBuffer
          ? new Uint8Array(buf)
          : new Uint8Array(buf.buffer ?? buf, buf.byteOffset ?? 0, buf.byteLength);
      chunks.push(view);
      offset += view.byteLength;
      if (view.byteLength === 0) break;
    }
    const bytes = new Uint8Array(offset);
    let pos = 0;
    for (const c of chunks) {
      bytes.set(c, pos);
      pos += c.byteLength;
    }
    return { path: reader.path, bytes };
  } finally {
    await reader.close().catch(() => {});
  }
}

export async function openTextViaFs(title: string): Promise<{ path: string; text: string } | null> {
  const res = await openBytesViaFs(title);
  if (!res) return null;
  return { path: res.path, text: new TextDecoder().decode(res.bytes) };
}

export async function writeBytesViaFs(
  title: string,
  defaultPath: string,
  bytes: Uint8Array,
): Promise<string | null> {
  const ctx = getCtx();
  if (!ctx?.fs?.createWriter) return null;
  const writer = await ctx.fs.createWriter({ title, defaultPath });
  if (!writer) return null;
  try {
    for (let off = 0; off < bytes.length; off += writer.maxChunkBytes) {
      await writer.write(off, bytes.subarray(off, off + writer.maxChunkBytes));
    }
    await writer.commit();
    return writer.path;
  } finally {
    await writer.close().catch(() => {});
  }
}

export async function writeTextViaFs(
  title: string,
  defaultPath: string,
  text: string,
): Promise<string | null> {
  return writeBytesViaFs(title, defaultPath, new TextEncoder().encode(text));
}

export interface FileChecksumResult {
  path: string;
  size: number;
  sha256: string;
}

export async function pickFileSha256(title: string): Promise<FileChecksumResult | null> {
  const ctx = getCtx();
  if (!ctx?.files?.sha256) return null;
  const res = await ctx.files.sha256({ title });
  if (!res) return null;
  return {
    path: String(res.path || ''),
    size: Number(res.size || 0),
    sha256: String(res.sha256 || ''),
  };
}

export const fsService = {
  init: initFs,
  dispose: disposeFs,
  hasHostFs,
  hasHostSha256,
  openBytes: openBytesViaFs,
  openText: openTextViaFs,
  writeBytes: writeBytesViaFs,
  writeText: writeTextViaFs,
  pickFileSha256,
};
