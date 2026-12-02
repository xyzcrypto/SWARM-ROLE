import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { stripImageMetadata } from "@core/storage/strip-metadata";

// Audit F-16: an uploaded photo must never keep the place it was taken.
const enc = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const be16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];
const be32 = (n: number) => [(n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
const le32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff];
const buf = (a: number[]) => new Uint8Array(a).buffer;
const text = (b: ArrayBuffer) => String.fromCharCode(...new Uint8Array(b));
const seg = (marker: number, payload: number[]) => [0xff, marker, ...be16(payload.length + 2), ...payload];
const png = (type: string, data: number[]) => [...be32(data.length), ...enc(type), ...data, 0, 0, 0, 0];
const riff = (fourcc: string, data: number[]) => [...enc(fourcc), ...le32(data.length), ...data, ...(data.length & 1 ? [0] : [])];

describe("JPEG", () => {
  const jpeg = buf([
    0xff, 0xd8,
    ...seg(0xe0, enc("JFIF\0keep")),
    ...seg(0xe1, enc("Exif\0\0GPS-SECRET")),
    ...seg(0xe2, enc("ICC_PROFILE\0colour")),
    ...seg(0xfe, enc("a private comment")),
    ...seg(0xed, enc("Photoshop 3.0 IPTC-CITY")),
    ...seg(0xdb, enc("quant-table")),
    0xff, 0xda, ...be16(8), 1, 2, 3, 4, 5, 6, ...enc("PIXELS"), 0xff, 0xd9,
  ]);
  const out = text(stripImageMetadata(jpeg, "image/jpeg"));
  it("removes EXIF/GPS, IPTC and comments", () => {
    expect(out).not.toContain("GPS-SECRET");
    expect(out).not.toContain("IPTC-CITY");
    expect(out).not.toContain("private comment");
  });
  it("keeps JFIF, the colour profile, tables and every byte of image data", () => {
    for (const keep of ["JFIF", "ICC_PROFILE", "quant-table", "PIXELS"]) expect(out).toContain(keep);
    expect(out.endsWith("\xff\xd9")).toBe(true);
  });
});

describe("PNG", () => {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const file = buf([
    ...sig,
    ...png("IHDR", new Array(13).fill(1)),
    ...png("tEXt", enc("Comment\0secret note")),
    ...png("eXIf", enc("GPS-SECRET")),
    ...png("iCCP", enc("icc\0colour")),
    ...png("IDAT", enc("PIXELS")),
    ...png("IEND", []),
  ]);
  const out = text(stripImageMetadata(file, "image/png"));
  it("removes eXIf and text chunks, keeps the rest", () => {
    expect(out).not.toContain("GPS-SECRET");
    expect(out).not.toContain("secret note");
    for (const keep of ["IHDR", "iCCP", "PIXELS", "IEND"]) expect(out).toContain(keep);
  });
});

describe("WebP", () => {
  const vp8x = [0x0c | 0x10, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // EXIF + XMP + alpha flags
  const chunks = [...riff("VP8X", vp8x), ...riff("EXIF", enc("GPS-SECRET!")), ...riff("VP8L", enc("PIXELS")), ...riff("XMP ", enc("<xmp>where</xmp>"))];
  const file = buf([...enc("RIFF"), ...le32(4 + chunks.length), ...enc("WEBP"), ...chunks]);
  const raw = stripImageMetadata(file, "image/webp");
  const out = text(raw);
  const b = new Uint8Array(raw);
  it("removes the EXIF and XMP chunks and clears their flags", () => {
    expect(out).not.toContain("GPS-SECRET");
    expect(out).not.toContain("<xmp>");
    expect(out).toContain("PIXELS");
    expect(b[20] & 0x0c).toBe(0); // VP8X flags byte
    expect(b[20] & 0x10).toBe(0x10); // alpha flag untouched
  });
  it("rewrites the RIFF size to match", () => {
    expect(b[4] | (b[5] << 8) | (b[6] << 16) | (b[7] << 24)).toBe(b.length - 8);
  });
});

describe("never corrupts", () => {
  it("returns other formats and unparseable files unchanged", () => {
    const gif = buf(enc("GIF89a....."));
    expect(stripImageMetadata(gif, "image/gif")).toBe(gif);
    const broken = buf([0xff, 0xd8, 0x00, 0x11]);
    expect(stripImageMetadata(broken, "image/jpeg")).toBe(broken);
  });
  it("runs on every upload path", () => {
    expect(readFileSync("src/core/storage/storage.ts", "utf8")).toMatch(/bytes = stripImageMetadata\(bytes, mime\);/);
  });
});
