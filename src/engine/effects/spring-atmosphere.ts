import * as THREE from 'three';
import type { PerformanceProfile } from '../runtime';

export interface SpringAtmosphereController {
  readonly group: THREE.Group;
  setCelebrationBoost(level: number): void;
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
    grad.addColorStop(0, 'rgba(255, 250, 232, 1)');
    grad.addColorStop(0.28, 'rgba(244, 218, 165, 0.72)');
    grad.addColorStop(0.65, 'rgba(205, 222, 255, 0.18)');
    grad.addColorStop(1, 'rgba(205, 222, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPetalColorTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, size, 0, 0);
    grad.addColorStop(0, '#e8c4cf');
    grad.addColorStop(0.38, '#f8eaf0');
    grad.addColorStop(1, '#fffafc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpringPetalGeometry(): THREE.BufferGeometry {
  // Slender organic rose/spring petal silhouette (not a round circle!)
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.055);
  shape.bezierCurveTo(0.032, -0.04, 0.044, 0.015, 0.016, 0.058);
  shape.quadraticCurveTo(0, 0.068, -0.016, 0.058);
  shape.bezierCurveTo(-0.044, 0.015, -0.032, -0.04, 0, -0.055);

  const geo = new THREE.ShapeGeometry(shape, 10);
  const pos = geo.attributes['position'];
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Graceful curved cup along petal length & width
      const cup = x * x * 5.2 - y * y * 1.1;
      pos.setZ(i, cup);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

export function createSpringAtmosphere(profile: PerformanceProfile): SpringAtmosphereController {
  const group = new THREE.Group();
  group.name = 'ENV_SpringAtmosphere';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // 1. Clean astronomical spring-night moonlight lighting (pure PBR lighting, zero volumetric cone)
  const hemiLight = new THREE.HemisphereLight(0x465d88, 0x261b12, 0.52);
  group.add(hemiLight);

  // Soft overhead moonlight casting natural shadows onto the round walnut pedestal
  const moonTopSpot = new THREE.SpotLight(0xf0f2ff, 2.35, 12.5, 0.54, 0.95, 1.35);
  moonTopSpot.position.set(0.01, 3.8, 0.0);
  moonTopSpot.target.position.set(0.01, 0.0, 0.0);
  moonTopSpot.castShadow = true;
  moonTopSpot.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
  moonTopSpot.shadow.camera.near = 0.8;
  moonTopSpot.shadow.camera.far = 9.5;
  moonTopSpot.shadow.bias = -0.0005;
  group.add(moonTopSpot);
  group.add(moonTopSpot.target);

  // Subtle cool moonlight rim from upper-left & warm champagne rim from upper-right
  const moonRimLight = new THREE.DirectionalLight(0xcce0ff, 0.92);
  moonRimLight.position.set(-3.8, 3.8, 2.2);
  group.add(moonRimLight);

  const warmRimLight = new THREE.DirectionalLight(0xffe8c6, 0.88);
  warmRimLight.position.set(3.8, 2.4, 2.0);
  group.add(warmRimLight);

  // Gentle front fill so the crystal facets & plaque remain legible without harsh glare hotspots
  const goldFillLight = new THREE.DirectionalLight(0xf6f0e4, 0.56);
  goldFillLight.position.set(0.6, 1.8, 4.4);
  group.add(goldFillLight);

  // 2. 360-degree celestial sphere of twinkling spring-night stars & warm crystal stardust motes
  const glowTexture = createSoftGlowSpriteTexture();
  textures.push(glowTexture);

  const skyStarCount = profile.skyStarCount;
  const skyPositions = new Float32Array(skyStarCount * 3);
  const skyColors = new Float32Array(skyStarCount * 3);
  const starTintColors = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xeaf2ff),
    new THREE.Color(0xfff1d6),
    new THREE.Color(0xd2e2ff),
  ] as const;

  for (let i = 0; i < skyStarCount; i += 1) {
    const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 4.56) * 24634.6345;
    const s3 = Math.sin(i * 39.425 + 7.89) * 19283.4712;
    const rx = s1 - Math.floor(s1);
    const ry = s2 - Math.floor(s2);
    const rz = s3 - Math.floor(s3);

    // Full 360-degree dome surrounding both Scene 1 and wide Scene 2 camera orbits
    const theta = rx * Math.PI * 2;
    const elevation = -0.14 + Math.pow(ry, 0.85) * (Math.PI * 0.52);
    const radius = 22.0 + rz * 14.0;
    const cosElev = Math.cos(elevation);

    skyPositions[i * 3] = Math.cos(theta) * cosElev * radius;
    skyPositions[i * 3 + 1] = Math.sin(elevation) * radius + 2.0;
    skyPositions[i * 3 + 2] = Math.sin(theta) * cosElev * radius;

    const tint = starTintColors[i % starTintColors.length]!;
    const brightness = 0.45 + rz * 0.55;
    skyColors[i * 3] = tint.r * brightness;
    skyColors[i * 3 + 1] = tint.g * brightness;
    skyColors[i * 3 + 2] = tint.b * brightness;
  }

  const skyGeo = new THREE.BufferGeometry();
  skyGeo.setAttribute('position', new THREE.BufferAttribute(skyPositions, 3));
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  geometries.push(skyGeo);

  const skyMat = new THREE.PointsMaterial({
    size: 0.14,
    map: glowTexture,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  materials.push(skyMat);

  const skyStars = new THREE.Points(skyGeo, skyMat);
  skyStars.name = 'spring_sky_stars';
  group.add(skyStars);

  // Sparkling golden-pearl crystal stardust around the music box
  const dustCount = profile.crystalDustCount;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBaseX = new Float32Array(dustCount);
  const dustBaseZ = new Float32Array(dustCount);
  const dustSpeed = new Float32Array(dustCount);

  for (let i = 0; i < dustCount; i += 1) {
    const a = (i / dustCount) * Math.PI * 2 + i * 0.7;
    const radius = 0.55 + ((i * 19) % 100) / 36;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius * 0.68;
    const y = ((i * 31) % 100) / 30;

    dustBaseX[i] = x;
    dustBaseZ[i] = z;
    dustSpeed[i] = 0.075 + ((i * 13) % 10) * 0.011;

    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  geometries.push(dustGeo);

  const dustMat = new THREE.PointsMaterial({
    size: 0.075,
    map: glowTexture,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xf0f4ff,
  });
  materials.push(dustMat);

  const crystalDust = new THREE.Points(dustGeo, dustMat);
  crystalDust.name = 'crystal_stardust';
  group.add(crystalDust);

  // 3. Delicate slender white-blush spring flower petals (resting on dark wood + drifting softly)
  const petalGeo = createSpringPetalGeometry();
  geometries.push(petalGeo);

  const petalTex = createPetalColorTexture();
  textures.push(petalTex);

  const petalMat = new THREE.MeshStandardMaterial({
    map: petalTex,
    color: 0xf9ecf1,
    emissive: 0x261a20,
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.04,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  materials.push(petalMat);

  // Resting petals arranged neatly on the flat circular walnut display deck (r in [1.22..1.46],
  // outside the 4 box feet and comfortably inside the raised outer wooden lip at r = 1.62)
  const restingPetals: readonly [number, number, number, number][] = [
    [-1.22, 0.58, 0.45, 0.92],
    [-0.96, 0.96, 1.95, 0.82],
    [-1.38, -0.18, 2.75, 0.88],
    [1.22, 0.62, 0.85, 0.86],
    [1.38, -0.32, 2.35, 0.88],
    [0.94, -0.96, 1.35, 0.78],
    [-0.96, -0.94, 2.85, 0.8],
    [0.42, 1.24, 0.22, 0.78],
    [-0.48, 1.2, 2.12, 0.8],
  ];

  const driftingCount = profile.driftingPetalCount;
  const totalPetals = restingPetals.length + driftingCount;
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, totalPetals);
  petalMesh.name = 'spring_white_petals';
  petalMesh.castShadow = false;
  petalMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();

  restingPetals.forEach(([x, z, rotY, scale], idx) => {
    dummy.position.set(x, 0.01, z);
    dummy.rotation.set(-Math.PI / 2 + 0.12, rotY, 0.08);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(idx, dummy.matrix);
  });

  const driftingStates: DriftingPetalState[] = [];
  for (let i = 0; i < driftingCount; i += 1) {
    const spread = (i / Math.max(1, driftingCount - 1) - 0.5) * 4.6;
    const state: DriftingPetalState = {
      baseX: spread + Math.sin(i * 2.1) * 0.4,
      baseY: 0.65 + ((i * 37) % 100) / 38,
      baseZ: -0.9 + ((i * 23) % 100) / 52,
      speedY: 0.048 + (i % 4) * 0.012,
      swayAmp: 0.16 + (i % 3) * 0.07,
      phase: i * 1.24,
      rotSpeedX: 0.24 + (i % 3) * 0.1,
      rotSpeedY: 0.32 + (i % 4) * 0.09,
      scale: 0.72 + (i % 3) * 0.14,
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
  let celebrationBoost = 0;

  return {
    group,
    setCelebrationBoost(level: number): void {
      celebrationBoost = THREE.MathUtils.clamp(level, 0, 1);
      dustMat.opacity = THREE.MathUtils.lerp(0.82, 0.98, celebrationBoost);
      dustMat.size = THREE.MathUtils.lerp(0.075, 0.092, celebrationBoost);
    },
    setReducedMotion(enabled: boolean): void {
      reducedMotion = enabled;
    },
    update(deltaSeconds: number, elapsedSeconds: number): void {
      if (reducedMotion) {
        return;
      }

      const speedMul = 1 + celebrationBoost * 0.65;
      const posAttr = dustGeo.attributes['position'];
      if (posAttr) {
        for (let i = 0; i < dustCount; i += 1) {
          const speed = (dustSpeed[i] ?? 0.09) * speedMul;
          const bx = dustBaseX[i] ?? 0;
          const bz = dustBaseZ[i] ?? 0;
          let y = posAttr.getY(i) + speed * deltaSeconds;
          if (y > 4.2) {
            y = 0.08;
          }
          const x = bx + Math.sin(elapsedSeconds * 0.65 + i) * 0.08;
          const z = bz + Math.cos(elapsedSeconds * 0.5 + i) * 0.06;
          posAttr.setXYZ(i, x, y, z);
        }
        posAttr.needsUpdate = true;
      }

      for (let i = 0; i < driftingStates.length; i += 1) {
        const st = driftingStates[i];
        if (!st) {
          continue;
        }
        const yCycle = ((((st.baseY - elapsedSeconds * st.speedY) % 3.1) + 3.1) % 3.1) + 0.3;
        const x = st.baseX + Math.sin(elapsedSeconds * 0.52 + st.phase) * st.swayAmp;
        const z = st.baseZ + Math.cos(elapsedSeconds * 0.4 + st.phase) * (st.swayAmp * 0.55);

        dummy.position.set(x, yCycle, z);
        dummy.rotation.set(
          st.phase + elapsedSeconds * st.rotSpeedX,
          st.phase * 0.7 + elapsedSeconds * st.rotSpeedY,
          Math.sin(elapsedSeconds * 0.55 + st.phase) * 0.35,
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
