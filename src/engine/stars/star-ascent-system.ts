import * as THREE from 'three';
import type { StarId, WindupStep } from '@/domain/messages';
import type { ProjectedStarPoint } from '../types';
import { createFacetedCrystalStarGeometry } from './crystal-star-geometry';
import { computeHeartStarLayout, type HeartStarNode } from './heart-layout';

export interface StarAscentSystemController {
  readonly group: THREE.Group;
  releaseWave(step: WindupStep, reducedMotion: boolean): void;
  setConstellationVisibility(progress: number): void;
  syncOpenedStars(openedStarIds: ReadonlySet<StarId>, finaleUnlocked: boolean): void;
  setHighlightedStar(starId: StarId | null): void;
  projectStars(
    camera: THREE.Camera,
    viewportWidth: number,
    viewportHeight: number,
  ): ProjectedStarPoint[];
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
  opened: boolean;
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

// Pearl-white (unopened) vs warm Champagne-Gold (opened) star visual tokens matching Mockup 3 & 4
const UNOPENED_COLOR = new THREE.Color(0xe6eefc);
const UNOPENED_EMISSIVE = new THREE.Color(0x9ab5df);
const UNOPENED_HALO = new THREE.Color(0xe8f2ff);

const OPENED_COLOR = new THREE.Color(0xffe9b5);
const OPENED_EMISSIVE = new THREE.Color(0xf4c868);
const OPENED_HALO = new THREE.Color(0xffe19c);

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

    const signX = tx === 0 ? (star.order % 2 === 0 ? 1 : -1) : Math.sign(tx);
    star.startPos.set(
      BOX_EMITTER_ORIGIN.x + signX * 0.08,
      BOX_EMITTER_ORIGIN.y + (star.wave === 1 ? -0.02 : 0.1),
      BOX_EMITTER_ORIGIN.z + (star.wave === 1 ? 0.14 : 0.02),
    );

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

    const material = new THREE.MeshPhysicalMaterial({
      name: `crystal_star_mat_${node.id}`,
      color: UNOPENED_COLOR.clone(),
      emissive: UNOPENED_EMISSIVE.clone(),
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
      color: UNOPENED_HALO.clone(),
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
      opened: false,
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

  // 1. Silky-smooth curved constellation heart threads (2 mirror-symmetric Catmull-Rom splines
  //    meeting cleanly at star-01 top dip and star-08 bottom tip — organic curved lobes, zero sharp polygon bends!)
  const SUBSEGS_PER_SPAN = 14;
  const TOTAL_SPANS = 14;
  const TOTAL_CURVE_SEGMENTS = TOTAL_SPANS * SUBSEGS_PER_SPAN;

  // Stores the exact sampled curved points for each of the 14 perimeter spans [i -> (i+1)%14]
  const spanCurves: THREE.Vector3[][] = Array.from({ length: TOTAL_SPANS }, () => []);

  const threadPositions = new Float32Array(TOTAL_CURVE_SEGMENTS * 2 * 3);
  const threadGeo = new THREE.BufferGeometry();
  threadGeo.setAttribute('position', new THREE.BufferAttribute(threadPositions, 3));
  const threadMat = new THREE.LineBasicMaterial({
    color: 0xd4def5,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const threadLoop = new THREE.LineSegments(threadGeo, threadMat);
  threadLoop.name = 'heart_constellation_thread';
  threadLoop.visible = false;
  group.add(threadLoop);

  // 2. Warm champagne-gold curved segments lighting up smoothly between adjacent opened stars (and full heart at 14/14!)
  const goldSegPositions = new Float32Array(TOTAL_CURVE_SEGMENTS * 2 * 3);
  const goldSegGeo = new THREE.BufferGeometry();
  goldSegGeo.setAttribute('position', new THREE.BufferAttribute(goldSegPositions, 3));
  goldSegGeo.setDrawRange(0, 0);
  const goldSegMat = new THREE.LineBasicMaterial({
    color: 0xf7d88e,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const goldSegments = new THREE.LineSegments(goldSegGeo, goldSegMat);
  goldSegments.name = 'heart_constellation_gold_segments';
  goldSegments.visible = false;
  group.add(goldSegments);

  let finaleUnlocked = false;
  let highlightedStarId: StarId | null = null;
  let constellationProgress = 0;

  const syncThreadGeometry = (): void => {
    // Left half spline: indices 0..7 (star-01 -> star-08); Right half spline: indices 0, 13..7 (star-01 -> star-14 -> ... -> star-08)
    const leftPts = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => stars[i]!.targetPos.clone());
    const rightPts = [0, 13, 12, 11, 10, 9, 8, 7].map((i) => stars[i]!.targetPos.clone());
    const leftSpline = new THREE.CatmullRomCurve3(leftPts, false, 'centripetal', 0.5);
    const rightSpline = new THREE.CatmullRomCurve3(rightPts, false, 'centripetal', 0.5);

    const sampleSplineSpan = (spline: THREE.CatmullRomCurve3, spanIdx: number): THREE.Vector3[] => {
      const pts: THREE.Vector3[] = [];
      const u0 = spanIdx / 7;
      const u1 = (spanIdx + 1) / 7;
      for (let s = 0; s <= SUBSEGS_PER_SPAN; s += 1) {
        pts.push(spline.getPoint(THREE.MathUtils.lerp(u0, u1, s / SUBSEGS_PER_SPAN)));
      }
      return pts;
    };

    // Spans 0..6 follow leftSpline forward (0->1, ..., 6->7)
    for (let span = 0; span < 7; span += 1) {
      spanCurves[span] = sampleSplineSpan(leftSpline, span);
    }
    // Spans 7..13 follow rightSpline in reverse perimeter order (7->8, ..., 13->0)
    for (let span = 7; span < 14; span += 1) {
      const rightSpanIdx = 13 - span; // span 7 (7->8) is rightSpline span 6 reversed; span 13 (13->0) is rightSpline span 0 reversed
      spanCurves[span] = sampleSplineSpan(rightSpline, rightSpanIdx).reverse();
    }

    const posAttr = threadGeo.attributes['position'] as THREE.BufferAttribute;
    let cursor = 0;
    for (let span = 0; span < TOTAL_SPANS; span += 1) {
      const pts = spanCurves[span]!;
      for (let s = 0; s < SUBSEGS_PER_SPAN; s += 1) {
        const pA = pts[s]!;
        const pB = pts[s + 1]!;
        posAttr.setXYZ(cursor, pA.x, pA.y, pA.z);
        posAttr.setXYZ(cursor + 1, pB.x, pB.y, pB.z);
        cursor += 2;
      }
    }
    posAttr.needsUpdate = true;
  };

  const syncGoldSegments = (): void => {
    const posAttr = goldSegGeo.attributes['position'] as THREE.BufferAttribute;
    let vertexCursor = 0;
    for (let span = 0; span < TOTAL_SPANS; span += 1) {
      const cur = stars[span]!;
      const nxt = stars[(span + 1) % TOTAL_SPANS]!;
      if (finaleUnlocked || (cur.opened && nxt.opened)) {
        const pts = spanCurves[span]!;
        for (let s = 0; s < SUBSEGS_PER_SPAN; s += 1) {
          const pA = pts[s]!;
          const pB = pts[s + 1]!;
          posAttr.setXYZ(vertexCursor, pA.x, pA.y, pA.z + 0.012);
          posAttr.setXYZ(vertexCursor + 1, pB.x, pB.y, pB.z + 0.012);
          vertexCursor += 2;
        }
      }
    }
    posAttr.needsUpdate = true;
    goldSegGeo.setDrawRange(0, vertexCursor);
    goldSegments.visible = vertexCursor > 0 && constellationProgress > 0.05;
  };

  syncThreadGeometry();

  // Dynamic sparkling stardust trail emitted behind rising stars & when unlocking stars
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
  const projVec = new THREE.Vector3();

  const spawnTrailMote = (origin: THREE.Vector3, warmTint: boolean, spread = 0.08): void => {
    const idx = trailCursor;
    trailCursor = (trailCursor + 1) % MAX_TRAIL_PARTICLES;
    const p = trailPool[idx]!;
    p.active = true;
    p.age = 0;
    p.life = 0.65 + (idx % 5) * 0.12;
    const angle = idx * 2.39996;
    p.vx = Math.cos(angle) * spread;
    p.vy = (warmTint ? 0.04 : -0.06) + ((idx % 3) - 1) * 0.03;
    p.vz = Math.sin(angle) * spread;

    const posAttr = trailGeo.attributes['position'] as THREE.BufferAttribute;
    const colAttr = trailGeo.attributes['color'] as THREE.BufferAttribute;
    posAttr.setXYZ(idx, origin.x, origin.y, origin.z);
    if (warmTint) {
      colAttr.setXYZ(idx, 1.0, 0.9, 0.66);
    } else {
      colAttr.setXYZ(idx, 0.92, 0.96, 1.0);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  };

  const applyStarAppearance = (star: StarRuntime): void => {
    if (star.opened) {
      star.material.color.copy(OPENED_COLOR);
      star.material.emissive.copy(OPENED_EMISSIVE);
      star.haloMat.color.copy(OPENED_HALO);
    } else {
      star.material.color.copy(UNOPENED_COLOR);
      star.material.emissive.copy(UNOPENED_EMISSIVE);
      star.haloMat.color.copy(UNOPENED_HALO);
    }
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
    star.root.scale.setScalar(star.opened ? 1.06 : 1);
    star.mesh.rotation.set(0, 0, 0);
    star.root.visible = true;
    star.haloMat.opacity = star.opened ? 0.5 : 0.32;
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
      constellationProgress = THREE.MathUtils.clamp(progress, 0, 1);
      targetThreadOpacity = constellationProgress * 0.26;
      threadLoop.visible = targetThreadOpacity > 0.005;
      syncGoldSegments();
      if (reducedMotion) {
        threadMat.opacity = targetThreadOpacity;
      }
    },

    syncOpenedStars(openedStarIds: ReadonlySet<StarId>, isFinaleUnlocked: boolean): void {
      finaleUnlocked = isFinaleUnlocked;
      for (const star of stars) {
        const nextOpened = openedStarIds.has(star.id);
        const justOpened = !star.opened && nextOpened;
        star.opened = nextOpened;
        applyStarAppearance(star);

        // Emit a delicate warm champagne sparkle burst when a star is opened for the first time
        if (justOpened && !reducedMotion && star.state === 'settled') {
          for (let k = 0; k < 8; k += 1) {
            spawnTrailMote(star.root.position, true, 0.24);
          }
        }
      }
      syncGoldSegments();
    },

    setHighlightedStar(starId: StarId | null): void {
      highlightedStarId = starId;
    },

    projectStars(
      camera: THREE.Camera,
      viewportWidth: number,
      viewportHeight: number,
    ): ProjectedStarPoint[] {
      const results: ProjectedStarPoint[] = [];
      for (const star of stars) {
        projVec.copy(star.root.position).project(camera);
        const visible =
          star.root.visible &&
          projVec.z >= -1 &&
          projVec.z <= 1 &&
          projVec.x >= -1.08 &&
          projVec.x <= 1.08 &&
          projVec.y >= -1.08 &&
          projVec.y <= 1.08;
        const x = (projVec.x * 0.5 + 0.5) * viewportWidth;
        const y = (-projVec.y * 0.5 + 0.5) * viewportHeight;
        results.push({ id: star.id, x, y, visible });
      }
      return results;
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
      syncGoldSegments();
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
      // Smoothly fade constellation threads & pulse golden segments at 14/14
      if (threadLoop.visible) {
        const alphaLerp = reducedMotion ? 1 : 1 - Math.exp(-3.5 * deltaSeconds);
        threadMat.opacity = THREE.MathUtils.lerp(threadMat.opacity, targetThreadOpacity, alphaLerp);
        if (threadMat.opacity < 0.004 && targetThreadOpacity <= 0.004) {
          threadLoop.visible = false;
        }
      }
      if (goldSegments.visible) {
        const baseGold = finaleUnlocked ? 0.94 : 0.78;
        const goldPulse =
          finaleUnlocked && !reducedMotion ? Math.sin(elapsedSeconds * 2.2) * 0.06 : 0;
        goldSegMat.opacity = baseGold + goldPulse;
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

          const emergeScale = THREE.MathUtils.lerp(0.2, 1.0, Math.min(1, rawT * 1.65));
          star.root.scale.setScalar(emergeScale);
          star.mesh.rotation.set(
            Math.sin(rawT * Math.PI) * 0.2,
            Math.sin(rawT * Math.PI * 2) * 0.34,
            Math.sin(rawT * Math.PI) * 0.25,
          );
          star.haloMat.opacity = 0.24 + Math.sin(rawT * Math.PI) * 0.26;

          star.trailAccumulator += deltaSeconds;
          if (star.trailAccumulator >= 0.032) {
            star.trailAccumulator = 0;
            spawnTrailMote(star.currentPos, star.wave === 3);
          }

          if (rawT >= 1) {
            star.state = 'settled';
            star.currentPos.copy(star.targetPos);
            star.root.position.copy(star.targetPos);
            star.root.scale.setScalar(star.opened ? 1.06 : 1);
            star.mesh.rotation.set(0, 0, 0);
          }
          continue;
        }

        const isHighlighted = highlightedStarId === star.id;
        const baseScale = (star.opened ? 1.07 : 1.0) * (isHighlighted ? 1.18 : 1.0);
        const baseEmissive = (star.opened ? 0.64 : 0.36) + (isHighlighted ? 0.24 : 0);
        const baseHalo = (star.opened ? 0.52 : 0.32) + (isHighlighted ? 0.22 : 0);
        const haloScale = star.opened || isHighlighted ? 0.92 : 0.74;
        star.halo.scale.set(haloScale, haloScale, 1);

        if (reducedMotion) {
          star.root.position.copy(star.targetPos);
          star.root.scale.setScalar(baseScale);
          star.mesh.rotation.set(0, 0, 0);
          star.material.emissiveIntensity = baseEmissive;
          star.haloMat.opacity = baseHalo;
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
          star.root.scale.setScalar(baseScale * (0.96 + pulse * 0.05));
          star.material.emissiveIntensity = baseEmissive + pulse * 0.12;
          star.haloMat.opacity = baseHalo + pulse * 0.1;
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
      finaleUnlocked = false;
      highlightedStarId = null;
      constellationProgress = 0;
      targetThreadOpacity = 0;
      threadMat.opacity = 0;
      threadLoop.visible = false;
      goldSegGeo.setDrawRange(0, 0);
      goldSegments.visible = false;

      for (const star of stars) {
        star.state = 'hidden';
        star.opened = false;
        applyStarAppearance(star);
        star.flightElapsed = 0;
        star.trailAccumulator = 0;
        star.currentPos.copy(star.startPos);
        star.root.position.copy(star.startPos);
        star.root.scale.setScalar(0.01);
        star.mesh.rotation.set(0, 0, 0);
        star.root.visible = false;
      }
    },

    dispose(): void {
      sharedStarGeo.dispose();
      haloTex.dispose();
      trailTex.dispose();
      threadGeo.dispose();
      threadMat.dispose();
      goldSegGeo.dispose();
      goldSegMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      for (const star of stars) {
        star.material.dispose();
        star.haloMat.dispose();
      }
    },
  };
}
