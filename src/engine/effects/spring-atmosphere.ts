import * as THREE from 'three';

export interface SpringAtmosphereController {
  readonly group: THREE.Group;
  setReducedMotion(enabled: boolean): void;
  update(deltaSeconds: number, elapsedSeconds: number): void;
  dispose(): void;
}

interface DriftingPetalState {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly speedY: number;
  readonly swayAmp: number;
  readonly phase: number;
  readonly rotSpeedX: number;
  readonly rotSpeedY: number;
  readonly scale: number;
}

function createSoftGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 252, 240, 1)');
    grad.addColorStop(0.32, 'rgba(244, 224, 180, 0.72)');
    grad.addColorStop(0.7, 'rgba(205, 220, 255, 0.2)');
    grad.addColorStop(1, 'rgba(205, 220, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpringPetalGeometry(): THREE.BufferGeometry {
  // Delicate teardrop spring flower petal with gentle cup curvature
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.055);
  shape.bezierCurveTo(0.055, -0.035, 0.062, 0.035, 0, 0.068);
  shape.bezierCurveTo(-0.062, 0.035, -0.055, -0.035, 0, -0.055);

  const geo = new THREE.ShapeGeometry(shape, 8);
  const pos = geo.attributes['position'];
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Subtle organic cup curve along Z
      const cup = (x * x * 4.5 + y * y * 1.4) * 0.45;
      pos.setZ(i, cup);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

export function createSpringAtmosphere(isCompact: boolean): SpringAtmosphereController {
  const group = new THREE.Group();
  group.name = 'ENV_SpringAtmosphere';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // 1. Romantic spring-night lighting rig
  const hemiLight = new THREE.HemisphereLight(0x9ab4e8, 0x201816, 0.72);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xeaf1ff, 1.35);
  keyLight.position.set(-2.6, 5.2, 3.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 3.2;
  keyLight.shadow.camera.bottom = -3.2;
  keyLight.shadow.bias = -0.0005;
  group.add(keyLight);

  // Warm champagne rim light grazing the crystal facets and gold key
  const warmRimLight = new THREE.DirectionalLight(0xffdfb0, 0.95);
  warmRimLight.position.set(3.4, 2.4, -2.2);
  group.add(warmRimLight);

  // Soft front fill so the "14 · 03" engraved plaque stays crisp
  const frontFill = new THREE.DirectionalLight(0xd9e4ff, 0.52);
  frontFill.position.set(0.4, 1.6, 4.4);
  group.add(frontFill);

  // 2. Distant spring-night sky stars & sparkling crystal stardust motes
  const glowTexture = createSoftGlowSpriteTexture();
  textures.push(glowTexture);

  const skyStarCount = isCompact ? 110 : 180;
  const skyPositions = new Float32Array(skyStarCount * 3);
  for (let i = 0; i < skyStarCount; i += 1) {
    // Deterministic pseudo-random distribution behind and above the scene
    const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 4.56) * 24634.6345;
    const s3 = Math.sin(i * 39.425 + 7.89) * 19283.4712;
    const rx = s1 - Math.floor(s1);
    const ry = s2 - Math.floor(s2);
    const rz = s3 - Math.floor(s3);

    skyPositions[i * 3] = (rx - 0.5) * 20;
    skyPositions[i * 3 + 1] = ry * 11 - 0.4;
    skyPositions[i * 3 + 2] = -3.5 - rz * 9;
  }

  const skyGeo = new THREE.BufferGeometry();
  skyGeo.setAttribute('position', new THREE.BufferAttribute(skyPositions, 3));
  geometries.push(skyGeo);

  const skyMat = new THREE.PointsMaterial({
    size: 0.11,
    map: glowTexture,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xe6eeff,
  });
  materials.push(skyMat);

  const skyStars = new THREE.Points(skyGeo, skyMat);
  skyStars.name = 'spring_sky_stars';
  group.add(skyStars);

  // Crystal stardust motes drifting gently near the music box
  const dustCount = isCompact ? 34 : 56;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBaseX = new Float32Array(dustCount);
  const dustBaseZ = new Float32Array(dustCount);
  const dustSpeed = new Float32Array(dustCount);

  for (let i = 0; i < dustCount; i += 1) {
    const a = (i / dustCount) * Math.PI * 2 + i * 0.7;
    const radius = 0.65 + ((i * 19) % 100) / 38;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius * 0.7;
    const y = ((i * 31) % 100) / 32;

    dustBaseX[i] = x;
    dustBaseZ[i] = z;
    dustSpeed[i] = 0.08 + ((i * 13) % 10) * 0.012;

    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  geometries.push(dustGeo);

  const dustMat = new THREE.PointsMaterial({
    size: 0.085,
    map: glowTexture,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffe4b3,
  });
  materials.push(dustMat);

  const crystalDust = new THREE.Points(dustGeo, dustMat);
  crystalDust.name = 'crystal_stardust';
  group.add(crystalDust);

  // 3. White spring flower petals (resting on dark wood table + gently drifting in air)
  const petalGeo = createSpringPetalGeometry();
  geometries.push(petalGeo);

  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xfbf2f5,
    emissive: 0x2d1f26,
    emissiveIntensity: 0.25,
    roughness: 0.45,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  materials.push(petalMat);

  const restingPetals: readonly [number, number, number, number][] = [
    [-1.48, 0.56, 0.4, 1.05],
    [-1.18, 0.88, 1.9, 0.92],
    [-1.92, 0.22, 2.7, 1.1],
    [1.36, 0.78, 0.8, 0.96],
    [1.76, 0.34, 2.3, 1.08],
    [1.12, -0.78, 1.3, 0.88],
    [-1.08, -0.82, 2.9, 0.9],
    [0.52, 0.98, 0.2, 0.85],
    [-0.64, 0.94, 2.1, 0.88],
  ];

  const driftingCount = isCompact ? 7 : 12;
  const totalPetals = restingPetals.length + driftingCount;
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, totalPetals);
  petalMesh.name = 'spring_white_petals';
  petalMesh.castShadow = false;
  petalMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();

  // Place resting petals flat on the tabletop (y = 0.006)
  restingPetals.forEach(([x, z, rotY, scale], idx) => {
    dummy.position.set(x, 0.008, z);
    dummy.rotation.set(-Math.PI / 2 + 0.08, rotY, 0.06);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(idx, dummy.matrix);
  });

  // Initialize drifting spring petals floating gently across the night breeze
  const driftingStates: DriftingPetalState[] = [];
  for (let i = 0; i < driftingCount; i += 1) {
    const spread = (i / Math.max(1, driftingCount - 1) - 0.5) * 4.8;
    const state: DriftingPetalState = {
      baseX: spread + Math.sin(i * 2.1) * 0.45,
      baseY: 0.45 + ((i * 37) % 100) / 36,
      baseZ: -1.1 + ((i * 23) % 100) / 48,
      speedY: 0.055 + (i % 4) * 0.015,
      swayAmp: 0.18 + (i % 3) * 0.08,
      phase: i * 1.17,
      rotSpeedX: 0.28 + (i % 3) * 0.12,
      rotSpeedY: 0.35 + (i % 4) * 0.11,
      scale: 0.85 + (i % 3) * 0.18,
    };
    driftingStates.push(state);

    dummy.position.set(state.baseX, state.baseY, state.baseZ);
    dummy.rotation.set(state.phase, state.phase * 0.7, 0.3);
    dummy.scale.setScalar(state.scale);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(restingPetals.length + i, dummy.matrix);
  }
  petalMesh.instanceMatrix.needsUpdate = true;
  group.add(petalMesh);

  let reducedMotion = false;

  return {
    group,
    setReducedMotion(enabled: boolean): void {
      reducedMotion = enabled;
    },
    update(deltaSeconds: number, elapsedSeconds: number): void {
      if (reducedMotion) {
        return;
      }

      // Gently float crystal stardust upward
      const posAttr = dustGeo.attributes['position'];
      if (posAttr) {
        for (let i = 0; i < dustCount; i += 1) {
          const speed = dustSpeed[i] ?? 0.1;
          const bx = dustBaseX[i] ?? 0;
          const bz = dustBaseZ[i] ?? 0;
          let y = posAttr.getY(i) + speed * deltaSeconds;
          if (y > 3.2) {
            y = 0.08;
          }
          const x = bx + Math.sin(elapsedSeconds * 0.65 + i) * 0.08;
          const z = bz + Math.cos(elapsedSeconds * 0.5 + i) * 0.06;
          posAttr.setXYZ(i, x, y, z);
        }
        posAttr.needsUpdate = true;
      }

      // Drift spring petals softly in the night breeze
      for (let i = 0; i < driftingStates.length; i += 1) {
        const st = driftingStates[i];
        if (!st) {
          continue;
        }
        const yCycle = ((((st.baseY - elapsedSeconds * st.speedY) % 3.1) + 3.1) % 3.1) + 0.25;
        const x = st.baseX + Math.sin(elapsedSeconds * 0.55 + st.phase) * st.swayAmp;
        const z = st.baseZ + Math.cos(elapsedSeconds * 0.42 + st.phase) * (st.swayAmp * 0.6);

        dummy.position.set(x, yCycle, z);
        dummy.rotation.set(
          st.phase + elapsedSeconds * st.rotSpeedX,
          st.phase * 0.7 + elapsedSeconds * st.rotSpeedY,
          Math.sin(elapsedSeconds * 0.6 + st.phase) * 0.4,
        );
        dummy.scale.setScalar(st.scale);
        dummy.updateMatrix();
        petalMesh.setMatrixAt(restingPetals.length + i, dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;
    },
    dispose(): void {
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
