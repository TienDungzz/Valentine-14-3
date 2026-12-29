import * as THREE from 'three';

export interface PlaqueTextureSet {
  readonly map: THREE.CanvasTexture;
  readonly emissiveMap: THREE.CanvasTexture;
}

function traceHexagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  tipInset: number,
): void {
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy);
  ctx.lineTo(cx - halfW + tipInset, cy - halfH);
  ctx.lineTo(cx + halfW - tipInset, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx + halfW - tipInset, cy + halfH);
  ctx.lineTo(cx - halfW + tipInset, cy + halfH);
  ctx.closePath();
}

export function createPlaqueTextures(): PlaqueTextureSet {
  // Exact 640x240 aspect matched to sleek low-profile hexagon (0.56 x 0.205) so text never distorts
  const width = 640;
  const height = 240;
  const tipInset = width * (0.072 / 0.56);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = width;
  emissiveCanvas.height = height;
  const eCtx = emissiveCanvas.getContext('2d');

  // Classic uniform-height lining serif numerals ("Times New Roman") + exact glyph bbox centering
  // (avoids old-style hanging numerals dropping below vertical center!)
  const label = '14 · 03';
  const fontSpec = '500 144px "Times New Roman", Georgia, serif';

  const getCenteredBaselineY = (c: CanvasRenderingContext2D): number => {
    c.font = fontSpec;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const m = c.measureText(label);
    const ascent = m.actualBoundingBoxAscent;
    const descent = m.actualBoundingBoxDescent;
    if (Number.isFinite(ascent) && Number.isFinite(descent) && ascent + descent > 0) {
      return height / 2 + (ascent - descent) / 2;
    }
    c.textBaseline = 'middle';
    return height / 2;
  };

  if (ctx) {
    // Brushed satin smoked champagne-silver inset face so glowing pearl numerals read effortlessly
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#5a554c');
    bg.addColorStop(0.35, '#706a5f');
    bg.addColorStop(0.68, '#5f5950');
    bg.addColorStop(1, '#47433b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle horizontal brushed satin metal grain
    ctx.strokeStyle = 'rgba(248, 242, 228, 0.06)';
    ctx.lineWidth = 1;
    for (let y = 3; y < height; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Tight delicate double hexagonal inset hairline frame
    traceHexagonPath(ctx, width / 2, height / 2, width / 2 - 6, height / 2 - 6, tipInset - 2);
    ctx.strokeStyle = 'rgba(24, 20, 16, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    traceHexagonPath(ctx, width / 2, height / 2, width / 2 - 11, height / 2 - 11, tipInset - 4);
    ctx.strokeStyle = 'rgba(248, 240, 220, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Large, pixel-centered luminous pearl-champagne "14 · 03" numerals
    const baselineY = getCenteredBaselineY(ctx);

    ctx.save();
    ctx.shadowColor = 'rgba(255, 242, 206, 0.85)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff8e8';
    ctx.fillText(label, width / 2, baselineY);
    ctx.restore();

    ctx.fillStyle = '#fffdf7';
    ctx.fillText(label, width / 2, baselineY);
  }

  if (eCtx) {
    // Dedicated emissiveMap: pure black plate, glowing warm pearl-champagne numerals + subtle inner rim
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, width, height);

    traceHexagonPath(eCtx, width / 2, height / 2, width / 2 - 11, height / 2 - 11, tipInset - 4);
    eCtx.strokeStyle = 'rgba(235, 220, 185, 0.22)';
    eCtx.lineWidth = 1.5;
    eCtx.stroke();

    const baselineY = getCenteredBaselineY(eCtx);

    eCtx.save();
    eCtx.shadowColor = 'rgba(255, 240, 198, 0.95)';
    eCtx.shadowBlur = 22;
    eCtx.fillStyle = '#fff4d6';
    eCtx.fillText(label, width / 2, baselineY);
    eCtx.restore();

    eCtx.fillStyle = '#ffffff';
    eCtx.fillText(label, width / 2, baselineY);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;
  emissiveMap.needsUpdate = true;

  return { map, emissiveMap };
}
