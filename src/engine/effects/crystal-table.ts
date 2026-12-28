import * as THREE from 'three';

export interface CrystalTableController {
  readonly group: THREE.Group;
  dispose(): void;
}

function createDarkWoodTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && rCtx) {
    // Rich dark walnut base matching Mockup 2
    const baseGrad = cCtx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#141114');
    baseGrad.addColorStop(0.5, '#241b17');
    baseGrad.addColorStop(1, '#120f12');
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, width, height);

    rCtx.fillStyle = '#5c5c5c';
    rCtx.fillRect(0, 0, width, height);

    // Deterministic organic horizontal wood grain streaks
    for (let i = 0; i < 160; i += 1) {
      const y = ((i * 37) % height) + ((i % 7) - 3) * 0.6;
      const thickness = 1 + (i % 4);
      const isLight = i % 3 === 0;
      cCtx.strokeStyle = isLight ? 'rgba(92, 68, 52, 0.16)' : 'rgba(10, 7, 8, 0.34)';
      cCtx.lineWidth = thickness;
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.bezierCurveTo(
        width * 0.33,
        y + Math.sin(i * 0.7) * 6,
        width * 0.66,
        y - Math.cos(i * 0.5) * 6,
        width,
        y + Math.sin(i * 0.3) * 4,
      );
      cCtx.stroke();

      rCtx.strokeStyle = isLight ? 'rgba(125, 125, 125, 0.2)' : 'rgba(65, 65, 65, 0.25)';
      rCtx.lineWidth = thickness;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.lineTo(width, y);
      rCtx.stroke();
    }

    // Subtle warm central sheen pool where the music box sits
    const warmPool = cCtx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      20,
      width * 0.5,
      height * 0.5,
      width * 0.36,
    );
    warmPool.addColorStop(0, 'rgba(195, 154, 98, 0.16)');
    warmPool.addColorStop(0.55, 'rgba(120, 88, 56, 0.06)');
    warmPool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    cCtx.fillStyle = warmPool;
    cCtx.fillRect(0, 0, width, height);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap };
}

export function createCrystalTable(): CrystalTableController {
  const group = new THREE.Group();
  group.name = 'ENV_CrystalTable';

  const { map, roughnessMap } = createDarkWoodTextures();

  // Wide sleek dark polished wooden ledge (top surface sits at exact y = 0)
  const tabletopGeo = new THREE.BoxGeometry(10.5, 0.24, 3.8);
  const tabletopMat = new THREE.MeshStandardMaterial({
    map,
    roughnessMap,
    roughness: 0.42,
    metalness: 0.14,
    envMapIntensity: 0.9,
  });

  const tabletop = new THREE.Mesh(tabletopGeo, tabletopMat);
  tabletop.position.set(0, -0.12, 0.1);
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // Subtle darker beveled under-skirt beneath front edge
  const skirtGeo = new THREE.BoxGeometry(10.4, 0.32, 3.55);
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x0d0b10,
    roughness: 0.72,
    metalness: 0.08,
  });
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.position.set(0, -0.39, 0.02);
  group.add(skirt);

  return {
    group,
    dispose(): void {
      tabletopGeo.dispose();
      tabletopMat.dispose();
      skirtGeo.dispose();
      skirtMat.dispose();
      map.dispose();
      roughnessMap.dispose();
    },
  };
}
