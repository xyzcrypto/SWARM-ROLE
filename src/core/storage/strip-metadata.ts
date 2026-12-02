/**
 * Remove metadata (EXIF incl. GPS position, XMP, IPTC, comments, text chunks)
 * from an uploaded image, on the server, before it is stored (audit F-16).
 *
 * Photos were re-encoded in the browser only when that made them smaller; when
 * it did not, or failed, the original was uploaded with its EXIF intact, so a
 * DM photo or avatar could carry the exact place it was taken. This runs on
 * every upload regardless of what the client did.
 *
 * Pure byte surgery, no image decoding: pixels are never touched, and the ICC
 * colour profile is kept so colours do not shift. Anything it does not fully
 * understand is returned unchanged (never a corrupted file); GIF and AVIF pass
 * through as they are.
 */
export function stripImageMetadata(input: ArrayBuffer, mime: string): ArrayBuffer {
  try {
    const b = new Uint8Array(input);
    const out =
      mime === "image/jpeg" ? stripJpeg(b) : mime === "image/png" ? stripPng(b) : mime === "image/webp" ? stripWebp(b) : null;
    return out ? (out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer) : input;
  } catch {
    return input;
  }
}

/** JPEG: drop APP1 (EXIF/XMP), APP13 (IPTC) and COM segments before the image data. */
function stripJpeg(b: Uint8Array): Uint8Array | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) { i += 1; continue; } // fill byte
    if (marker === 0xda) { parts.push(b.subarray(i)); return concat(parts); } // start of scan: the rest is image data
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { parts.push(b.subarray(i, i + 2)); i += 2; continue; }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) return null;
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!drop) parts.push(b.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return null; // no image data found: leave the file alone
}

/** PNG: drop eXIf and the text/time chunks. Critical chunks and iCCP stay. */
function stripPng(b: Uint8Array): Uint8Array | null {
  const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!SIG.every((v, k) => b[k] === v)) return null;
  const DROP = new Set(["eXIf", "tEXt", "iTXt", "zTXt", "tIME"]);
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
    const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    const end = i + 12 + len;
    if (end > b.length) return null;
    if (!DROP.has(type)) parts.push(b.subarray(i, end));
    i = end;
    if (type === "IEND") return concat(parts);
  }
  return null;
}

/** WebP: drop the EXIF and XMP chunks and clear their flags in VP8X. */
function stripWebp(b: Uint8Array): Uint8Array | null {
  const tag = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (tag(0) !== "RIFF" || tag(8) !== "WEBP") return null;
  const parts: Uint8Array[] = [];
  let i = 12;
  while (i + 8 <= b.length) {
    const fourcc = tag(i);
    const size = (b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | (b[i + 7] << 24)) >>> 0;
    const end = i + 8 + size + (size & 1);
    if (i + 8 + size > b.length) return null;
    if (fourcc === "EXIF" || fourcc === "XMP ") { i = end; continue; }
    const chunk = b.slice(i, Math.min(end, b.length));
    if (fourcc === "VP8X" && size >= 1) chunk[8] &= ~0x0c; // XMP (0x04) and EXIF (0x08) flags
    parts.push(chunk);
    i = end;
  }
  const body = concat(parts);
  const out = new Uint8Array(12 + body.length);
  out.set(b.subarray(0, 12));
  out.set(body, 12);
  const riff = out.length - 8;
  out[4] = riff & 0xff; out[5] = (riff >> 8) & 0xff; out[6] = (riff >> 16) & 0xff; out[7] = (riff >>> 24) & 0xff;
  return out;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
