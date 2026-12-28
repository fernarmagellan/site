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
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(plate, 0, 0);
  ctx.restore();
  return plate.toDataURL("image/webp", 0.9);
}
