import * as THREE from 'three';

/** Small LCD / label texture drawn on a 2D canvas (no font downloads required). */
export function makeLcdTexture(
  lines: string[],
  opts: { bg?: string; fg?: string; width?: number; height?: number; font?: string } = {},
): THREE.CanvasTexture {
  const { bg = '#0f2a22', fg = '#7cf5c4', width = 256, height = 128 } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lineH = height / (lines.length + 0.5);
  lines.forEach((line, i) => {
    ctx.font = opts.font ?? `600 ${Math.round(lineH * 0.62)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText(line, width / 2, lineH * (i + 0.75));
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
