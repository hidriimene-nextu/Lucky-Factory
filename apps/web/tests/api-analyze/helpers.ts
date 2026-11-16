import sharp from "sharp";

export async function makePng(width = 2400, height = 1800): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 30, g: 60, b: 140 } },
  })
    .png()
    .toBuffer();
}

export function buildRequest(file?: File, field = "image"): Request {
  const formData = new FormData();
  if (file) formData.append(field, file);
  return new Request("http://localhost/api/analyze", { method: "POST", body: formData });
}

export function pngFile(buf: Buffer | Uint8Array, name = "veste.png", type = "image/png"): File {
  return new File([new Uint8Array(buf)], name, { type });
}
