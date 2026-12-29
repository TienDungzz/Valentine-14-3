import * as THREE from 'three';
import type { StarId, WindupStep } from '@/domain/messages';
import { createFacetedCrystalStarGeometry } from './crystal-star-geometry';
import { computeHeartStarLayout, type HeartStarNode } from './heart-layout';

export interface StarAscentSystemController {
  readonly group: THREE.Group;
  releaseWave(step: WindupStep, reducedMotion: boolean): void;
  setConstellationVisibility(progress: number): void;
  setCompactLayout(isCompact: boolean): void;
  setReducedMotion(enabled: boolean): void;
  update(deltaSeconds: number, elapsedSeconds: number): void;
  reset(): void;
  dispose(): void;
}

type StarFlightState = 'hidden' | 'ascending' | 'settled';

interface StarRuntime {
  readonly id: StarId;
  readonly order: number;
  readonly wave: WindupStep;
  readonly waveOrder: number;
  readonly root: THREE.Group;
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshPhysicalMaterial;
  readonly halo: THREE.Sprite;
  readonly haloMat: THREE.SpriteMaterial;
  readonly startPos: THREE.Vector3;
  readonly ctrl1: THREE.Vector3;
  readonly ctrl2: THREE.Vector3;
  readonly targetPos: THREE.Vector3;
  readonly currentPos: THREE.Vector3;
  readonly twinklePhase: number;
  state: StarFlightState;
  flightElapsed: number;
  flightDelay: number;
  flightDuration: number;
  trailAccumulator: number;
}

interface TrailParticle {
  active: boolean;
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
}

const MAX_TRAIL_PARTICLES = 180;
const BOX_EMITTER_ORIGIN = new THREE.Vector3(0.01, 0.92, 0.02);

function createStarHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    // Tight, subtle crystalline corona hugging the 5-point star without a hazy white fog ball
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(255, 253, 248, 0.72)');
    grad.addColorStop(0.28, 'rgba(220, 234, 255, 0.34)');
    grad.addColorStop(0.62, 'rgba(186, 212, 255, 0.08)');
    grad.addColorStop(1, 'rgba(186, 212, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTrailDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(255, 249, 232, 1)');
    grad.addColorStop(0.4, 'rgba(244, 220, 168, 0.65)');
    grad.addColorStop(1, 'rgba(210, 226, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function evaluateCubicBezier(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  t: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  out.set(
    uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
    uuu * p0.z + 3 * uu * t * p1.z + 3 * u * tt * p2.z + ttt * p3.z,
  );
  return out;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export function createStarAscentSystem(isCompact: boolean): StarAscentSystemController {
  const group = new THREE.Group();
  group.name = 'CONSTELLATION_14Stars';

  const sharedStarGeo = createFacetedCrystalStarGeometry(0.275, 0.132, 0.095);
  const haloTex = createStarHaloTexture();
  const trailTex = createTrailDotTexture();

  const initialLayout = computeHeartStarLayout(isCompact);
  const stars: StarRuntime[] = [];

  const configureFlightArc = (star: StarRuntime, node: HeartStarNode): void => {
    const [tx, ty, tz] = node.position;
    star.targetPos.set(tx, ty, tz);

    // Launch cleanly out of the glowing crystal rose mouth with slight staggered lateral spread
    const signX = tx === 0 ? (star.order % 2 === 0 ? 1 : -1) : Math.sign(tx);
    star.startPos.set(
      BOX_EMITTER_ORIGIN.x + signX * 0.08,
      BOX_EMITTER_ORIGIN.y + (star.wave === 1 ? -0.02 : 0.1),
      BOX_EMITTER_ORIGIN.z + (star.wave === 1 ? 0.14 : 0.02),
    );

    // Graceful swirling upward arc rising out of the box and blooming into the upper heart sky
    const swirlSpan = (Math.abs(tx) * 0.45 + 0.55) * signX;
    star.ctrl1.set(
      star.startPos.x + swirlSpan * 0.52,
      star.startPos.y + 1.45 + star.waveOrder * 0.22,
      star.startPos.z + (star.wave === 1 ? 0.55 : 0.32),
    );
    star.ctrl2.set(
      tx + swirlSpan * 0.18,
      THREE.MathUtils.lerp(star.startPos.y + 2.0, ty, 0.74),
      tz + 0.34,
    );
  };

  for (const node of initialLayout) {
    const root = new THREE.Group();
    root.name = `star_node_${node.id}`;
    root.visible = false;

    // Crisp faceted pearl-crystal star material with real light/shadow contrast across the 20 facets
    const material = new THREE.MeshPhysicalMaterial({
      name: `crystal_star_mat_${node.id}`,
      color: 0xe6eefc,
      emissive: new THREE.Color(0x9ab5df),
      emissiveIntensity: 0.36,
      metalness: 0.16,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
    });

    const mesh = new THREE.Mesh(sharedStarGeo, material);
    mesh.name = `crystal_star_mesh_${node.id}`;
    root.add(mesh);

    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xe8f2ff,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0, -0.06);
    halo.scale.set(0.74, 0.74, 1);
    root.add(halo);

    group.add(root);

    const runtime: StarRuntime = {
      id: node.id,
      order: node.order,
      wave: node.wave,
      waveOrder: node.waveOrder,
      root,
      mesh,
      material,
      halo,
      haloMat,
      startPos: new THREE.Vector3(),
      ctrl1: new THREE.Vector3(),
      ctrl2: new THREE.Vector3(),
      targetPos: new THREE.Vector3(),
      currentPos: new THREE.Vector3(),
      twinklePhase: node.order * 0.93,
      state: 'hidden',
      flightElapsed: 0,
      flightDelay: 0.18 + node.waveOrder * 0.18,
      flightDuration: 1.55 + (node.waveOrder % 3) * 0.14,
      trailAccumulator: 0,
    };

    configureFlightArc(runtime, node);
    runtime.currentPos.copy(runtime.startPos);
    root.position.copy(runtime.startPos);
    stars.push(runtime);
  }

  // Silvery constellation heart thread connecting the 14 stars in perimeter order (1 -> 2 -> ... -> 14 -> 1)
  const threadPositions = new Float32Array(14 * 3);
  const threadGeo = new THREE.BufferGeometry();
  threadGeo.setAttribute('position', new THREE.BufferAttribute(threadPositions, 3));
  const threadMat = new THREE.LineBasicMaterial({
    color: 0xd4def5,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const threadLoop = new THREE.LineLoop(threadGeo, threadMat);
  threadLoop.name = 'heart_constellation_thread';
  threadLoop.visible = false;
  group.add(threadLoop);

  const syncThreadGeometry = (): void => {
    const posAttr = threadGeo.attributes['position'] as THREE.BufferAttribute;
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i]!;
      posAttr.setXYZ(i, s.targetPos.x, s.targetPos.y, s.targetPos.z);
    }
    posAttr.needsUpdate = true;
  };
  syncThreadGeometry();

  // Dynamic sparkling stardust trail emitted behind rising stars
  const trailPositions = new Float32Array(MAX_TRAIL_PARTICLES * 3);
  const trailColors = new Float32Array(MAX_TRAIL_PARTICLES * 3);
  const trailPool: TrailParticle[] = [];
  for (let i = 0; i < MAX_TRAIL_PARTICLES; i += 1) {
    trailPositions[i * 3 + 1] = -999;
    trailPool.push({ active: false, age: 0, life: 0.7, vx: 0, vy: 0, vz: 0 });
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));

  const trailMat = new THREE.PointsMaterial({
    size: 0.13,
    map: trailTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.name = 'star_ascent_trails';
  trailPoints.frustumCulled = false;
  group.add(trailPoints);

  let trailCursor = 0;
  let reducedMotion = false;
  let targetThreadOpacity = 0;

  const spawnTrailMote = (origin: THREE.Vector3, warmTint: boolean): void => {
    const idx = trailCursor;
    trailCursor = (trailCursor + 1) % MAX_TRAIL_PARTICLES;
    const p = trailPool[idx]!;
    p.active = true;
    p.age = 0;
    p.life = 0.65 + (idx % 5) * 0.12;
    const angle = idx * 2.39996;
    p.vx = Math.cos(angle) * 0.08;
    p.vy = -0.06 - (idx % 3) * 0.03;
    p.vz = Math.sin(angle) * 0.08;

    const posAttr = trailGeo.attributes['position'] as THREE.BufferAttribute;
    const colAttr = trailGeo.attributes['color'] as THREE.BufferAttribute;
    posAttr.setXYZ(idx, origin.x, origin.y, origin.z);
    if (warmTint) {
      colAttr.setXYZ(idx, 1.0, 0.91, 0.72);
    } else {
      colAttr.setXYZ(idx, 0.92, 0.96, 1.0);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  };

  const clearTrails = (): void => {
    const posAttr = trailGeo.attributes['position'] as THREE.BufferAttribute;
    const colAttr = trailGeo.attributes['color'] as THREE.BufferAttribute;
    for (let i = 0; i < MAX_TRAIL_PARTICLES; i += 1) {
      trailPool[i]!.active = false;
      posAttr.setXYZ(i, 0, -999, 0);
      colAttr.setXYZ(i, 0, 0, 0);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  };

  const settleStarImmediately = (star: StarRuntime): void => {
    star.state = 'settled';
    star.currentPos.copy(star.targetPos);
    star.root.position.copy(star.targetPos);
    star.root.scale.setScalar(1);
    star.mesh.rotation.set(0, 0, 0);
    star.root.visible = true;
    star.haloMat.opacity = 0.32;
  };

  return {
    group,

    releaseWave(step: WindupStep, useReducedMotion: boolean): void {
      for (const star of stars) {
        if (star.wave !== step || star.state !== 'hidden') {
          continue;
        }
        if (useReducedMotion || reducedMotion) {
          settleStarImmediately(star);
        } else {
          star.state = 'ascending';
          star.flightElapsed = 0;
          star.trailAccumulator = 0;
          star.currentPos.copy(star.startPos);
          star.root.position.copy(star.startPos);
          star.root.scale.setScalar(0.01);
          star.root.visible = true;
        }
      }
    },

    setConstellationVisibility(progress: number): void {
      const clamped = THREE.MathUtils.clamp(progress, 0, 1);
      targetThreadOpacity = clamped * 0.26;
      threadLoop.visible = targetThreadOpacity > 0.005;
      if (reducedMotion) {
        threadMat.opacity = targetThreadOpacity;
      }
    },

    setCompactLayout(compact: boolean): void {
      const layout = computeHeartStarLayout(compact);
      for (let i = 0; i < stars.length; i += 1) {
        const star = stars[i]!;
        const node = layout[i]!;
        configureFlightArc(star, node);
        if (star.state === 'settled') {
          star.currentPos.copy(star.targetPos);
          star.root.position.copy(star.targetPos);
        }
      }
      syncThreadGeometry();
    },

    setReducedMotion(enabled: boolean): void {
      reducedMotion = enabled;
      if (enabled) {
        clearTrails();
        for (const star of stars) {
          if (star.state === 'ascending') {
            settleStarImmediately(star);
          }
        }
        threadMat.opacity = targetThreadOpacity;
      }
    },

    update(deltaSeconds: number, elapsedSeconds: number): void {
      // Smoothly fade constellation threads
      if (threadLoop.visible) {
        const alphaLerp = reducedMotion ? 1 : 1 - Math.exp(-3.5 * deltaSeconds);
        threadMat.opacity = THREE.MathUtils.lerp(threadMat.opacity, targetThreadOpacity, alphaLerp);
        if (threadMat.opacity < 0.004 && targetThreadOpacity <= 0.004) {
          threadLoop.visible = false;
        }
      }

      // Advance ascending stars & twinkle settled stars
      for (const star of stars) {
        if (star.state === 'hidden') {
          continue;
        }

        if (star.state === 'ascending') {
          star.flightElapsed += deltaSeconds;
          if (star.flightElapsed < star.flightDelay) {
            continue;
          }

          const rawT = Math.min(1, (star.flightElapsed - star.flightDelay) / star.flightDuration);
          const easedT = easeOutQuart(rawT);
          evaluateCubicBezier(
            star.startPos,
            star.ctrl1,
            star.ctrl2,
            star.targetPos,
            easedT,
            star.currentPos,
          );
          star.root.position.copy(star.currentPos);

          // Emerge small out of the box mouth and bloom to full crystal star scale in the upper sky
          const emergeScale = THREE.MathUtils.lerp(0.2, 1.0, Math.min(1, rawT * 1.65));
          star.root.scale.setScalar(emergeScale);
          // Graceful face-forward shimmer tilt (never turns 90-deg edge-on into a thin sliver!)
          star.mesh.rotation.set(
            Math.sin(rawT * Math.PI) * 0.2,
            Math.sin(rawT * Math.PI * 2) * 0.34,
            Math.sin(rawT * Math.PI) * 0.25,
          );
          star.haloMat.opacity = 0.24 + Math.sin(rawT * Math.PI) * 0.26;

          // Emit sparkling stardust trail motes while rising
          star.trailAccumulator += deltaSeconds;
          if (star.trailAccumulator >= 0.032) {
            star.trailAccumulator = 0;
            spawnTrailMote(star.currentPos, star.wave === 3);
          }

          if (rawT >= 1) {
            star.state = 'settled';
            star.currentPos.copy(star.targetPos);
            star.root.position.copy(star.targetPos);
            star.root.scale.setScalar(1);
            star.mesh.rotation.set(0, 0, 0);
          }
          continue;
        }

        // Settled star: always displays its full 5-pointed faceted face with delicate ±14° jewel
        // shimmer tilt (never turns sideways edge-on!) and soft celestial breathing twinkle
        if (reducedMotion) {
          star.root.position.copy(star.targetPos);
          star.root.scale.setScalar(1);
          star.mesh.rotation.set(0, 0, 0);
          star.material.emissiveIntensity = 0.36;
          star.haloMat.opacity = 0.32;
        } else {
          const pulse = Math.sin(elapsedSeconds * 1.8 + star.twinklePhase);
          star.root.position.set(
            star.targetPos.x,
            star.targetPos.y + pulse * 0.036,
            star.targetPos.z,
          );
          star.mesh.rotation.set(
            Math.cos(elapsedSeconds * 0.85 + star.twinklePhase) * 0.12,
            Math.sin(elapsedSeconds * 1.05 + star.twinklePhase) * 0.24,
            Math.sin(elapsedSeconds * 0.65 + star.twinklePhase) * 0.06,
          );
          star.root.scale.setScalar(0.96 + pulse * 0.06);
          star.material.emissiveIntensity = 0.32 + pulse * 0.12;
          star.haloMat.opacity = 0.28 + pulse * 0.1;
        }
      }

      // Advance stardust trail motes
      const posAttr = trailGeo.attributes['position'] as THREE.BufferAttribute;
      const colAttr = trailGeo.attributes['color'] as THREE.BufferAttribute;
      let trailsDirty = false;
      for (let i = 0; i < MAX_TRAIL_PARTICLES; i += 1) {
        const p = trailPool[i]!;
        if (!p.active) {
          continue;
        }
        p.age += deltaSeconds;
        trailsDirty = true;
        if (p.age >= p.life) {
          p.active = false;
          posAttr.setXYZ(i, 0, -999, 0);
          colAttr.setXYZ(i, 0, 0, 0);
        } else {
          const fade = 1 - p.age / p.life;
          const x = posAttr.getX(i) + p.vx * deltaSeconds;
          const y = posAttr.getY(i) + p.vy * deltaSeconds;
          const z = posAttr.getZ(i) + p.vz * deltaSeconds;
          posAttr.setXYZ(i, x, y, z);
          colAttr.setXYZ(i, fade, fade * 0.94, fade * 0.86);
        }
      }
      if (trailsDirty) {
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }
    },

    reset(): void {
      clearTrails();
      targetThreadOpacity = 0;
      threadMat.opacity = 0;
      threadLoop.visible = false;

      for (const star of stars) {
        star.state = 'hidden';
        star.flightElapsed = 0;
        star.trailAccumulator = 0;
        star.currentPos.copy(star.startPos);
        star.root.position.copy(star.startPos);
        star.root.scale.setScalar(0.01);
        star.root.visible = false;
      }
    },

    dispose(): void {
      sharedStarGeo.dispose();
      haloTex.dispose();
      trailTex.dispose();
      threadGeo.dispose();
      threadMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      for (const star of stars) {
        star.material.dispose();
        star.haloMat.dispose();
      }
    },
  };
}
