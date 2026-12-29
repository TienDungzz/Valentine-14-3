import * as THREE from 'three';

export interface DiamondCrystalWallsController {
  readonly baseGroup: THREE.Group;
  readonly lidDomeGroup: THREE.Group;
  setBacklightGlow(level: number): void;
  dispose(): void;
}

// Recessed corner column centers & wall bounds strictly INSIDE the base's outer baroque rim contour
// (base rim outer X = [-0.874, +0.895], Z = [-0.715, +0.715]; max column cap radius = 0.048)
const COLUMN_BOTTOM_Y = 0.308;
const COLUMN_TOP_Y = 0.872;
const WALL_CENTER_Y = 0.592;
const WALL_HEIGHT = 0.576;

const LEFT_X = -0.788;
const RIGHT_X = 0.808;
const FRONT_Z = 0.63;
const BACK_Z = -0.618;

const FB_CENTER_X = (LEFT_X + RIGHT_X) * 0.5;
const FB_WIDTH = RIGHT_X - LEFT_X;
const LR_CENTER_Z = (FRONT_Z + BACK_Z) * 0.5;
const LR_DEPTH = FRONT_Z - BACK_Z;

// Exact wind-up key shaft entry coordinate on the right wall
const KEY_COLLAR_POS = new THREE.Vector3(RIGHT_X + 0.012, 0.527, -0.0061);

// Exact lid crystal dome dimensions recessed cleanly inward behind the pressed-in lid baroque
// scroll rim (deeper than flush, yet visibly shallower than the base walls 1.596 x 1.248!)
const LID_DOME_CENTER_X = 0.012;
const LID_DOME_CENTER_Z = 0.738;
const LID_DOME_BOT_Y = 0.068;
const LID_DOME_TOP_Y = 0.344;
const LID_DOME_BOT_W = 1.632;
const LID_DOME_BOT_D = 1.32;
const LID_DOME_INSET = 0.14;
const LID_DOME_TOP_W = LID_DOME_BOT_W - LID_DOME_INSET * 2;
const LID_DOME_TOP_D = LID_DOME_BOT_D - LID_DOME_INSET * 2;

function createFrostedGrainTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const idx = i >> 2;
      const hash = Math.sin(idx * 12.9898 + 78.233) * 43758.5453;
      const noise = hash - Math.floor(hash);
      const val = Math.round(112 + noise * 36);
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a complete 360-degree turned classical antique corner column sized strictly within the
 * top/bottom baroque rim contour (max cap radius 0.048, shaft radius 0.036) so nothing protrudes.
 */
function createTurnedCornerColumnGeometry(height: number): THREE.BufferGeometry {
  const h = height;
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.048, h * 0.045),
    new THREE.Vector2(0.043, h * 0.075),
    new THREE.Vector2(0.047, h * 0.105),
    new THREE.Vector2(0.04, h * 0.135),
    new THREE.Vector2(0.036, h * 0.165),
    new THREE.Vector2(0.035, h * 0.5),
    new THREE.Vector2(0.036, h * 0.835),
    new THREE.Vector2(0.04, h * 0.865),
    new THREE.Vector2(0.047, h * 0.895),
    new THREE.Vector2(0.043, h * 0.925),
    new THREE.Vector2(0.048, h * 0.955),
    new THREE.Vector2(0.048, h),
    new THREE.Vector2(0.0, h),
  ];
  return new THREE.LatheGeometry(profile, 24);
}

/**
 * Builds a clean turned circular metal escutcheon collar framing the wind-up key shaft entry.
 */
function createKeyCollarGeometry(): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.106, 0.0),
    new THREE.Vector2(0.106, 0.016),
    new THREE.Vector2(0.094, 0.028),
    new THREE.Vector2(0.084, 0.036),
    new THREE.Vector2(0.07, 0.048),
    new THREE.Vector2(0.052, 0.052),
    new THREE.Vector2(0.045, 0.042),
  ];
  return new THREE.LatheGeometry(profile, 24);
}

/**
 * Builds a razor-straight continuous staggered cut-crystal diamond panel:
 *  - Every diagonal groove line is 100% mathematically straight
 *  - EVERY diamond rises cleanly to a sharp 4-facet pyramid peak outward (+Z) at its center
 */
function createPointedDiamondPanelGeometry(
  width: number,
  height: number,
  cols: number,
  rows: number,
  grooveZ: number,
  peakZ: number,
  backZ: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const cellW = width / cols;
  const cellH = height / rows;

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uvs.push(
      (ax + halfW) / width,
      (ay + halfH) / height,
      (bx + halfW) / width,
      (by + halfH) / height,
      (cx + halfW) / width,
      (cy + halfH) / height,
    );
  };

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x0 = -halfW + c * cellW;
      const x1 = x0 + cellW;
      const xm = (x0 + x1) * 0.5;
      const y0 = -halfH + r * cellH;
      const y1 = y0 + cellH;
      const ym = (y0 + y1) * 0.5;

      pushTri(xm, y0, grooveZ, x1, ym, grooveZ, xm, ym, peakZ);
      pushTri(x1, ym, grooveZ, xm, y1, grooveZ, xm, ym, peakZ);
      pushTri(xm, y1, grooveZ, x0, ym, grooveZ, xm, ym, peakZ);
      pushTri(x0, ym, grooveZ, xm, y0, grooveZ, xm, ym, peakZ);

      pushTri(x0, y0, peakZ, xm, y0, grooveZ, x0, ym, grooveZ);
      pushTri(x1, y0, peakZ, x1, ym, grooveZ, xm, y0, grooveZ);
      pushTri(x1, y1, peakZ, xm, y1, grooveZ, x1, ym, grooveZ);
      pushTri(x0, y1, peakZ, x0, ym, grooveZ, xm, y1, grooveZ);
    }
  }

  pushTri(-halfW, -halfH, backZ, -halfW, halfH, backZ, halfW, halfH, backZ);
  pushTri(-halfW, -halfH, backZ, halfW, halfH, backZ, halfW, -halfH, backZ);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds crisp, mathematically straight raised silver-crystal bevel groove lines along every
 * diagonal diamond border of a rectangular panel.
 */
function createStraightDiamondBevelLinesGeometry(
  width: number,
  height: number,
  cols: number,
  rows: number,
  lineHalfWidth: number,
  baseZ: number,
  ridgeZ: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const cellW = width / cols;
  const cellH = height / rows;

  const addRidgeSegment = (x0: number, y0: number, x1: number, y1: number) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) {
      return;
    }
    const nx = (-dy / len) * lineHalfWidth;
    const ny = (dx / len) * lineHalfWidth;

    const l0x = x0 + nx;
    const l0y = y0 + ny;
    const l1x = x1 + nx;
    const l1y = y1 + ny;
    const r0x = x0 - nx;
    const r0y = y0 - ny;
    const r1x = x1 - nx;
    const r1y = y1 - ny;

    positions.push(
      l0x,
      l0y,
      baseZ,
      x0,
      y0,
      ridgeZ,
      x1,
      y1,
      ridgeZ,
      l0x,
      l0y,
      baseZ,
      x1,
      y1,
      ridgeZ,
      l1x,
      l1y,
      baseZ,
      x0,
      y0,
      ridgeZ,
      r0x,
      r0y,
      baseZ,
      r1x,
      r1y,
      baseZ,
      x0,
      y0,
      ridgeZ,
      r1x,
      r1y,
      baseZ,
      x1,
      y1,
      ridgeZ,
    );
  };

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x0 = -halfW + c * cellW;
      const x1 = x0 + cellW;
      const xm = (x0 + x1) * 0.5;
      const y0 = -halfH + r * cellH;
      const y1 = y0 + cellH;
      const ym = (y0 + y1) * 0.5;

      addRidgeSegment(xm, y0, x1, ym);
      addRidgeSegment(x1, ym, xm, y1);
      addRidgeSegment(xm, y1, x0, ym);
      addRidgeSegment(x0, ym, xm, y0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sloped trapezoidal 3D pointed-diamond crystal panel AND its matching razor-straight
 * silver bevel lines for the 4 beveled sides of the hinged lid.
 */
function createSlopedPointedDiamondBevel(
  bottomWidth: number,
  topWidth: number,
  slopeLength: number,
  cols: number,
  grooveZ: number,
  peakZ: number,
  backZ: number,
  lineHalfWidth: number,
): { glassGeo: THREE.BufferGeometry; linesGeo: THREE.BufferGeometry } {
  const positions: number[] = [];
  const uvs: number[] = [];
  const linePos: number[] = [];
  const halfH = slopeLength * 0.5;

  const lerpX = (u: number, v: number): number => {
    const wAtV = THREE.MathUtils.lerp(bottomWidth, topWidth, v);
    return (u - 0.5) * wAtV;
  };
  const yAt = (v: number): number => (v - 0.5) * slopeLength;

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uvs.push(
      ax / bottomWidth + 0.5,
      ay / slopeLength + 0.5,
      bx / bottomWidth + 0.5,
      by / slopeLength + 0.5,
      cx / bottomWidth + 0.5,
      cy / slopeLength + 0.5,
    );
  };

  const addRidgeSegment = (x0: number, y0: number, x1: number, y1: number) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) {
      return;
    }
    const nx = (-dy / len) * lineHalfWidth;
    const ny = (dx / len) * lineHalfWidth;
    const baseZ = grooveZ - 0.002;
    const ridgeZ = grooveZ + 0.007;

    linePos.push(
      x0 + nx,
      y0 + ny,
      baseZ,
      x0,
      y0,
      ridgeZ,
      x1,
      y1,
      ridgeZ,
      x0 + nx,
      y0 + ny,
      baseZ,
      x1,
      y1,
      ridgeZ,
      x1 + nx,
      y1 + ny,
      baseZ,
      x0,
      y0,
      ridgeZ,
      x0 - nx,
      y0 - ny,
      baseZ,
      x1 - nx,
      y1 - ny,
      baseZ,
      x0,
      y0,
      ridgeZ,
      x1 - nx,
      y1 - ny,
      baseZ,
      x1,
      y1,
      ridgeZ,
    );
  };

  for (let c = 0; c < cols; c += 1) {
    const u0 = c / cols;
    const u1 = (c + 1) / cols;
    const um = (u0 + u1) * 0.5;

    const blX = lerpX(u0, 0);
    const brX = lerpX(u1, 0);
    const bmX = lerpX(um, 0);
    const tlX = lerpX(u0, 1);
    const trX = lerpX(u1, 1);
    const tmX = lerpX(um, 1);
    const mlX = lerpX(u0, 0.5);
    const mrX = lerpX(u1, 0.5);
    const cmX = lerpX(um, 0.5);

    const yBot = yAt(0);
    const yMid = yAt(0.5);
    const yTop = yAt(1);

    pushTri(bmX, yBot, grooveZ, mrX, yMid, grooveZ, cmX, yMid, peakZ);
    pushTri(mrX, yMid, grooveZ, tmX, yTop, grooveZ, cmX, yMid, peakZ);
    pushTri(tmX, yTop, grooveZ, mlX, yMid, grooveZ, cmX, yMid, peakZ);
    pushTri(mlX, yMid, grooveZ, bmX, yBot, grooveZ, cmX, yMid, peakZ);

    pushTri(blX, yBot, peakZ, bmX, yBot, grooveZ, mlX, yMid, grooveZ);
    pushTri(brX, yBot, peakZ, mrX, yMid, grooveZ, bmX, yBot, grooveZ);
    pushTri(trX, yTop, peakZ, tmX, yTop, grooveZ, mrX, yMid, grooveZ);
    pushTri(tlX, yTop, peakZ, mlX, yMid, grooveZ, tmX, yTop, grooveZ);

    addRidgeSegment(bmX, yBot, mrX, yMid);
    addRidgeSegment(mrX, yMid, tmX, yTop);
    addRidgeSegment(tmX, yTop, mlX, yMid);
    addRidgeSegment(mlX, yMid, bmX, yBot);
  }

  const bHalf = bottomWidth * 0.5;
  const tHalf = topWidth * 0.5;
  pushTri(-bHalf, -halfH, backZ, -tHalf, halfH, backZ, tHalf, halfH, backZ);
  pushTri(-bHalf, -halfH, backZ, tHalf, halfH, backZ, bHalf, -halfH, backZ);

  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  glassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  glassGeo.computeVertexNormals();

  const linesGeo = new THREE.BufferGeometry();
  linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  linesGeo.computeVertexNormals();

  return { glassGeo, linesGeo };
}

/**
 * Builds ONE continuous, seamless 3D mitered antique metal frame for the beveled lid dome:
 *  - 4 mitered sloped corner mullions rising smoothly out of Meshy's ornate scroll rim (NO bottom flat bar!)
 *  - Flowing seamlessly via exact shared miter vertices into the 4 mitered top rectangular bezel rails
 *  - ZERO sphere balls, ZERO cylindrical joints — crisp beveled architectural jewelry-box frame!
 */
function createSeamlessMiteredLidFrameGeometry(
  cx: number,
  cz: number,
  botY: number,
  topY: number,
  botW: number,
  botD: number,
  topW: number,
  topD: number,
  frameWidth: number,
  frameDepth: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  // Helper: appends a smooth indexed swept tube along an open or closed sequence of frames
  // Convention: right x up = -tangent (so tangent x up = +right, producing 100% outward normals)
  const appendSweptRingTube = (
    frames: readonly {
      origin: THREE.Vector3;
      right: THREE.Vector3;
      up: THREE.Vector3;
      rx: number;
      ry: number;
    }[],
    radialSegs: number,
    closedLoop: boolean,
  ) => {
    const baseVertex = positions.length / 3;
    const ringCount = frames.length;

    for (let i = 0; i < ringCount; i += 1) {
      const f = frames[i]!;
      for (let j = 0; j < radialSegs; j += 1) {
        const angle = (j / radialSegs) * Math.PI * 2;
        const ca = Math.cos(angle);
        const sa = Math.sin(angle);
        // Superellipse-softened rounded cushion profile (softer than a sharp box, crisper than a pipe)
        const sgnC = Math.sign(ca);
        const sgnS = Math.sign(sa);
        const cxOff = sgnC * Math.pow(Math.abs(ca), 0.86) * f.rx;
        const cyOff = sgnS * Math.pow(Math.abs(sa), 0.86) * f.ry;
        const px = f.origin.x + f.right.x * cxOff + f.up.x * cyOff;
        const py = f.origin.y + f.right.y * cxOff + f.up.y * cyOff;
        const pz = f.origin.z + f.right.z * cxOff + f.up.z * cyOff;
        positions.push(px, py, pz);
      }
    }

    const segCount = closedLoop ? ringCount : ringCount - 1;
    for (let i = 0; i < segCount; i += 1) {
      const ringA = baseVertex + i * radialSegs;
      const ringB = baseVertex + ((i + 1) % ringCount) * radialSegs;
      for (let j = 0; j < radialSegs; j += 1) {
        const jNext = (j + 1) % radialSegs;
        const a0 = ringA + j;
        const a1 = ringA + jNext;
        const b0 = ringB + j;
        const b1 = ringB + jNext;
        indices.push(a0, b0, b1, a0, b1, a1);
      }
    }

    if (!closedLoop && ringCount >= 2) {
      const startCenterIdx = positions.length / 3;
      const fStart = frames[0]!;
      positions.push(fStart.origin.x, fStart.origin.y, fStart.origin.z);
      for (let j = 0; j < radialSegs; j += 1) {
        const jNext = (j + 1) % radialSegs;
        indices.push(startCenterIdx, baseVertex + j, baseVertex + jNext);
      }
      const endCenterIdx = positions.length / 3;
      const fEnd = frames[ringCount - 1]!;
      const lastRing = baseVertex + (ringCount - 1) * radialSegs;
      positions.push(fEnd.origin.x, fEnd.origin.y, fEnd.origin.z);
      for (let j = 0; j < radialSegs; j += 1) {
        const jNext = (j + 1) % radialSegs;
        indices.push(endCenterIdx, lastRing + jNext, lastRing + j);
      }
    }
  };

  // 1. Continuous closed top bezel ring with softly filleted corners (smooth rounded jewelry molding)
  const topHalfW = topW * 0.5 + frameWidth * 0.14;
  const topHalfD = topD * 0.5 + frameWidth * 0.14;
  const topCenterY = topY + frameDepth * 0.22;
  const cornerFilletR = 0.038;
  const arcSteps = 7;
  const topRx = frameWidth * 0.56;
  const topRy = frameDepth * 0.54;

  // 4 corners in CCW order looking down from +Y: FL(-,+), FR(+,+), BR(+,-), BL(-,-)
  const topCornerDefs: readonly {
    sx: number;
    sz: number;
    acx: number;
    acz: number;
    startAngle: number;
  }[] = [
    {
      sx: -1,
      sz: 1,
      acx: cx - topHalfW + cornerFilletR,
      acz: cz + topHalfD - cornerFilletR,
      startAngle: Math.PI,
    },
    {
      sx: 1,
      sz: 1,
      acx: cx + topHalfW - cornerFilletR,
      acz: cz + topHalfD - cornerFilletR,
      startAngle: Math.PI * 0.5,
    },
    {
      sx: 1,
      sz: -1,
      acx: cx + topHalfW - cornerFilletR,
      acz: cz - topHalfD + cornerFilletR,
      startAngle: 0,
    },
    {
      sx: -1,
      sz: -1,
      acx: cx - topHalfW + cornerFilletR,
      acz: cz - topHalfD + cornerFilletR,
      startAngle: -Math.PI * 0.5,
    },
  ];

  const topLoopFrames: {
    origin: THREE.Vector3;
    right: THREE.Vector3;
    up: THREE.Vector3;
    rx: number;
    ry: number;
  }[] = [];

  const upWorld = new THREE.Vector3(0, 1, 0);
  const cornerMidpoints: THREE.Vector3[] = [];

  for (const def of topCornerDefs) {
    const midAngle = def.startAngle - Math.PI * 0.25;
    cornerMidpoints.push(
      new THREE.Vector3(
        def.acx + Math.cos(midAngle) * cornerFilletR,
        topCenterY,
        def.acz + Math.sin(midAngle) * cornerFilletR,
      ),
    );

    for (let s = 0; s <= arcSteps; s += 1) {
      const t = s / arcSteps;
      const angle = def.startAngle - t * (Math.PI * 0.5);
      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      topLoopFrames.push({
        origin: new THREE.Vector3(
          def.acx + nx * cornerFilletR,
          topCenterY,
          def.acz + nz * cornerFilletR,
        ),
        right: new THREE.Vector3(nx, 0, nz),
        up: upWorld,
        rx: topRx,
        ry: topRy,
      });
    }
  }

  appendSweptRingTube(topLoopFrames, 16, true);

  // 2. 4 Smoothly rounded sloped corner mullions rising from the lid sill deck and curving
  //    softly into the rounded top bezel corners (enclosing the crystal edges 100% watertight!)
  const botHalfW = botW * 0.5 + 0.008;
  const botHalfD = botD * 0.5 + 0.008;
  const ribRx = frameWidth * 0.62;
  const ribRy = frameWidth * 0.58;
  const ribSteps = 10;

  for (let i = 0; i < 4; i += 1) {
    const def = topCornerDefs[i]!;
    const pStart = new THREE.Vector3(cx + def.sx * botHalfW, botY - 0.008, cz + def.sz * botHalfD);
    const pEnd = cornerMidpoints[i]!.clone();
    const pCtrl = new THREE.Vector3().lerpVectors(pStart, pEnd, 0.86);
    pCtrl.y += 0.014;

    const curve = new THREE.QuadraticBezierCurve3(pStart, pCtrl, pEnd);
    const ribFrames: {
      origin: THREE.Vector3;
      right: THREE.Vector3;
      up: THREE.Vector3;
      rx: number;
      ry: number;
    }[] = [];

    const radialHint = new THREE.Vector3(def.sx, 0, def.sz).normalize();

    for (let s = 0; s <= ribSteps; s += 1) {
      const t = s / ribSteps;
      const origin = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const sideAxis = new THREE.Vector3().crossVectors(tangent, radialHint).normalize();
      const outDir = new THREE.Vector3().crossVectors(sideAxis, tangent).normalize();
      // up = outDir x tangent guarantees tangent x up = +outDir (+right) -> 100% outward normals!
      const upDir = new THREE.Vector3().crossVectors(outDir, tangent).normalize();
      const scale = THREE.MathUtils.lerp(1.04, 0.94, t);
      ribFrames.push({
        origin,
        right: outDir,
        up: upDir,
        rx: ribRx * scale,
        ry: ribRy * scale,
      });
    }

    appendSweptRingTube(ribFrames, 16, false);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createDiamondCrystalWalls(): DiamondCrystalWallsController {
  const baseGroup = new THREE.Group();
  baseGroup.name = 'base_diamond_crystal_walls';

  const lidDomeGroup = new THREE.Group();
  lidDomeGroup.name = 'lid_diamond_crystal_dome';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const frostGrainTex = createFrostedGrainTexture();
  textures.push(frostGrainTex);

  // Unified smoked frosted satin crystal glass shared 100% identically by Base walls AND Lid dome
  const crystalFacetMat = new THREE.MeshPhysicalMaterial({
    name: 'shared_pointed_diamond_crystal',
    color: 0x3b4456,
    roughness: 0.25,
    roughnessMap: frostGrainTex,
    bumpMap: frostGrainTex,
    bumpScale: 0.003,
    metalness: 0.12,
    clearcoat: 0.94,
    clearcoatRoughness: 0.12,
    reflectivity: 0.92,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.88,
    emissive: new THREE.Color(0xa6b8d6),
    emissiveIntensity: 0.07,
    side: THREE.DoubleSide,
  });

  // Razor-straight pale champagne-silver bevel line highlight shared 100% identically by Base & Lid
  const crystalBevelLineMat = new THREE.MeshStandardMaterial({
    name: 'shared_diamond_bevel_lines',
    color: 0xd4d6de,
    metalness: 0.76,
    roughness: 0.24,
    envMapIntensity: 1.48,
  });

  // Unified satin Champagne-Silver ("vàng bạc") metal shared across 4 corner columns, key collar & rounded lid frame
  const antiqueColumnMat = new THREE.MeshStandardMaterial({
    name: 'shared_antique_frame_metal',
    color: 0xc9c2b2,
    metalness: 0.78,
    roughness: 0.3,
    envMapIntensity: 1.44,
  });

  materials.push(crystalFacetMat, crystalBevelLineMat, antiqueColumnMat);

  const grooveZ = -0.004;
  const basePeakZ = 0.032;
  const lidPeakZ = 0.022;
  const backZ = -0.022;

  // ---------------------------------------------------------------------------
  // A. BASE 4 POINTED-DIAMOND CRYSTAL WALLS + 4 RECESSED TURNED COLUMNS + KEY COLLAR
  // ---------------------------------------------------------------------------
  const fbGlassGeo = createPointedDiamondPanelGeometry(
    FB_WIDTH,
    WALL_HEIGHT,
    6,
    2,
    grooveZ,
    basePeakZ,
    backZ,
  );
  const fbLinesGeo = createStraightDiamondBevelLinesGeometry(
    FB_WIDTH,
    WALL_HEIGHT,
    6,
    2,
    0.0068,
    grooveZ - 0.002,
    grooveZ + 0.007,
  );

  const lrGlassGeo = createPointedDiamondPanelGeometry(
    LR_DEPTH,
    WALL_HEIGHT,
    5,
    2,
    grooveZ,
    basePeakZ,
    backZ,
  );
  const lrLinesGeo = createStraightDiamondBevelLinesGeometry(
    LR_DEPTH,
    WALL_HEIGHT,
    5,
    2,
    0.0068,
    grooveZ - 0.002,
    grooveZ + 0.007,
  );

  geometries.push(fbGlassGeo, fbLinesGeo, lrGlassGeo, lrLinesGeo);

  const mountPanel = (
    parent: THREE.Group,
    name: string,
    glassGeo: THREE.BufferGeometry,
    linesGeo: THREE.BufferGeometry,
    pos: [number, number, number],
    rotX: number,
    rotY: number,
  ) => {
    const panelGroup = new THREE.Group();
    panelGroup.name = name;
    panelGroup.position.set(pos[0], pos[1], pos[2]);
    panelGroup.rotation.order = 'YXZ';
    panelGroup.rotation.y = rotY;
    panelGroup.rotation.x = rotX;

    const glassMesh = new THREE.Mesh(glassGeo, crystalFacetMat);
    glassMesh.castShadow = false;
    glassMesh.receiveShadow = true;

    const linesMesh = new THREE.Mesh(linesGeo, crystalBevelLineMat);
    linesMesh.castShadow = false;
    linesMesh.receiveShadow = true;

    panelGroup.add(glassMesh, linesMesh);
    parent.add(panelGroup);
  };

  mountPanel(
    baseGroup,
    'diamond_wall_front',
    fbGlassGeo,
    fbLinesGeo,
    [FB_CENTER_X, WALL_CENTER_Y, FRONT_Z],
    0,
    0,
  );
  mountPanel(
    baseGroup,
    'diamond_wall_back',
    fbGlassGeo,
    fbLinesGeo,
    [FB_CENTER_X, WALL_CENTER_Y, BACK_Z],
    0,
    Math.PI,
  );
  mountPanel(
    baseGroup,
    'diamond_wall_left',
    lrGlassGeo,
    lrLinesGeo,
    [LEFT_X, WALL_CENTER_Y, LR_CENTER_Z],
    0,
    -Math.PI / 2,
  );
  mountPanel(
    baseGroup,
    'diamond_wall_right',
    lrGlassGeo,
    lrLinesGeo,
    [RIGHT_X, WALL_CENTER_Y, LR_CENTER_Z],
    0,
    Math.PI / 2,
  );

  // 4 complete 360-degree turned classical columns seated strictly INSIDE the baroque rim contour
  const columnGeo = createTurnedCornerColumnGeometry(COLUMN_TOP_Y - COLUMN_BOTTOM_Y);
  geometries.push(columnGeo);

  const cornerPositions: readonly [string, number, number][] = [
    ['corner_column_fl', LEFT_X, FRONT_Z],
    ['corner_column_fr', RIGHT_X, FRONT_Z],
    ['corner_column_bl', LEFT_X, BACK_Z],
    ['corner_column_br', RIGHT_X, BACK_Z],
  ];
  for (const [colName, cx, cz] of cornerPositions) {
    const col = new THREE.Mesh(columnGeo, antiqueColumnMat);
    col.name = colName;
    col.position.set(cx, COLUMN_BOTTOM_Y, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    baseGroup.add(col);
  }

  const keyCollarGeo = createKeyCollarGeometry();
  geometries.push(keyCollarGeo);
  const keyCollar = new THREE.Mesh(keyCollarGeo, antiqueColumnMat);
  keyCollar.name = 'windup_key_collar';
  keyCollar.position.copy(KEY_COLLAR_POS);
  keyCollar.rotation.z = -Math.PI / 2;
  keyCollar.castShadow = true;
  keyCollar.receiveShadow = true;
  baseGroup.add(keyCollar);

  // Matching satin Champagne-Silver horizontal sill decks sealing the bottom ledge (y=0.308),
  // top underside ledge (y=0.874), and lid rim sill deck in the exact same metallic hue
  const sillMat = new THREE.MeshStandardMaterial({
    name: 'base_rim_sill_metal',
    color: 0xc4bdb0,
    metalness: 0.78,
    roughness: 0.32,
    envMapIntensity: 1.42,
  });
  materials.push(sillMat);

  const sillOuterW = 1.725;
  const sillOuterD = 1.402;
  const sillBarDepth = 0.145;
  const sillHeight = 0.024;
  const sillCenterX = 0.01;
  const sillCenterZ = 0.002;

  const sillFbGeo = new THREE.BoxGeometry(sillOuterW, sillHeight, sillBarDepth);
  const sillLrGeo = new THREE.BoxGeometry(sillBarDepth, sillHeight, sillOuterD - sillBarDepth * 2);
  geometries.push(sillFbGeo, sillLrGeo);

  for (const [prefix, sillY] of [
    ['bottom_sill', 0.308],
    ['top_sill', 0.874],
  ] as const) {
    const frontSill = new THREE.Mesh(sillFbGeo, sillMat);
    frontSill.name = `${prefix}_front`;
    frontSill.position.set(sillCenterX, sillY, sillCenterZ + sillOuterD * 0.5 - sillBarDepth * 0.5);

    const backSill = new THREE.Mesh(sillFbGeo, sillMat);
    backSill.name = `${prefix}_back`;
    backSill.position.set(sillCenterX, sillY, sillCenterZ - sillOuterD * 0.5 + sillBarDepth * 0.5);

    const leftSill = new THREE.Mesh(sillLrGeo, sillMat);
    leftSill.name = `${prefix}_left`;
    leftSill.position.set(sillCenterX - sillOuterW * 0.5 + sillBarDepth * 0.5, sillY, sillCenterZ);

    const rightSill = new THREE.Mesh(sillLrGeo, sillMat);
    rightSill.name = `${prefix}_right`;
    rightSill.position.set(sillCenterX + sillOuterW * 0.5 - sillBarDepth * 0.5, sillY, sillCenterZ);

    for (const piece of [frontSill, backSill, leftSill, rightSill]) {
      piece.castShadow = false;
      piece.receiveShadow = true;
      baseGroup.add(piece);
    }
  }

  // ---------------------------------------------------------------------------
  // B. MATCHED LID 3D POINTED-DIAMOND CRYSTAL DOME WITH BOLD, FULL METAL FRAME
  // ---------------------------------------------------------------------------
  const bevelRise = LID_DOME_TOP_Y - LID_DOME_BOT_Y;
  const slopeLen = Math.hypot(LID_DOME_INSET, bevelRise);
  const tiltRad = Math.atan2(LID_DOME_INSET, bevelRise);
  const midBevelY = (LID_DOME_BOT_Y + LID_DOME_TOP_Y) * 0.5;
  const midInset = LID_DOME_INSET * 0.5;

  // Watertight crystal bevel panels seated cleanly inside the solid rounded corner mullions & top
  // bezel core (no glass clipping outside the mullions, zero air gap from any 360-deg angle!)
  const fbBevel = createSlopedPointedDiamondBevel(
    LID_DOME_BOT_W + 0.002,
    LID_DOME_TOP_W + 0.002,
    slopeLen + 0.012,
    6,
    grooveZ,
    lidPeakZ,
    backZ,
    0.0064,
  );
  const lrBevel = createSlopedPointedDiamondBevel(
    LID_DOME_BOT_D + 0.002,
    LID_DOME_TOP_D + 0.002,
    slopeLen + 0.012,
    5,
    grooveZ,
    lidPeakZ,
    backZ,
    0.0064,
  );
  const lidTopGlassGeo = createPointedDiamondPanelGeometry(
    LID_DOME_TOP_W + 0.008,
    LID_DOME_TOP_D + 0.008,
    6,
    4,
    grooveZ,
    lidPeakZ,
    backZ,
  );
  const lidTopLinesGeo = createStraightDiamondBevelLinesGeometry(
    LID_DOME_TOP_W + 0.008,
    LID_DOME_TOP_D + 0.008,
    6,
    4,
    0.0064,
    grooveZ - 0.002,
    grooveZ + 0.007,
  );

  geometries.push(
    fbBevel.glassGeo,
    fbBevel.linesGeo,
    lrBevel.glassGeo,
    lrBevel.linesGeo,
    lidTopGlassGeo,
    lidTopLinesGeo,
  );

  mountPanel(
    lidDomeGroup,
    'lid_diamond_front',
    fbBevel.glassGeo,
    fbBevel.linesGeo,
    [LID_DOME_CENTER_X, midBevelY, LID_DOME_CENTER_Z + LID_DOME_BOT_D * 0.5 - midInset],
    -tiltRad,
    0,
  );
  mountPanel(
    lidDomeGroup,
    'lid_diamond_back',
    fbBevel.glassGeo,
    fbBevel.linesGeo,
    [LID_DOME_CENTER_X, midBevelY, LID_DOME_CENTER_Z - LID_DOME_BOT_D * 0.5 + midInset],
    -tiltRad,
    Math.PI,
  );
  mountPanel(
    lidDomeGroup,
    'lid_diamond_left',
    lrBevel.glassGeo,
    lrBevel.linesGeo,
    [LID_DOME_CENTER_X - LID_DOME_BOT_W * 0.5 + midInset, midBevelY, LID_DOME_CENTER_Z],
    -tiltRad,
    -Math.PI / 2,
  );
  mountPanel(
    lidDomeGroup,
    'lid_diamond_right',
    lrBevel.glassGeo,
    lrBevel.linesGeo,
    [LID_DOME_CENTER_X + LID_DOME_BOT_W * 0.5 - midInset, midBevelY, LID_DOME_CENTER_Z],
    -tiltRad,
    Math.PI / 2,
  );

  mountPanel(
    lidDomeGroup,
    'lid_diamond_top',
    lidTopGlassGeo,
    lidTopLinesGeo,
    [LID_DOME_CENTER_X, LID_DOME_TOP_Y - 0.004, LID_DOME_CENTER_Z],
    -Math.PI / 2,
    0,
  );

  // Smoothly rounded, watertight molded antique-metal lid frame (continuous filleted top bezel
  // molding + 4 softly curved rounded corner ribs enclosing the crystal edges 100%)
  const lidFrameGeo = createSeamlessMiteredLidFrameGeometry(
    LID_DOME_CENTER_X,
    LID_DOME_CENTER_Z,
    LID_DOME_BOT_Y,
    LID_DOME_TOP_Y,
    LID_DOME_BOT_W,
    LID_DOME_BOT_D,
    LID_DOME_TOP_W,
    LID_DOME_TOP_D,
    0.056,
    0.048,
  );
  geometries.push(lidFrameGeo);
  const lidFrameMesh = new THREE.Mesh(lidFrameGeo, antiqueColumnMat);
  lidFrameMesh.name = 'lid_seamless_mitered_frame';
  lidFrameMesh.castShadow = true;
  lidFrameMesh.receiveShadow = true;
  lidDomeGroup.add(lidFrameMesh);

  // Matching flat antique-metal horizontal sill deck bridging 100% tightly from the pressed-in
  // outer baroque scroll ring straight into the recessed crystal dome (zero top-down slits!)
  const lidSillOuterW = 1.722;
  const lidSillOuterD = 1.418;
  const lidSillCornerR = 0.105;
  const lidSillInnerW = 1.48;
  const lidSillInnerD = 1.17;

  const lidSillShape = new THREE.Shape();
  const hw = lidSillOuterW * 0.5;
  const hd = lidSillOuterD * 0.5;
  const r = lidSillCornerR;
  lidSillShape.moveTo(-hw + r, -hd);
  lidSillShape.lineTo(hw - r, -hd);
  lidSillShape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  lidSillShape.lineTo(hw, hd - r);
  lidSillShape.quadraticCurveTo(hw, hd, hw - r, hd);
  lidSillShape.lineTo(-hw + r, hd);
  lidSillShape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  lidSillShape.lineTo(-hw, -hd + r);
  lidSillShape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const ihw = lidSillInnerW * 0.5;
  const ihd = lidSillInnerD * 0.5;
  const lidSillHole = new THREE.Path();
  lidSillHole.moveTo(-ihw, -ihd);
  lidSillHole.lineTo(-ihw, ihd);
  lidSillHole.lineTo(ihw, ihd);
  lidSillHole.lineTo(ihw, -ihd);
  lidSillHole.closePath();
  lidSillShape.holes.push(lidSillHole);

  const lidSillGeo = new THREE.ExtrudeGeometry(lidSillShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 8,
  });
  lidSillGeo.rotateX(-Math.PI / 2);
  geometries.push(lidSillGeo);

  const lidSillMesh = new THREE.Mesh(lidSillGeo, sillMat);
  lidSillMesh.name = 'lid_rim_sill_deck';
  lidSillMesh.position.set(LID_DOME_CENTER_X, 0.052, LID_DOME_CENTER_Z);
  lidSillMesh.castShadow = false;
  lidSillMesh.receiveShadow = true;
  lidDomeGroup.add(lidSillMesh);

  return {
    baseGroup,
    lidDomeGroup,
    setBacklightGlow(level: number): void {
      const clamped = THREE.MathUtils.clamp(level, 0.4, 2.8);
      const t = (clamped - 0.4) / 2.4;
      crystalFacetMat.emissiveIntensity = THREE.MathUtils.lerp(0.06, 0.19, t);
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
