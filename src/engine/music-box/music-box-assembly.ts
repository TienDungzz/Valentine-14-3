import * as THREE from 'three';
import type { LoadedMusicBoxAssets } from '../assets';
import { createCrystalLid, type CrystalLidController } from './crystal-lid';
import { createPlaqueTexture } from './plaque-texture';

const TARGET_BASE_WIDTH = 1.8;
const TARGET_ROSE_HEIGHT = 0.88;
const TARGET_KEY_LENGTH = 0.62;

export interface MusicBoxAssembly {
  readonly root: THREE.Group;
  readonly baseSize: THREE.Vector3;
  setLidAngle(radians: number): void;
  setKeyAngle(radians: number): void;
  setInnerGlow(intensity: number): void;
  setRoseSpinSpeed(radiansPerSecond: number): void;
  update(deltaSeconds: number): void;
  reset(): void;
  dispose(): void;
}

function normalizeModel(
  model: THREE.Group,
  targetSize: number,
  axis: 'x' | 'y' | 'z',
  originMode: 'bottom' | 'center',
): THREE.Vector3 {
  const initialBox = new THREE.Box3().setFromObject(model);
  const initialSize = initialBox.getSize(new THREE.Vector3());
  const sourceSpan = Math.max(initialSize[axis], 0.0001);
  const scaleFactor = targetSize / sourceSpan;

  model.scale.multiplyScalar(scaleFactor);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = scaledBox.getCenter(new THREE.Vector3());
  const scaledSize = scaledBox.getSize(new THREE.Vector3());

  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= originMode === 'bottom' ? scaledBox.min.y : center.y;
  model.updateMatrixWorld(true);

  return scaledSize;
}

function enhanceMeshyMaterials(
  model: THREE.Group,
  options: { envMapIntensity: number; roughnessScale: number; castShadow: boolean },
): void {
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return;
    }
    object.castShadow = options.castShadow;
    object.receiveShadow = true;

    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const mat of materials) {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.envMapIntensity = options.envMapIntensity;
        mat.roughness = THREE.MathUtils.clamp(mat.roughness * options.roughnessScale, 0.12, 0.92);
        mat.needsUpdate = true;
      }
    }
  });
}

export function createMusicBoxAssembly(assets: LoadedMusicBoxAssets): MusicBoxAssembly {
  const root = new THREE.Group();
  root.name = 'musicbox_root';

  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  // 1. Base box normalized so its 4 scrolled feet sit flush at y = 0
  const baseGroup = assets.base;
  baseGroup.name = 'musicbox_base';
  const baseSize = normalizeModel(baseGroup, TARGET_BASE_WIDTH, 'x', 'bottom');
  enhanceMeshyMaterials(baseGroup, {
    envMapIntensity: 1.35,
    roughnessScale: 0.85,
    castShadow: true,
  });
  root.add(baseGroup);

  // 2. Engraved "14 · 03" metallic plaque mounted flush on front face of the base
  const plaqueTexture = createPlaqueTexture();
  ownedTextures.push(plaqueTexture);

  const plaqueWidth = baseSize.x * 0.255;
  const plaqueHeight = baseSize.y * 0.285;
  const plaqueGeo = new THREE.BoxGeometry(plaqueWidth, plaqueHeight, 0.014);
  ownedGeometries.push(plaqueGeo);

  const plaqueSideMat = new THREE.MeshStandardMaterial({
    color: 0xc2ae84,
    metalness: 0.86,
    roughness: 0.3,
  });
  const plaqueFrontMat = new THREE.MeshStandardMaterial({
    map: plaqueTexture,
    metalness: 0.72,
    roughness: 0.32,
    envMapIntensity: 1.2,
  });
  ownedMaterials.push(plaqueSideMat, plaqueFrontMat);

  const plaqueMesh = new THREE.Mesh(plaqueGeo, [
    plaqueSideMat,
    plaqueSideMat,
    plaqueSideMat,
    plaqueSideMat,
    plaqueFrontMat,
    plaqueSideMat,
  ]);
  plaqueMesh.name = 'musicbox_plaque_14_03';
  plaqueMesh.position.set(0, baseSize.y * 0.56, baseSize.z * 0.5 + 0.002);
  root.add(plaqueMesh);

  // 3. Crystal rose centerpiece inside hollow base floor, dead-centered on rosePivot
  const rosePivot = new THREE.Group();
  rosePivot.name = 'centerpiece_pivot';
  const roseGroup = assets.rose;
  roseGroup.name = 'crystal_rose';
  normalizeModel(roseGroup, TARGET_ROSE_HEIGHT, 'y', 'bottom');
  enhanceMeshyMaterials(roseGroup, {
    envMapIntensity: 1.55,
    roughnessScale: 0.72,
    castShadow: true,
  });
  rosePivot.add(roseGroup);
  rosePivot.position.set(0, baseSize.y * 0.26, 0);
  root.add(rosePivot);

  // 4. Wind-up key aligned on right side wall so rotation.x spins cleanly on axis
  const keyPivot = new THREE.Group();
  keyPivot.name = 'windup_key_pivot';
  const keyGroup = assets.key;
  keyGroup.name = 'windup_key';
  const keySize = normalizeModel(keyGroup, TARGET_KEY_LENGTH, 'x', 'center');
  enhanceMeshyMaterials(keyGroup, {
    envMapIntensity: 1.4,
    roughnessScale: 0.8,
    castShadow: true,
  });
  keyPivot.add(keyGroup);
  keyPivot.position.set(baseSize.x * 0.5 + keySize.x * 0.32, baseSize.y * 0.52, 0);
  root.add(keyPivot);

  // 5. Beveled translucent crystal hinged lid sized dynamically to match the base mouth
  const lid: CrystalLidController = createCrystalLid({
    width: baseSize.x * 0.96,
    depth: baseSize.z * 0.94,
    height: baseSize.y * 0.44,
  });
  lid.pivot.position.set(0, baseSize.y - 0.02, -baseSize.z * 0.47);
  root.add(lid.pivot);

  // 6. Warm champagne interior glow light illuminating the rose & reflecting on the wood table
  const innerGlowLight = new THREE.PointLight(0xffdfa3, 0.35, 5.2, 1.7);
  innerGlowLight.position.set(0, baseSize.y * 0.82, 0.05);
  root.add(innerGlowLight);

  let roseSpinSpeed = 0;

  return {
    root,
    baseSize,
    setLidAngle(radians: number): void {
      lid.setOpenAngle(radians);
    },
    setKeyAngle(radians: number): void {
      keyPivot.rotation.x = radians;
    },
    setInnerGlow(intensity: number): void {
      innerGlowLight.intensity = Math.max(0, intensity);
    },
    setRoseSpinSpeed(radiansPerSecond: number): void {
      roseSpinSpeed = radiansPerSecond;
    },
    update(deltaSeconds: number): void {
      if (roseSpinSpeed !== 0) {
        rosePivot.rotation.y =
          (rosePivot.rotation.y + roseSpinSpeed * deltaSeconds) % (Math.PI * 2);
      }
    },
    reset(): void {
      lid.setOpenAngle(0);
      keyPivot.rotation.x = 0;
      rosePivot.rotation.y = 0;
      roseSpinSpeed = 0;
      innerGlowLight.intensity = 0.35;
    },
    dispose(): void {
      lid.dispose();
      for (const geo of ownedGeometries) {
        geo.dispose();
      }
      for (const mat of ownedMaterials) {
        mat.dispose();
      }
      for (const tex of ownedTextures) {
        tex.dispose();
      }
    },
  };
}
