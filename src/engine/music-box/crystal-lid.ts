import * as THREE from 'three';

export interface CrystalLidDimensions {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
}

export interface CrystalLidController {
  readonly pivot: THREE.Group;
  setOpenAngle(radians: number): void;
  dispose(): void;
}

export function createCrystalLid(dimensions: CrystalLidDimensions): CrystalLidController {
  const { width, depth, height } = dimensions;
  const topWidth = width * 0.84;
  const topDepth = depth * 0.82;
  const frameThickness = 0.036;

  // Pivot sits at the exact rear hinge edge (z = 0 in local space, lid extends along +Z)
  const pivot = new THREE.Group();
  pivot.name = 'musicbox_lid_pivot';

  const lidBody = new THREE.Group();
  lidBody.name = 'musicbox_lid';
  lidBody.position.set(0, 0, depth / 2);
  pivot.add(lidBody);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0xd6c49d,
    metalness: 0.86,
    roughness: 0.28,
    envMapIntensity: 1.25,
  });
  materials.push(metalMaterial);

  const crystalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8ff,
    metalness: 0.02,
    roughness: 0.07,
    transmission: 0.88,
    transparent: true,
    opacity: 0.96,
    ior: 1.52,
    thickness: 0.08,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.6,
    side: THREE.DoubleSide,
  });
  materials.push(crystalMaterial);

  // Helper to add rectangular metal rim bars
  const addBar = (bw: number, bh: number, bd: number, x: number, y: number, z: number): void => {
    const geo = new THREE.BoxGeometry(bw, bh, bd);
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, metalMaterial);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    lidBody.add(mesh);
  };

  // Bottom rim frame matching exact box mouth
  const rimY = frameThickness * 0.5;
  addBar(width, frameThickness, frameThickness, 0, rimY, depth / 2 - frameThickness / 2);
  addBar(width, frameThickness, frameThickness, 0, rimY, -depth / 2 + frameThickness / 2);
  addBar(frameThickness, frameThickness, depth, -width / 2 + frameThickness / 2, rimY, 0);
  addBar(frameThickness, frameThickness, depth, width / 2 - frameThickness / 2, rimY, 0);

  // Upper beveled rim frame
  const topY = height;
  const topBar = frameThickness * 0.72;
  addBar(topWidth, topBar, topBar, 0, topY, topDepth / 2 - topBar / 2);
  addBar(topWidth, topBar, topBar, 0, topY, -topDepth / 2 + topBar / 2);
  addBar(topBar, topBar, topDepth, -topWidth / 2 + topBar / 2, topY, 0);
  addBar(topBar, topBar, topDepth, topWidth / 2 - topBar / 2, topY, 0);

  // 4 sloped corner ribs connecting bottom corners to top beveled corners
  const corners: readonly [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (const [sx, sz] of corners) {
    const pBottom = new THREE.Vector3(
      sx * (width / 2 - frameThickness * 0.5),
      rimY,
      sz * (depth / 2 - frameThickness * 0.5),
    );
    const pTop = new THREE.Vector3(
      sx * (topWidth / 2 - topBar * 0.5),
      topY,
      sz * (topDepth / 2 - topBar * 0.5),
    );
    const dir = new THREE.Vector3().subVectors(pTop, pBottom);
    const len = dir.length();
    const strutGeo = new THREE.CylinderGeometry(topBar * 0.45, topBar * 0.55, len, 8);
    geometries.push(strutGeo);
    const strut = new THREE.Mesh(strutGeo, metalMaterial);
    strut.position.copy(pBottom).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    lidBody.add(strut);
  }

  // Faceted beveled crystal frustum shell (open bottom, closed top pane)
  const hw = width / 2 - frameThickness * 0.4;
  const hd = depth / 2 - frameThickness * 0.4;
  const thw = topWidth / 2 - topBar * 0.3;
  const thd = topDepth / 2 - topBar * 0.3;

  const crystalPositions = new Float32Array([
    // Top pane (2 triangles)
    -thw,
    topY,
    -thd,
    thw,
    topY,
    -thd,
    thw,
    topY,
    thd,
    -thw,
    topY,
    -thd,
    thw,
    topY,
    thd,
    -thw,
    topY,
    thd,
    // Front sloped glass
    -hw,
    rimY,
    hd,
    hw,
    rimY,
    hd,
    thw,
    topY,
    thd,
    -hw,
    rimY,
    hd,
    thw,
    topY,
    thd,
    -thw,
    topY,
    thd,
    // Back sloped glass
    hw,
    rimY,
    -hd,
    -hw,
    rimY,
    -hd,
    -thw,
    topY,
    -thd,
    hw,
    rimY,
    -hd,
    -thw,
    topY,
    -thd,
    thw,
    topY,
    -thd,
    // Left sloped glass
    -hw,
    rimY,
    -hd,
    -hw,
    rimY,
    hd,
    -thw,
    topY,
    thd,
    -hw,
    rimY,
    -hd,
    -thw,
    topY,
    thd,
    -thw,
    topY,
    -thd,
    // Right sloped glass
    hw,
    rimY,
    hd,
    hw,
    rimY,
    -hd,
    thw,
    topY,
    -thd,
    hw,
    rimY,
    hd,
    thw,
    topY,
    -thd,
    thw,
    topY,
    thd,
  ]);

  const crystalGeo = new THREE.BufferGeometry();
  crystalGeo.setAttribute('position', new THREE.BufferAttribute(crystalPositions, 3));
  crystalGeo.computeVertexNormals();
  geometries.push(crystalGeo);

  const crystalShell = new THREE.Mesh(crystalGeo, crystalMaterial);
  crystalShell.name = 'musicbox_lid_crystal';
  lidBody.add(crystalShell);

  // Subtle decorative front clasp latch at center front rim
  const claspGeo = new THREE.BoxGeometry(0.11, 0.055, 0.036);
  geometries.push(claspGeo);
  const clasp = new THREE.Mesh(claspGeo, metalMaterial);
  clasp.position.set(0, rimY, depth / 2 + 0.008);
  lidBody.add(clasp);

  // Two subtle hinge knuckles at rear edge
  const hingeGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 12);
  hingeGeo.rotateZ(Math.PI / 2);
  geometries.push(hingeGeo);
  for (const offset of [-width * 0.28, width * 0.28]) {
    const hinge = new THREE.Mesh(hingeGeo, metalMaterial);
    hinge.position.set(offset, rimY, -depth / 2 - 0.006);
    lidBody.add(hinge);
  }

  return {
    pivot,
    setOpenAngle(radians: number): void {
      // Negative X rotation swings the lid backward around the rear hinge edge
      pivot.rotation.x = -Math.max(0, Math.min(radians, (Math.PI * 105) / 180));
    },
    dispose(): void {
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
    },
  };
}
