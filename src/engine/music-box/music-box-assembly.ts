import * as THREE from 'three';
import type { LoadedMusicBoxAssets } from '../assets';
import {
  createDiamondCrystalWalls,
  type DiamondCrystalWallsController,
} from './diamond-crystal-walls';
import { createPlaqueTextures } from './plaque-texture';

// Native open angle & world coordinates measured from Crystal_Rose_Music_Box_Texture.glb
const NATIVE_LID_OPEN_RAD = (81.8 * Math.PI) / 180;
const MAX_LID_OPEN_RAD = (95 * Math.PI) / 180;
const LID_FIT_SCALE_X = 0.986;
const LID_FIT_SCALE_Y = 1.148;
const ROSE_CLOSED_Y = 0.62;
const ROSE_OPEN_Y = 0.9734;

const PLAQUE_WORLD_CENTER = new THREE.Vector3(0.01, 0.594, 0.674);
const PLAQUE_HEX_WIDTH = 0.56;
const PLAQUE_HEX_HEIGHT = 0.205;
const PLAQUE_HEX_TIP_INSET = 0.072;
const PLAQUE_BORDER_THICKNESS = 0.013;

function createHexPlaqueShape(width: number, height: number, tipInset: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw + tipInset, hh);
  shape.lineTo(hw - tipInset, hh);
  shape.lineTo(hw, 0);
  shape.lineTo(hw - tipInset, -hh);
  shape.lineTo(-hw + tipInset, -hh);
  shape.closePath();
  return shape;
}

function createNormalizedHexFaceGeometry(
  width: number,
  height: number,
  tipInset: number,
): THREE.BufferGeometry {
  const geo = new THREE.ShapeGeometry(createHexPlaqueShape(width, height, tipInset));
  const pos = geo.attributes['position'];
  if (pos) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i += 1) {
      uvs[i * 2] = pos.getX(i) / width + 0.5;
      uvs[i * 2 + 1] = pos.getY(i) / height + 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  return geo;
}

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

// Unified Champagne-Silver ("vàng bạc") metal color shared across Meshy rims, feet, key,
// corner columns, sill decks, rounded lid frame, and the hexagonal 14 · 03 plaque bezel
const CHAMPAGNE_SILVER_HEX = 0xc9c2b2;

/**
 * Remaps Meshy's aged bronze baseColor texture into luminous satin Champagne-Silver ("vàng bạc")
 * while preserving 100% of the sculpted baroque scroll crevice shading and ambient occlusion.
 */
function createChampagneSilverAlbedoTexture(sourceMap: THREE.Texture): THREE.CanvasTexture | null {
  const image = sourceMap.image as CanvasImageSource | undefined;
  if (!image) {
    return null;
  }

  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  try {
    ctx.drawImage(image, 0, 0, size, size);
    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;

    // Target Champagne-Silver ("vàng bạc") highlight tint RGB (222, 215, 198) -> midtone #c9c2b2
    const targetR = 222;
    const targetG = 215;
    const targetB = 198;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      // Extract pure luminance to remove muddy copper/brown bronze tint while preserving scroll AO
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // Lift dark bronze midtones into bright satin champagne-silver while keeping deep crevices crisp
      const lifted = Math.min(1, Math.pow(lum, 0.52) * 1.12);
      data[i] = Math.round(lifted * targetR);
      data[i + 1] = Math.round(lifted * targetG);
      data[i + 2] = Math.round(lifted * targetB);
    }

    ctx.putImageData(imgData, 0, 0);
  } catch {
    return null;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = sourceMap.flipY;
  tex.wrapS = sourceMap.wrapS;
  tex.wrapT = sourceMap.wrapT;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createPearlGlowHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(248, 251, 255, 0.72)');
    grad.addColorStop(0.32, 'rgba(228, 238, 255, 0.3)');
    grad.addColorStop(0.7, 'rgba(208, 224, 255, 0.08)');
    grad.addColorStop(1, 'rgba(208, 224, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMusicBoxAssembly(assets: LoadedMusicBoxAssets): MusicBoxAssembly {
  const root = new THREE.Group();
  root.name = 'musicbox_root';

  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];
  const roseEmissiveMaterials: THREE.MeshStandardMaterial[] = [];

  // 1. Mount pre-textured Meshy 4-joint GLB intact (baroque rims, 4 feet, corner columns,
  //    front plaque bezel, inner pedestal, matched lid, sculpted rose & ornate key)
  const splitScene = assets.splitScene;
  splitScene.name = 'musicbox_textured_scene';

  const lidNode = splitScene.getObjectByName('musicbox_lid') ?? null;
  const roseNode = splitScene.getObjectByName('crystal_rose') ?? null;
  const keyNode = splitScene.getObjectByName('windup_key') ?? null;

  let unifiedScrollMetalMat: THREE.MeshStandardMaterial | null = null;

  splitScene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return;
    }

    const isRoseMesh =
      object === roseNode || (roseNode !== null && roseNode.getObjectById(object.id) !== undefined);

    object.castShadow = true;
    object.receiveShadow = true;

    const sourceMat = Array.isArray(object.material) ? object.material[0] : object.material;
    if (sourceMat instanceof THREE.MeshStandardMaterial) {
      if (isRoseMesh) {
        // Pure transparent blown-crystal glass (zero metallic silver look, real glass refraction
        // & subtle Fresnel iridescence, gentle inner pearl glow without blowing out petal detail!)
        const roseGlassMat = new THREE.MeshPhysicalMaterial({
          name: 'crystal_rose_clear_glass',
          color: new THREE.Color(0xe6f0fc),
          normalMap: sourceMat.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          metalness: 0.0,
          roughness: 0.09,
          transmission: 0.72,
          ior: 1.54,
          thickness: 0.42,
          attenuationColor: new THREE.Color(0xc2d8f5),
          attenuationDistance: 0.9,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          iridescence: 0.32,
          iridescenceIOR: 1.42,
          reflectivity: 0.95,
          envMapIntensity: 1.25,
          transparent: true,
          opacity: 0.86,
          emissive: new THREE.Color(0x9ec0f2),
          emissiveIntensity: 0.04,
          side: THREE.DoubleSide,
        });
        object.material = roseGlassMat;
        ownedMaterials.push(roseGlassMat);
        roseEmissiveMaterials.push(roseGlassMat);
      } else {
        if (!unifiedScrollMetalMat) {
          const metalMat = sourceMat.clone();
          metalMat.name = 'unified_champagne_silver_scrolls';
          const remappedTex = metalMat.map
            ? createChampagneSilverAlbedoTexture(metalMat.map)
            : null;
          if (remappedTex) {
            metalMat.map = remappedTex;
            ownedTextures.push(remappedTex);
            metalMat.color.setHex(0xffffff);
          } else {
            metalMat.color.setHex(CHAMPAGNE_SILVER_HEX);
          }
          metalMat.metalness = 0.92;
          metalMat.roughness = 0.78;
          metalMat.envMapIntensity = 1.44;
          metalMat.needsUpdate = true;
          unifiedScrollMetalMat = metalMat;
          ownedMaterials.push(metalMat);
        }
        object.material = unifiedScrollMetalMat;
      }
    }
  });
  root.add(splitScene);

  // Measure normalized base bounding box
  const baseNode = splitScene.getObjectByName('musicbox_base') ?? splitScene;
  baseNode.updateMatrixWorld(true);
  const baseSize = new THREE.Box3().setFromObject(baseNode).getSize(new THREE.Vector3());

  // 2. Mount unified 3D pointed-diamond crystal walls (4 base sides + 4 turned corner columns)
  //    AND attach the matched 3D pointed-diamond crystal lid dome + Meshy's ornate lid rim onto one rigid hinge pivot!
  const diamondWalls: DiamondCrystalWallsController = createDiamondCrystalWalls();
  root.add(diamondWalls.baseGroup);

  const lidPivotGroup = new THREE.Group();
  lidPivotGroup.name = 'musicbox_lid_hinge_pivot';
  if (lidNode) {
    lidPivotGroup.position.copy(lidNode.position);
    lidNode.position.set(0, 0, 0);
    lidNode.scale.set(LID_FIT_SCALE_X, LID_FIT_SCALE_Y, 1);
    lidNode.rotation.x = NATIVE_LID_OPEN_RAD;
    lidPivotGroup.add(lidNode);
  } else {
    lidPivotGroup.position.set(0, 0.9612, -0.7398);
  }
  lidPivotGroup.add(diamondWalls.lidDomeGroup);
  root.add(lidPivotGroup);

  // 3. Sleek low-profile hexagonal "14 · 03" plaque with slim Champagne-Silver border & luminous
  //    backlit pearl-champagne numerals (using a dedicated emissiveMap for true soft glow)
  const plaqueTextures = createPlaqueTextures();
  ownedTextures.push(plaqueTextures.map, plaqueTextures.emissiveMap);

  const plaqueBezelMat = new THREE.MeshStandardMaterial({
    color: CHAMPAGNE_SILVER_HEX,
    metalness: 0.78,
    roughness: 0.3,
    envMapIntensity: 1.44,
  });
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTextures.map,
    emissive: new THREE.Color(0xfff1cc),
    emissiveMap: plaqueTextures.emissiveMap,
    emissiveIntensity: 0.92,
    metalness: 0.52,
    roughness: 0.38,
    envMapIntensity: 0.9,
  });
  ownedMaterials.push(plaqueBezelMat, plaqueMat);

  const outerHexShape = createHexPlaqueShape(
    PLAQUE_HEX_WIDTH + PLAQUE_BORDER_THICKNESS * 2,
    PLAQUE_HEX_HEIGHT + PLAQUE_BORDER_THICKNESS * 2,
    PLAQUE_HEX_TIP_INSET + PLAQUE_BORDER_THICKNESS * 0.65,
  );
  const plaqueBezelGeo = new THREE.ExtrudeGeometry(outerHexShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  const plaqueFaceGeo = createNormalizedHexFaceGeometry(
    PLAQUE_HEX_WIDTH,
    PLAQUE_HEX_HEIGHT,
    PLAQUE_HEX_TIP_INSET,
  );
  ownedGeometries.push(plaqueBezelGeo, plaqueFaceGeo);

  const plaqueBezel = new THREE.Mesh(plaqueBezelGeo, plaqueBezelMat);
  plaqueBezel.name = 'musicbox_plaque_hex_bezel';
  plaqueBezel.position.set(
    PLAQUE_WORLD_CENTER.x,
    PLAQUE_WORLD_CENTER.y,
    PLAQUE_WORLD_CENTER.z - 0.024,
  );
  plaqueBezel.castShadow = true;
  plaqueBezel.receiveShadow = true;

  const plaqueMesh = new THREE.Mesh(plaqueFaceGeo, plaqueMat);
  plaqueMesh.name = 'musicbox_plaque_14_03';
  plaqueMesh.position.set(
    PLAQUE_WORLD_CENTER.x,
    PLAQUE_WORLD_CENTER.y,
    PLAQUE_WORLD_CENTER.z + 0.003,
  );
  root.add(plaqueBezel, plaqueMesh);

  // 4. Delicate inner pearl-crystal rose gleam (soft jewel glow without blowing out petals or pedestal)
  const haloTexture = createPearlGlowHaloTexture();
  ownedTextures.push(haloTexture);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTexture,
    color: 0xeaf2ff,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(haloMat);

  const roseHalo = new THREE.Sprite(haloMat);
  roseHalo.name = 'crystal_rose_halo';
  roseHalo.scale.set(0.46, 0.46, 1);

  const roseCoreLight = new THREE.PointLight(0xeef5ff, 0.8, 6.2, 1.75);
  roseCoreLight.name = 'crystal_rose_core_light';
  roseCoreLight.castShadow = true;
  roseCoreLight.shadow.mapSize.set(512, 512);
  roseCoreLight.shadow.bias = -0.0015;

  if (roseNode) {
    roseHalo.position.set(0, 0.34, 0.0);
    roseCoreLight.position.set(0.02, 0.42, 0.1);
    roseNode.add(roseHalo);
    roseNode.add(roseCoreLight);
  } else {
    roseHalo.position.set(0, ROSE_OPEN_Y + 0.34, 0.0);
    roseCoreLight.position.set(0.02, ROSE_OPEN_Y + 0.42, 0.1);
    root.add(roseHalo);
    root.add(roseCoreLight);
  }

  // Soft broad champagne-gold underglow centered symmetrically on the round walnut pedestal
  const tableGlowLight = new THREE.PointLight(0xf5dcab, 0.65, 6.2, 1.45);
  tableGlowLight.position.set(0.01, 0.44, 0.0);
  root.add(tableGlowLight);

  let roseSpinSpeed = 0;

  const applyLidAndRoseElevation = (radians: number): void => {
    const clampedRad = Math.max(0, radians);
    const openFactor = THREE.MathUtils.clamp(clampedRad / MAX_LID_OPEN_RAD, 0, 1);

    // Rigid hinge pivot swings BOTH Meshy's sculpted baroque scroll rim AND the 3D diamond crystal lid dome together!
    lidPivotGroup.rotation.x = -clampedRad;

    if (roseNode) {
      const smoothRise = openFactor * openFactor * (3 - 2 * openFactor);
      roseNode.position.y = THREE.MathUtils.lerp(ROSE_CLOSED_Y, ROSE_OPEN_Y, smoothRise);
    }
  };

  const applyRoseRadiance = (level: number): void => {
    const clamped = THREE.MathUtils.clamp(level, 0.4, 2.8);
    const t = (clamped - 0.4) / 2.4;

    roseCoreLight.intensity = THREE.MathUtils.lerp(0.55, 1.25, t);
    tableGlowLight.intensity = THREE.MathUtils.lerp(0.45, 1.05, t);
    haloMat.opacity = THREE.MathUtils.lerp(0.07, 0.16, t);
    haloMat.needsUpdate = true;

    const emissiveLevel = THREE.MathUtils.lerp(0.03, 0.09, t);
    for (const mat of roseEmissiveMaterials) {
      mat.emissiveIntensity = emissiveLevel;
    }

    plaqueMat.emissiveIntensity = THREE.MathUtils.lerp(0.84, 1.24, t);
    diamondWalls.setBacklightGlow(clamped);
  };

  applyLidAndRoseElevation(0);
  applyRoseRadiance(0.9);

  return {
    root,
    baseSize,
    setLidAngle(radians: number): void {
      applyLidAndRoseElevation(radians);
    },
    setKeyAngle(radians: number): void {
      if (keyNode) {
        keyNode.rotation.x = radians;
      }
    },
    setInnerGlow(intensity: number): void {
      applyRoseRadiance(intensity);
    },
    setRoseSpinSpeed(radiansPerSecond: number): void {
      roseSpinSpeed = radiansPerSecond;
    },
    update(deltaSeconds: number): void {
      if (roseSpinSpeed !== 0 && roseNode) {
        roseNode.rotation.y = (roseNode.rotation.y + roseSpinSpeed * deltaSeconds) % (Math.PI * 2);
      }
    },
    reset(): void {
      applyLidAndRoseElevation(0);
      if (keyNode) {
        keyNode.rotation.x = 0;
      }
      if (roseNode) {
        roseNode.rotation.y = 0;
      }
      roseSpinSpeed = 0;
      applyRoseRadiance(0.9);
    },
    dispose(): void {
      diamondWalls.dispose();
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
