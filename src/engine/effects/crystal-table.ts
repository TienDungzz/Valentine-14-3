import * as THREE from 'three';

export interface CrystalTableController {
  readonly group: THREE.Group;
  dispose(): void;
}

function createTurnedWalnutTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && rCtx && bCtx) {
    // Rich warm dark rosewood / antique walnut base matching the turned circular display pedestal
    const baseGrad = cCtx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0, '#2a1a11');
    baseGrad.addColorStop(0.35, '#3b2517');
    baseGrad.addColorStop(0.7, '#321f13');
    baseGrad.addColorStop(1, '#26170f');
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#aa9e94';
    rCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Flowing natural walnut cathedral grain lines & warm amber-brown fiber bands
    for (let i = 0; i < 320; i += 1) {
      const y = ((i * 19.3) % size) + Math.sin(i * 1.7) * 4;
      const thickness = 0.75 + (i % 4) * 0.72;
      const tone = i % 5;
      const strokeColor =
        tone === 0
          ? 'rgba(134, 88, 52, 0.24)'
          : tone === 1
            ? 'rgba(102, 64, 38, 0.22)'
            : tone === 2
              ? 'rgba(16, 9, 6, 0.44)'
              : 'rgba(28, 16, 10, 0.34)';

      const waveA = Math.sin(i * 0.42) * 14;
      const waveB = Math.cos(i * 0.31) * 14;

      cCtx.strokeStyle = strokeColor;
      cCtx.lineWidth = thickness;
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.bezierCurveTo(size * 0.33, y + waveA, size * 0.66, y - waveB, size, y);
      cCtx.stroke();

      bCtx.strokeStyle = tone < 2 ? 'rgba(162, 162, 162, 0.24)' : 'rgba(72, 72, 72, 0.32)';
      bCtx.lineWidth = thickness;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.bezierCurveTo(size * 0.33, y + waveA, size * 0.66, y - waveB, size, y);
      bCtx.stroke();

      rCtx.strokeStyle = tone < 2 ? 'rgba(130, 130, 130, 0.22)' : 'rgba(190, 190, 190, 0.26)';
      rCtx.lineWidth = thickness;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.bezierCurveTo(size * 0.33, y + waveA, size * 0.66, y - waveB, size, y);
      rCtx.stroke();
    }

    // Fine wood pore grain texture
    for (let i = 0; i < 480; i += 1) {
      const px = ((i * 79) % size) + ((i % 7) - 3) * 2;
      const py = ((i * 113) % size) + ((i % 5) - 2) * 2;
      const len = 8 + (i % 18);
      cCtx.fillStyle = i % 2 === 0 ? 'rgba(14, 8, 5, 0.28)' : 'rgba(128, 86, 52, 0.14)';
      cCtx.fillRect(px, py, len, 1.1);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

/**
 * Builds the flat circular walnut display deck with planar XZ UVs (natural flowing grain, zero
 * starburst pinch at center) and a delicate carved concentric ring groove at `grooveRadius`
 * matching a classic turned round wooden display pedestal.
 */
function createPlanarTopDeckGeometry(
  outerRadius: number,
  grooveRadius: number,
  segments: number,
): THREE.BufferGeometry {
  const rings: readonly [number, number][] = [
    [0, 0],
    [grooveRadius * 0.55, 0],
    [grooveRadius - 0.022, 0],
    [grooveRadius - 0.008, -0.0085],
    [grooveRadius + 0.008, -0.0085],
    [grooveRadius + 0.022, 0],
    [outerRadius - 0.03, 0],
    [outerRadius, 0.004],
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let rIdx = 0; rIdx < rings.length; rIdx += 1) {
    const [rad, y] = rings[rIdx]!;
    for (let s = 0; s < segments; s += 1) {
      const a = (s / segments) * Math.PI * 2;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      positions.push(x, y, z);
      // Planar wood-grain UV mapped cleanly across the circular top deck
      uvs.push(x / (outerRadius * 2) + 0.5, z / (outerRadius * 2) + 0.5);
    }
  }

  for (let rIdx = 0; rIdx < rings.length - 1; rIdx += 1) {
    const rowA = rIdx * segments;
    const rowB = (rIdx + 1) * segments;
    for (let s = 0; s < segments; s += 1) {
      const sNext = (s + 1) % segments;
      const a0 = rowA + s;
      const a1 = rowA + sNext;
      const b0 = rowB + s;
      const b1 = rowB + sNext;
      // Outward (+Y) winding looking down from +Y
      indices.push(a0, a1, b1, a0, b1, b0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the classic 2-tier turned round wooden pedestal outer rim & base profile:
 * raised softly rounded upper lip -> recessed concave waist cove -> generous rounded lower
 * torus tier -> flat underside base.
 */
function createTurnedPedestalRimGeometry(
  deckRadius: number,
  segments: number,
): THREE.LatheGeometry {
  const r0 = deckRadius;
  // Ordered bottom -> top so Three.js LatheGeometry produces 100% outward-facing normals
  const profile: THREE.Vector2[] = [
    // Flat underside
    new THREE.Vector2(0.0, -0.392),
    new THREE.Vector2(r0 + 0.09, -0.392),
    // Lower generously rounded bulbous ogee wooden skirt tier
    new THREE.Vector2(r0 + 0.155, -0.382),
    new THREE.Vector2(r0 + 0.205, -0.348),
    new THREE.Vector2(r0 + 0.232, -0.298),
    new THREE.Vector2(r0 + 0.228, -0.245),
    new THREE.Vector2(r0 + 0.188, -0.195),
    // Recessed concave waist groove between upper and lower wooden tiers
    new THREE.Vector2(r0 + 0.126, -0.152),
    new THREE.Vector2(r0 + 0.105, -0.125),
    new THREE.Vector2(r0 + 0.118, -0.095),
    // Upper softly rounded beaded wooden rim lip
    new THREE.Vector2(r0 + 0.152, -0.058),
    new THREE.Vector2(r0 + 0.155, -0.018),
    new THREE.Vector2(r0 + 0.132, 0.016),
    new THREE.Vector2(r0 + 0.092, 0.034),
    new THREE.Vector2(r0 + 0.052, 0.032),
    new THREE.Vector2(r0 + 0.018, 0.014),
    // Inner lip edge meeting the flat deck seamlessly at y = 0
    new THREE.Vector2(r0 - 0.015, 0.0),
  ];

  const geo = new THREE.LatheGeometry(profile, segments);
  geo.computeVertexNormals();
  return geo;
}

export function createCrystalTable(): CrystalTableController {
  const group = new THREE.Group();
  group.name = 'ENV_CrystalTable';

  const { map, roughnessMap, bumpMap } = createTurnedWalnutTextures();

  // Slightly richer specular sheen on the curved turned rim vs satin flat deck
  const deckMat = new THREE.MeshStandardMaterial({
    name: 'round_walnut_deck',
    map,
    roughnessMap,
    bumpMap,
    bumpScale: 0.014,
    roughness: 0.64,
    metalness: 0.06,
    envMapIntensity: 0.55,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    name: 'round_walnut_turned_rim',
    map,
    roughnessMap,
    bumpMap,
    bumpScale: 0.016,
    roughness: 0.54,
    metalness: 0.08,
    envMapIntensity: 0.68,
  });

  const deckRadius = 1.62;
  const grooveRadius = 1.24;
  const radialSegments = 96;

  // 1. Flat planar-UV circular walnut display surface (top at exact y = 0 for all 4 box feet)
  const deckGeo = createPlanarTopDeckGeometry(deckRadius, grooveRadius, radialSegments);
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.name = 'walnut_round_deck';
  deckMesh.position.set(0.01, 0, 0);
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // 2. Classic 2-tier turned round wooden molding rim & underside
  const rimGeo = createTurnedPedestalRimGeometry(deckRadius, radialSegments);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.name = 'walnut_round_turned_rim';
  rimMesh.position.set(0.01, 0, 0);
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  group.add(rimMesh);

  // 3. Subtle dark carved groove accent ring inside the concentric line at r = 1.24
  const grooveRingGeo = new THREE.RingGeometry(
    grooveRadius - 0.013,
    grooveRadius + 0.013,
    radialSegments,
  );
  grooveRingGeo.rotateX(-Math.PI / 2);
  const grooveRingMat = new THREE.MeshStandardMaterial({
    color: 0x130b07,
    roughness: 0.88,
    metalness: 0.02,
  });
  const grooveRing = new THREE.Mesh(grooveRingGeo, grooveRingMat);
  grooveRing.name = 'walnut_concentric_groove';
  grooveRing.position.set(0.01, -0.0055, 0);
  grooveRing.receiveShadow = true;
  group.add(grooveRing);

  return {
    group,
    dispose(): void {
      deckGeo.dispose();
      rimGeo.dispose();
      grooveRingGeo.dispose();
      deckMat.dispose();
      rimMat.dispose();
      grooveRingMat.dispose();
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}
