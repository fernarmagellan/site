// Convert the painting into a relief map. Local contrast keeps fine hair
// and the tear legible while the pale sky recedes into the ground.
export function relief(image: HTMLImageElement) {
  const w = image.naturalWidth,
    h = image.naturalHeight;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h);
  ctx.filter = "blur(5px)";
  ctx.drawImage(image, 0, 0);
  const blur = ctx.getImageData(0, 0, w, h).data;
  const data = pixels.data;
  const lum = (d: Uint8ClampedArray, i: number) =>
    (d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1) / 255;
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  for (let i = 0; i < data.length; i += 4) {
    const l = lum(data, i),
      detail = l - lum(blur, i);
    const warm = clamp((data[i] - data[i + 2] + 4) / 29);
    const sky = clamp((l - 0.51) * 3) * (1 - warm);
    const tone = clamp((l - 0.105) * 1.02 + detail * 2.7 - sky * l * 0.93);
    data[i] = data[i + 1] = data[i + 2] = 255 * tone;
  }
  ctx.putImageData(pixels, 0, 0);
  return c;
}

export function printFallback(plate: HTMLCanvasElement, density: number) {
  const ctx = plate.getContext("2d")!;
  const { width: w, height: h } = plate;
  const pixels = ctx.getImageData(0, 0, w, h);
  const d = pixels.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x),
        t = d[i] / 255;
      const warp = Math.sin(x * 0.023 + y * 0.017) * 2 + Math.sin(y * 0.06);
      const a = Math.abs(Math.sin((y - 0.35 * x + warp) * Math.PI * density));
      const b = Math.abs(Math.sin((x + 0.59 * y + warp) * Math.PI * density));
      const line = a < t || b < t * t * 0.76;
      d[i] = d[i + 1] = d[i + 2] = 7 + 45 * t + (line ? 187 : 0);
    }
  ctx.putImageData(pixels, 0, 0);
  return plate.toDataURL("image/webp", 0.9);
}
