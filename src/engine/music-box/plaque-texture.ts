import * as THREE from 'three';

export function createPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Brushed antique champagne-gold gradient matching Meshy metal trim
    const bg = ctx.createLinearGradient(0, 0, 512, 256);
    bg.addColorStop(0, '#c8b68e');
    bg.addColorStop(0.45, '#dfd0ab');
    bg.addColorStop(0.75, '#bfa97d');
    bg.addColorStop(1, '#a9936a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle horizontal brushed metal grain
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.09)';
    ctx.lineWidth = 1;
    for (let y = 4; y < 256; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Delicate recessed inner border
    ctx.strokeStyle = 'rgba(84, 66, 38, 0.42)';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, 480, 224);

    ctx.strokeStyle = 'rgba(255, 246, 220, 0.36)';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 468, 212);

    // Engraved "14 · 03" serif typography with subtle bevel highlight
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '500 108px Georgia, "Times New Roman", serif';

    ctx.fillStyle = 'rgba(255, 248, 232, 0.55)';
    ctx.fillText('14 · 03', 258, 134);

    ctx.fillStyle = '#524026';
    ctx.fillText('14 · 03', 256, 131);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
