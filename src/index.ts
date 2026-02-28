export interface IcoImage {
  /** Icon dimension in pixels (width and height must be equal). Use 0 for the entry that wraps all sizes. */
  size: number;
  /** Raw PNG file data. */
  data: ArrayBuffer | Uint8Array;
}

/**
 * Encode an array of PNG images into a single ICO file.
 *
 * Each entry should be a square PNG at the desired icon size (e.g. 16, 32, 48).
 * Returns a `Uint8Array` containing the complete `.ico` file — works in both
 * browser and Node.js without any platform-specific APIs.
 */
export function encodeIco(images: IcoImage[]): Uint8Array {
  const headerSize = 6;
  const dirSize = 16 * images.length;
  let offset = headerSize + dirSize;

  const header = new ArrayBuffer(headerSize);
  const hv = new DataView(header);
  hv.setUint16(0, 0, true); // reserved
  hv.setUint16(2, 1, true); // ICO type
  hv.setUint16(4, images.length, true);

  const dirs: ArrayBuffer[] = [];
  for (const img of images) {
    const byteLen =
      img.data instanceof ArrayBuffer ? img.data.byteLength : img.data.length;

    const dir = new ArrayBuffer(16);
    const dv = new DataView(dir);
    dv.setUint8(0, img.size < 256 ? img.size : 0);
    dv.setUint8(1, img.size < 256 ? img.size : 0);
    dv.setUint8(2, 0); // color palette
    dv.setUint8(3, 0); // reserved
    dv.setUint16(4, 1, true); // color planes
    dv.setUint16(6, 32, true); // bits per pixel
    dv.setUint32(8, byteLen, true);
    dv.setUint32(12, offset, true);
    offset += byteLen;
    dirs.push(dir);
  }

  const totalSize =
    headerSize +
    dirSize +
    images.reduce((sum, img) => {
      const len =
        img.data instanceof ArrayBuffer
          ? img.data.byteLength
          : img.data.length;
      return sum + len;
    }, 0);

  const out = new Uint8Array(totalSize);
  let pos = 0;

  out.set(new Uint8Array(header), pos);
  pos += headerSize;

  for (const dir of dirs) {
    out.set(new Uint8Array(dir), pos);
    pos += 16;
  }

  for (const img of images) {
    const bytes =
      img.data instanceof ArrayBuffer
        ? new Uint8Array(img.data)
        : img.data;
    out.set(bytes, pos);
    pos += bytes.length;
  }

  return out;
}

/**
 * Convenience wrapper — same as `encodeIco()` but returns a `Blob`.
 * Only available in environments that support the Blob API (browsers, Deno, Bun,
 * Node 18+).
 */
export function encodeIcoBlob(images: IcoImage[]): Blob {
  return new Blob([encodeIco(images).buffer as ArrayBuffer], {
    type: "image/x-icon",
  });
}
