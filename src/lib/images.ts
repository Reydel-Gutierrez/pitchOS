import "server-only";

const MAX = 2 * 1024 * 1024;

/** Accepts PNG, JPEG, WebP or GIF up to 2 MB, checked by file signature (not the browser's claim). SVG is refused. */
export async function readImage(file: FormDataEntryValue | null): Promise<{ mime: string; data: Buffer } | { error: string } | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX) return { error: "Images must be 2 MB or smaller." };
  const data = Buffer.from(await file.arrayBuffer());
  const b = data.subarray(0, 12);
  let mime: string | null = null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) mime = "image/png";
  else if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) mime = "image/jpeg";
  else if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") mime = "image/webp";
  else if (b.toString("ascii", 0, 3) === "GIF") mime = "image/gif";
  if (!mime) return { error: "Use a PNG, JPEG, WebP or GIF image." };
  return { mime, data };
}
