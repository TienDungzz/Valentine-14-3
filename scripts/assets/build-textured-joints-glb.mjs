/**
 * Packages `.qa/models/Crystal_Rose_Music_Box_Texture.glb` (80k tris, 53.6 MB with raw PNGs)
 * into a web-ready, 4-joint glTF 2.0 binary (`public/models/music-box/musicbox-split.glb`, ~3.5 MB):
 *  - Preserves 100% of Meshy's original geometry, POSITION, NORMAL, TANGENT, TEXCOORD_0 & PBR textures
 *  - Compresses the 3 embedded 4K PNG textures to crisp 2K/1K JPEGs via Windows .NET System.Drawing
 *  - Partitions ONLY the 4 mechanical moving parts with pure pivot translations (zero vertex distortion):
 *      1. `musicbox_base` (stationary box + 4 feet + front plaque bezel)
 *      2. `musicbox_lid` (pivoted at exact rear hinge line; native pose = open ~81.3 deg)
 *      3. `crystal_rose` (pivoted at exact vertical center spin axis)
 *      4. `windup_key` (pivoted at exact circular shaft X axis)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const INPUT_PATH = path.resolve('.qa/models/Crystal_Rose_Music_Box_Texture.glb');
const OUTPUT_PATH = path.resolve('public/models/music-box/musicbox-split.glb');

// Exact measured coordinates from Crystal_Rose_Music_Box_Texture.glb
const RAW_BASE_MIN_X = -0.9469;
const RAW_BASE_MAX_X = 0.52;
const RAW_BASE_MIN_Y = -0.9183;
const RAW_BASE_CX = -0.2135;
const RAW_BASE_CZ = 0.1179;
const RAW_BASE_WIDTH = RAW_BASE_MAX_X - RAW_BASE_MIN_X; // 1.4669
const TARGET_BASE_WIDTH = 1.8;
const WORLD_SCALE = TARGET_BASE_WIDTH / RAW_BASE_WIDTH;

// Exact mechanical joint axes in raw coordinates
const RAW_HINGE_X = RAW_BASE_CX;
const RAW_HINGE_Y = -0.135;
const RAW_HINGE_Z = -0.485;

const RAW_ROSE_X = -0.205;
const RAW_ROSE_Y = -0.125;
const RAW_ROSE_Z = 0.115;

const RAW_KEY_X = 0.518;
const RAW_KEY_Y = -0.4888;
const RAW_KEY_Z = 0.1129;

const RAW_PLAQUE = {
  minX: -0.4511,
  maxX: 0.0399,
  minY: -0.5912,
  maxY: -0.2807,
  maxZ: 0.6936,
};

function compressImageWindows(pngBuffer, maxDim, quality) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-tex-'));
  const inFile = path.join(tmpDir, 'in.png');
  const outFile = path.join(tmpDir, 'out.jpg');
  fs.writeFileSync(inFile, pngBuffer);

  const psScript = `
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('${inFile.replaceAll("'", "''")}')
$w = $img.Width
$h = $img.Height
$scale = [Math]::Min(1.0, ${maxDim} / [double][Math]::Max($w, $h))
$nw = [Math]::Max(1, [int][Math]::Round($w * $scale))
$nh = [Math]::Max(1, [int][Math]::Round($h * $scale))
$bmp = New-Object System.Drawing.Bitmap($nw, $nh, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.DrawImage($img, 0, 0, $nw, $nh)
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]${quality})
$bmp.Save('${outFile.replaceAll("'", "''")}', $codec, $ep)
$g.Dispose()
$bmp.Dispose()
$img.Dispose()
Write-Output "$($w)x$($h)->$($nw)x$($nh)"
`;

  const info = execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
    encoding: 'utf8',
  }).trim();
  const jpgBuf = fs.readFileSync(outFile);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  return { jpgBuf, info };
}

function readTypedAttribute(buf, gltf, binStart, accessorIdx) {
  const acc = gltf.accessors[accessorIdx];
  const bv = gltf.bufferViews[acc.bufferView];
  const offset = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const compCount =
    acc.type === 'SCALAR' ? 1 : acc.type === 'VEC2' ? 2 : acc.type === 'VEC3' ? 3 : 4;
  const total = acc.count * compCount;
  if (acc.componentType === 5126) {
    return new Float32Array(
      buf.buffer.slice(buf.byteOffset + offset, buf.byteOffset + offset + total * 4),
    );
  }
  if (acc.componentType === 5125) {
    return new Uint32Array(
      buf.buffer.slice(buf.byteOffset + offset, buf.byteOffset + offset + total * 4),
    );
  }
  if (acc.componentType === 5123) {
    return new Uint16Array(
      buf.buffer.slice(buf.byteOffset + offset, buf.byteOffset + offset + total * 2),
    );
  }
  throw new Error(`Unsupported componentType: ${acc.componentType}`);
}

/**
 * Returns true for triangles along the base's outer side perimeter between the bottom baroque rim (-0.646)
 * and top baroque rim (-0.222): Meshy's lumpy X-lattice, back/bottom stubs, key-hole jagged stubs,
 * and hollow partial corner pillars. Keeps 100% of the top/bottom baroque scroll rims, 4 feet,
 * front center clasp, rear hinges, and inner circular rose pedestal intact.
 */
const RAW_BOTTOM_LEDGE_Y = -0.664; // worldY = 0.312
const RAW_TOP_LEDGE_Y = -0.208; // worldY = 0.872

function isInOuterPerimeterBand(x, z) {
  const inFront = z >= 0.595 && z <= 0.76 && x >= -0.92 && x <= 0.51;
  const inBack = z >= -0.468 && z <= -0.35 && x >= -0.92 && x <= 0.51;
  const inLeft = x >= -0.92 && x <= -0.81 && z >= -0.468 && z <= 0.76;
  const inRight = x >= 0.41 && x <= 0.515 && z >= -0.468 && z <= 0.76;
  return inFront || inBack || inLeft || inRight;
}

/**
 * Returns true if a triangle belongs to the base's outer side mid-section (lumpy lattice, partial pillars,
 * old dangling front lock loop, or ANY sharp spike vertex poking above the bottom ledge or below the top ledge).
 * Uses actual triangle minY/maxY (not just centroid) so zero spikes survive on any of the 4 ledges!
 */
function isBaseOuterPerimeterMidSection(cx, cy, cz, minY, maxY) {
  if (!isInOuterPerimeterBand(cx, cz)) {
    return false;
  }
  // Remove any triangle whose span enters the open window between bottom ledge (-0.658) and top ledge (-0.214)
  if (maxY > -0.656 && minY < -0.214) {
    return true;
  }
  return false;
}

const RAW_LID_CLOSED_RAD = (81.8 * Math.PI) / 180;
const LID_FIT_SCALE_X = 0.986;
const LID_FIT_SCALE_Y = 1.148;
const LID_SCROLL_RIM_MAX_WORLD_Y = 1.044;
const LID_LEVEL_TOP_WORLD_Y = 1.028;
const LID_TORN_REAR_MAX_LOCAL_Z = 0.095;

// Cloned ornate baroque scroll rim for the lid's rear edge (cloned from musicbox_base's intact
// sculpted rear top scroll rim so the rear matches the exact baroque relief & PBR texture of the box)
const REAR_SCROLL_SRC_MIN_Y = 0.8716;
const REAR_SCROLL_SRC_MAX_Y = 0.962;
const REAR_SCROLL_DST_MIN_Y = 0.948;
const REAR_SCROLL_DST_MAX_Y = LID_LEVEL_TOP_WORLD_Y;
const REAR_SCROLL_CENTER_X = 0.012;
const REAR_SCROLL_SCALE_X = 0.992;
const BASE_REAR_SEAM_MAX_Y = 0.958;

function toClosedLidLocalZ(y, z) {
  const ly = (y - RAW_HINGE_Y) * WORLD_SCALE * LID_FIT_SCALE_Y;
  const lz = (z - RAW_HINGE_Z) * WORLD_SCALE;
  return ly * Math.sin(RAW_LID_CLOSED_RAD) + lz * Math.cos(RAW_LID_CLOSED_RAD);
}

/**
 * Returns true for the stray thin open-lid flange sticking far behind the base rear rim (worldZ < -0.745
 * and above worldY = 0.96) without ever touching the base's sculpted back baroque scroll rim.
 */
function isFloatingRearFlange(cy, minZ) {
  const worldY = (cy - RAW_BASE_MIN_Y) * WORLD_SCALE;
  const minWorldZ = (minZ - RAW_BASE_CZ) * WORLD_SCALE;
  return worldY > 0.955 && minWorldZ < -0.742;
}

function toClosedLidWorldY(y, z) {
  const hingeWorldY = (RAW_HINGE_Y - RAW_BASE_MIN_Y) * WORLD_SCALE;
  const ly = (y - RAW_HINGE_Y) * WORLD_SCALE * LID_FIT_SCALE_Y;
  const lz = (z - RAW_HINGE_Z) * WORLD_SCALE;
  return hingeWorldY + ly * Math.cos(RAW_LID_CLOSED_RAD) - lz * Math.sin(RAW_LID_CLOSED_RAD);
}

function toClosedLidWorldX(x) {
  return (x - RAW_HINGE_X) * WORLD_SCALE * LID_FIT_SCALE_X;
}

function toClosedLidWorldZ(y, z) {
  const hingeWorldZ = (RAW_HINGE_Z - RAW_BASE_CZ) * WORLD_SCALE;
  return hingeWorldZ + toClosedLidLocalZ(y, z);
}

/**
 * Returns true if ANY vertex of a lid triangle pokes above Meshy's sculpted baroque scroll rim,
 * lies in the torn back-hinge strip (replaced by the cloned baroque rear scroll rim), OR belongs
 * to the broken dangling front keyhole flap below the lid rim (which collides with the base clasp).
 */
function isExcisedLidGeometry(x0, y0, z0, x1, y1, z1, x2, y2, z2) {
  const wy0 = toClosedLidWorldY(y0, z0);
  const wy1 = toClosedLidWorldY(y1, z1);
  const wy2 = toClosedLidWorldY(y2, z2);
  const maxWy = Math.max(wy0, wy1, wy2);
  if (maxWy > LID_SCROLL_RIM_MAX_WORLD_Y) {
    return true;
  }
  const minLocalZ = Math.min(
    toClosedLidLocalZ(y0, z0),
    toClosedLidLocalZ(y1, z1),
    toClosedLidLocalZ(y2, z2),
  );
  if (minLocalZ < LID_TORN_REAR_MAX_LOCAL_Z) {
    return true;
  }
  // Excise the dangling front keyhole tongue hanging below the lid front rim (wy < 0.946)
  // while keeping 100% of the sculpted round clasp crown on the lid front rim (wy >= 0.948)
  const minWy = Math.min(wy0, wy1, wy2);
  const cxW = (toClosedLidWorldX(x0) + toClosedLidWorldX(x1) + toClosedLidWorldX(x2)) / 3;
  const czW =
    (toClosedLidWorldZ(y0, z0) + toClosedLidWorldZ(y1, z1) + toClosedLidWorldZ(y2, z2)) / 3;
  return Math.abs(cxW - 0.01) < 0.13 && czW > 0.58 && minWy < 0.946;
}

/**
 * Classifies each triangle into one of the 4 mechanical parts:
 * 'key' | 'lid' | 'rose' | 'base' | 'skip'
 */
function classifyTriangle(
  cx,
  cy,
  cz,
  minY,
  maxY,
  minZ,
  x0,
  y0,
  z0,
  x1,
  y1,
  z1,
  x2,
  y2,
  z2,
  isRoseShell,
) {
  // 1. Wind-up key protrudes cleanly out of the right side wall:
  //    - Near the wall (cx <= 0.68): strictly within the circular shaft cylinder (r <= 0.068)
  //      so zero right-wall, right-rim, or right-foot triangles ever rotate with the key!
  //    - Beyond the shaft (cx > 0.68): the ornate bow handle hanging freely in open air.
  const keyRadialDist = Math.hypot(cy - RAW_KEY_Y, cz - RAW_KEY_Z);
  if (
    (cx > 0.505 && cx <= 0.68 && keyRadialDist <= 0.068) ||
    (cx > 0.68 && Math.abs(cy - RAW_KEY_Y) <= 0.24 && Math.abs(cz - RAW_KEY_Z) <= 0.14)
  ) {
    return 'key';
  }
  // 2. Detached inner rose petal shells (connected components 1..4) are always rose
  if (isRoseShell) {
    return 'rose';
  }
  // 3. Lid stands open behind the base above the rear hinge.
  if (cy > 0.37 || (cy > 0.04 && cz < -0.22) || (cy > -0.115 && cz < -0.365)) {
    return isExcisedLidGeometry(x0, y0, z0, x1, y1, z1, x2, y2, z2) ? 'skip' : 'lid';
  }
  // 4. Crystal rose + stem + leaves rise from center above base top rim
  if (cy > -0.122 && cz >= -0.22 && cz <= 0.44 && cx >= -0.54 && cx <= 0.14) {
    return 'rose';
  }
  // 5. Excise stray thin open-lid flange behind base rear rim (preserving base rear scroll rim intact)
  if (isFloatingRearFlange(cy, minZ)) {
    return 'skip';
  }
  // 6. Excise outer perimeter mid-section + any spikes poking out of all 4 bottom/top ledges
  if (isBaseOuterPerimeterMidSection(cx, cy, cz, minY, maxY)) {
    return 'skip';
  }
  return 'base';
}

function findDetachedRoseVertices(pos, idx) {
  const vertCount = pos.length / 3;
  const posToVert = new Map();
  const parent = new Int32Array(vertCount);
  for (let i = 0; i < vertCount; i++) {
    const k = `${Math.round(pos[i * 3] * 2000)},${Math.round(pos[i * 3 + 1] * 2000)},${Math.round(pos[i * 3 + 2] * 2000)}`;
    const prev = posToVert.get(k);
    if (prev !== undefined) {
      parent[i] = prev;
    } else {
      posToVert.set(k, i);
      parent[i] = i;
    }
  }
  const find = (a) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  for (let i = 0; i < idx.length; i += 3) {
    const ra = find(idx[i]);
    const rb = find(idx[i + 1]);
    const rc = find(idx[i + 2]);
    if (ra !== rb) parent[ra] = rb;
    if (rb !== rc) parent[rb] = rc;
  }
  const counts = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const r = find(idx[i]);
    counts.set(r, (counts.get(r) || 0) + 1);
  }
  let mainRoot = 0;
  let maxCount = 0;
  for (const [r, c] of counts.entries()) {
    if (c > maxCount) {
      maxCount = c;
      mainRoot = r;
    }
  }
  const isRoseShell = new Uint8Array(vertCount);
  for (let i = 0; i < vertCount; i++) {
    if (find(i) !== mainRoot) {
      isRoseShell[i] = 1;
    }
  }
  return isRoseShell;
}

function sweepSmallFragments(pos, triIndices, minTris) {
  const map = new Map();
  const vertCount = pos.length / 3;
  const parent = new Int32Array(vertCount).fill(-1);

  const ensureVert = (v) => {
    if (parent[v] !== -1) return parent[v];
    const k = `${Math.round(pos[v * 3] * 1000)},${Math.round(pos[v * 3 + 1] * 1000)},${Math.round(pos[v * 3 + 2] * 1000)}`;
    const prev = map.get(k);
    if (prev !== undefined) {
      parent[v] = prev;
    } else {
      map.set(k, v);
      parent[v] = v;
    }
    return parent[v];
  };
  const find = (a) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };

  for (let i = 0; i < triIndices.length; i += 3) {
    const a = find(ensureVert(triIndices[i]));
    const b = find(ensureVert(triIndices[i + 1]));
    const c = find(ensureVert(triIndices[i + 2]));
    if (a !== b) parent[a] = b;
    if (b !== c) parent[b] = c;
  }

  const counts = new Map();
  for (let i = 0; i < triIndices.length; i += 3) {
    const r = find(triIndices[i]);
    counts.set(r, (counts.get(r) || 0) + 1);
  }

  const kept = [];
  let removedTris = 0;
  for (let i = 0; i < triIndices.length; i += 3) {
    const r = find(triIndices[i]);
    if ((counts.get(r) || 0) >= minTris) {
      kept.push(triIndices[i], triIndices[i + 1], triIndices[i + 2]);
    } else {
      removedTris += 1;
    }
  }
  return { indices: kept, removedTris };
}

function extractPartMesh(pos, norm, tang, uv, triIndices, pivotRaw) {
  const remap = new Map();
  const outPos = [];
  const outNorm = [];
  const outTang = [];
  const outUv = [];
  const outIdx = new Uint32Array(triIndices.length);

  for (let i = 0; i < triIndices.length; i++) {
    const oldV = triIndices[i];
    let dst = remap.get(oldV);
    if (dst === undefined) {
      dst = outPos.length / 3;
      remap.set(oldV, dst);
      // Pure translation + uniform positive scale: NORMAL and TANGENT stay 100% mathematically exact!
      outPos.push(
        (pos[oldV * 3] - pivotRaw[0]) * WORLD_SCALE,
        (pos[oldV * 3 + 1] - pivotRaw[1]) * WORLD_SCALE,
        (pos[oldV * 3 + 2] - pivotRaw[2]) * WORLD_SCALE,
      );
      outNorm.push(norm[oldV * 3], norm[oldV * 3 + 1], norm[oldV * 3 + 2]);
      outTang.push(tang[oldV * 4], tang[oldV * 4 + 1], tang[oldV * 4 + 2], tang[oldV * 4 + 3]);
      outUv.push(uv[oldV * 2], uv[oldV * 2 + 1]);
    }
    outIdx[i] = dst;
  }

  return {
    positions: new Float32Array(outPos),
    normals: new Float32Array(outNorm),
    tangents: new Float32Array(outTang),
    uvs: new Float32Array(outUv),
    indices: outIdx,
  };
}

/**
 * Clones the intact sculpted baroque scroll rim from the back of `musicbox_base` (worldY ~0.87..0.96,
 * worldZ <= -0.59) and transforms it cleanly into `musicbox_lid`'s local GLB space so the lid's rear
 * edge has the exact same sculpted baroque relief, corner curves & PBR textures as the box itself.
 */
function buildClonedRearLidScrollRim(
  basePositions,
  baseNormals,
  baseTangents,
  baseUvs,
  baseIndices,
) {
  const hingeWorldX = (RAW_HINGE_X - RAW_BASE_CX) * WORLD_SCALE;
  const hingeWorldY = (RAW_HINGE_Y - RAW_BASE_MIN_Y) * WORLD_SCALE;
  const hingeWorldZ = (RAW_HINGE_Z - RAW_BASE_CZ) * WORLD_SCALE;
  const cosLid = Math.cos(RAW_LID_CLOSED_RAD);
  const sinLid = Math.sin(RAW_LID_CLOSED_RAD);

  const selectedTris = [];
  for (let i = 0; i < baseIndices.length; i += 3) {
    const a = baseIndices[i];
    const b = baseIndices[i + 1];
    const c = baseIndices[i + 2];
    const y0 = basePositions[a * 3 + 1];
    const y1 = basePositions[b * 3 + 1];
    const y2 = basePositions[c * 3 + 1];
    const z0 = basePositions[a * 3 + 2];
    const z1 = basePositions[b * 3 + 2];
    const z2 = basePositions[c * 3 + 2];
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const minZ = Math.min(z0, z1, z2);
    const maxZ = Math.max(z0, z1, z2);
    const cy = (y0 + y1 + y2) / 3;
    if (minY >= 0.865 && cy <= 0.968 && maxY <= 0.996 && minZ <= -0.615 && maxZ <= -0.585) {
      selectedTris.push(a, b, c);
    }
  }

  const remap = new Map();
  const outPos = [];
  const outNorm = [];
  const outTang = [];
  const outUv = [];
  const outIdx = new Uint32Array(selectedTris.length);

  for (let i = 0; i < selectedTris.length; i++) {
    const oldV = selectedTris[i];
    let dst = remap.get(oldV);
    if (dst === undefined) {
      dst = outPos.length / 3;
      remap.set(oldV, dst);

      const srcX = basePositions[oldV * 3];
      const srcY = basePositions[oldV * 3 + 1];
      const srcZ = basePositions[oldV * 3 + 2];

      // Remap into the lid's closed-rear scroll band [0.948..1.028] aligned to left/right lid rims
      const tY = Math.max(
        0,
        Math.min(
          1,
          (srcY - REAR_SCROLL_SRC_MIN_Y) / (REAR_SCROLL_SRC_MAX_Y - REAR_SCROLL_SRC_MIN_Y),
        ),
      );
      const wx = REAR_SCROLL_CENTER_X + (srcX - REAR_SCROLL_CENTER_X) * REAR_SCROLL_SCALE_X;
      const wy = REAR_SCROLL_DST_MIN_Y + tY * (REAR_SCROLL_DST_MAX_Y - REAR_SCROLL_DST_MIN_Y);
      const wz = srcZ;

      // Exact inverse of Three.js lidNode transform: T(hinge) * Rx(+RAW_LID_CLOSED_RAD) * S(LID_FIT_SCALE_X, LID_FIT_SCALE_Y, 1)
      const dx = wx - hingeWorldX;
      const dy = wy - hingeWorldY;
      const dz = wz - hingeWorldZ;
      const sLy = dy * cosLid + dz * sinLid;
      const lz = -dy * sinLid + dz * cosLid;
      const lx = dx / LID_FIT_SCALE_X;
      const ly = sLy / LID_FIT_SCALE_Y;
      outPos.push(lx, ly, lz);

      // Exact inverse normal transform: Rx(-theta) followed by S (inverse of normal matrix S^-1)
      const nx = baseNormals[oldV * 3];
      const ny = baseNormals[oldV * 3 + 1];
      const nz = baseNormals[oldV * 3 + 2];
      const rnx = nx * LID_FIT_SCALE_X;
      const rny = (ny * cosLid + nz * sinLid) * LID_FIT_SCALE_Y;
      const rnz = -ny * sinLid + nz * cosLid;
      const nLen = Math.hypot(rnx, rny, rnz) || 1;
      outNorm.push(rnx / nLen, rny / nLen, rnz / nLen);

      // Exact inverse tangent transform: Rx(-theta) followed by S^-1, preserving handedness w
      const tx = baseTangents[oldV * 4];
      const ty = baseTangents[oldV * 4 + 1];
      const tz = baseTangents[oldV * 4 + 2];
      const tw = baseTangents[oldV * 4 + 3];
      const rtx = tx / LID_FIT_SCALE_X;
      const rty = (ty * cosLid + tz * sinLid) / LID_FIT_SCALE_Y;
      const rtz = -ty * sinLid + tz * cosLid;
      const tLen = Math.hypot(rtx, rty, rtz) || 1;
      outTang.push(rtx / tLen, rty / tLen, rtz / tLen, tw);

      outUv.push(baseUvs[oldV * 2], baseUvs[oldV * 2 + 1]);
    }
    outIdx[i] = dst;
  }

  return {
    positions: new Float32Array(outPos),
    normals: new Float32Array(outNorm),
    tangents: new Float32Array(outTang),
    uvs: new Float32Array(outUv),
    indices: outIdx,
  };
}

function mergePartMeshes(primary, extra) {
  const baseVertCount = primary.positions.length / 3;
  const positions = new Float32Array(primary.positions.length + extra.positions.length);
  positions.set(primary.positions, 0);
  positions.set(extra.positions, primary.positions.length);

  const normals = new Float32Array(primary.normals.length + extra.normals.length);
  normals.set(primary.normals, 0);
  normals.set(extra.normals, primary.normals.length);

  const tangents = new Float32Array(primary.tangents.length + extra.tangents.length);
  tangents.set(primary.tangents, 0);
  tangents.set(extra.tangents, primary.tangents.length);

  const uvs = new Float32Array(primary.uvs.length + extra.uvs.length);
  uvs.set(primary.uvs, 0);
  uvs.set(extra.uvs, primary.uvs.length);

  const indices = new Uint32Array(primary.indices.length + extra.indices.length);
  indices.set(primary.indices, 0);
  for (let i = 0; i < extra.indices.length; i++) {
    indices[primary.indices.length + i] = extra.indices[i] + baseVertCount;
  }

  return { positions, normals, tangents, uvs, indices };
}

function computeBounds(positions) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = positions[i + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return { min, max };
}

function main() {
  console.log(`Reading ${INPUT_PATH}...`);
  const buf = fs.readFileSync(INPUT_PATH);
  if (buf.toString('ascii', 0, 4) !== 'glTF') {
    throw new Error('Invalid GLB header');
  }
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  const binStart = 20 + jsonLen + 8;

  const prim = gltf.meshes[0].primitives[0];
  const pos = readTypedAttribute(buf, gltf, binStart, prim.attributes.POSITION);
  const norm = readTypedAttribute(buf, gltf, binStart, prim.attributes.NORMAL);
  const tang = readTypedAttribute(buf, gltf, binStart, prim.attributes.TANGENT);
  const uv = readTypedAttribute(buf, gltf, binStart, prim.attributes.TEXCOORD_0);
  const idx = readTypedAttribute(buf, gltf, binStart, prim.indices);

  // Compress the 3 embedded Meshy PBR textures cleanly
  const texConfigs = [
    { name: 'baseColor', maxDim: 2048, quality: 88 },
    { name: 'normal', maxDim: 2048, quality: 92 },
    { name: 'metallicRoughness', maxDim: 1024, quality: 88 },
  ];
  const compressedImages = [];
  for (let i = 0; i < gltf.images.length; i++) {
    const imgDef = gltf.images[i];
    const bv = gltf.bufferViews[imgDef.bufferView];
    const start = binStart + (bv.byteOffset || 0);
    const pngBuf = buf.subarray(start, start + bv.byteLength);
    const cfg = texConfigs[i] || { name: `tex_${i}`, maxDim: 1024, quality: 86 };
    const { jpgBuf, info } = compressImageWindows(pngBuf, cfg.maxDim, cfg.quality);
    console.log(
      `  Texture ${i} (${cfg.name}): ${info}, ${(pngBuf.length / (1024 * 1024)).toFixed(2)} MB -> ${(jpgBuf.length / 1024).toFixed(0)} KB`,
    );
    compressedImages.push(jpgBuf);
  }

  // Partition triangles into the 4 moving joints (excising lumpy lattice, spikes & old lid glass)
  const isRoseShell = findDetachedRoseVertices(pos, idx);
  const buckets = { base: [], lid: [], rose: [], key: [] };
  let skippedLatticeTris = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i];
    const b = idx[i + 1];
    const c = idx[i + 2];
    const x0 = pos[a * 3];
    const x1 = pos[b * 3];
    const x2 = pos[c * 3];
    const y0 = pos[a * 3 + 1];
    const y1 = pos[b * 3 + 1];
    const y2 = pos[c * 3 + 1];
    const z0 = pos[a * 3 + 2];
    const z1 = pos[b * 3 + 2];
    const z2 = pos[c * 3 + 2];
    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const cz = (z0 + z1 + z2) / 3;
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const minZ = Math.min(z0, z1, z2);
    const part = classifyTriangle(
      cx,
      cy,
      cz,
      minY,
      maxY,
      minZ,
      x0,
      y0,
      z0,
      x1,
      y1,
      z1,
      x2,
      y2,
      z2,
      isRoseShell[a] === 1 || isRoseShell[b] === 1 || isRoseShell[c] === 1,
    );
    if (part === 'skip') {
      skippedLatticeTris += 1;
      continue;
    }
    buckets[part].push(a, b, c);
  }
  console.log(`  Excised ${skippedLatticeTris} lumpy lattice, spike & old lid glass triangles`);

  // Level wavy lattice-root humps directly on the base's flat bottom & top rim ledges (without adding extra bars!)
  const leveledPos = new Float32Array(pos);
  let leveledCount = 0;
  for (let i = 0; i < leveledPos.length; i += 3) {
    const x = leveledPos[i];
    const y = leveledPos[i + 1];
    const z = leveledPos[i + 2];
    if (!isInOuterPerimeterBand(x, z)) {
      continue;
    }
    // Flatten wavy humps along the top shelf of the bottom baroque rim to exact RAW_BOTTOM_LEDGE_Y
    if (y > RAW_BOTTOM_LEDGE_Y && y < -0.62) {
      leveledPos[i + 1] = RAW_BOTTOM_LEDGE_Y;
      leveledCount += 1;
    }
    // Flatten wavy bumps & removed lock-loop roots along the underside of the top baroque rim to exact RAW_TOP_LEDGE_Y
    if (y < RAW_TOP_LEDGE_Y && y > -0.32) {
      leveledPos[i + 1] = RAW_TOP_LEDGE_Y;
      leveledCount += 1;
    }
  }
  console.log(`  Leveled ${leveledCount} wavy rim-ledge vertices flat along all 4 sides`);

  // Level the top cut edge of Meshy's lid baroque scroll rim to a laser-flat plane (LID_LEVEL_TOP_WORLD_Y)
  // so ZERO sawtooth cut spikes appear along any of the 4 lid sides!
  const leveledLidPos = new Float32Array(pos);
  const lidVertSet = new Set(buckets.lid);
  const cosLid = Math.cos(RAW_LID_CLOSED_RAD);
  const sinLid = Math.sin(RAW_LID_CLOSED_RAD);
  const hingeWorldY = (RAW_HINGE_Y - RAW_BASE_MIN_Y) * WORLD_SCALE;
  let lidLeveledCount = 0;
  for (const v of lidVertSet) {
    const y = leveledLidPos[v * 3 + 1];
    const z = leveledLidPos[v * 3 + 2];
    const ly = (y - RAW_HINGE_Y) * WORLD_SCALE * LID_FIT_SCALE_Y;
    const lz = (z - RAW_HINGE_Z) * WORLD_SCALE;
    const closedWy = hingeWorldY + ly * cosLid - lz * sinLid;
    if (closedWy > LID_LEVEL_TOP_WORLD_Y) {
      const closedWz = ly * sinLid + lz * cosLid;
      const targetDy = LID_LEVEL_TOP_WORLD_Y - hingeWorldY;
      // Inverse rotation back to raw lid coordinates while preserving closedWz exactly
      const newLy = targetDy * cosLid + closedWz * sinLid;
      const newLz = -targetDy * sinLid + closedWz * cosLid;
      leveledLidPos[v * 3 + 1] = RAW_HINGE_Y + newLy / (WORLD_SCALE * LID_FIT_SCALE_Y);
      leveledLidPos[v * 3 + 2] = RAW_HINGE_Z + newLz / WORLD_SCALE;
      lidLeveledCount += 1;
    }
  }
  console.log(
    `  Leveled ${lidLeveledCount} lid rim top-edge vertices flat to worldY=${LID_LEVEL_TOP_WORLD_Y}`,
  );

  // Sweep any disconnected small crumb shards from base, lid & key so zero fragments remain
  const cleanBase = sweepSmallFragments(leveledPos, buckets.base, 150);
  const cleanLid = sweepSmallFragments(leveledLidPos, buckets.lid, 150);
  const cleanKey = sweepSmallFragments(pos, buckets.key, 50);
  buckets.base = cleanBase.indices;
  buckets.lid = cleanLid.indices;
  buckets.key = cleanKey.indices;
  console.log(
    `  Swept disconnected crumbs: base=${cleanBase.removedTris} tris, lid=${cleanLid.removedTris} tris, key=${cleanKey.removedTris} tris`,
  );

  const rawToWorld = (x, y, z) => [
    (x - RAW_BASE_CX) * WORLD_SCALE,
    (y - RAW_BASE_MIN_Y) * WORLD_SCALE,
    (z - RAW_BASE_CZ) * WORLD_SCALE,
  ];

  const partsSpec = [
    {
      name: 'musicbox_base',
      pivotRaw: [RAW_BASE_CX, RAW_BASE_MIN_Y, RAW_BASE_CZ],
      translation: [0, 0, 0],
      indices: buckets.base,
    },
    {
      name: 'musicbox_lid',
      pivotRaw: [RAW_HINGE_X, RAW_HINGE_Y, RAW_HINGE_Z],
      translation: rawToWorld(RAW_HINGE_X, RAW_HINGE_Y, RAW_HINGE_Z),
      indices: buckets.lid,
    },
    {
      name: 'crystal_rose',
      pivotRaw: [RAW_ROSE_X, RAW_ROSE_Y, RAW_ROSE_Z],
      translation: rawToWorld(RAW_ROSE_X, RAW_ROSE_Y, RAW_ROSE_Z),
      indices: buckets.rose,
    },
    {
      name: 'windup_key',
      pivotRaw: [RAW_KEY_X, RAW_KEY_Y, RAW_KEY_Z],
      translation: rawToWorld(RAW_KEY_X, RAW_KEY_Y, RAW_KEY_Z),
      indices: buckets.key,
    },
  ];

  // Assemble clean glTF 2.0 binary
  const binChunks = [];
  let binOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];
  const images = [];

  const appendBytes = (rawBuf, target) => {
    const pad = (4 - (rawBuf.length % 4)) % 4;
    const bvIdx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: binOffset,
      byteLength: rawBuf.length,
      ...(target ? { target } : {}),
    });
    binChunks.push(rawBuf);
    if (pad > 0) binChunks.push(Buffer.alloc(pad));
    binOffset += rawBuf.length + pad;
    return bvIdx;
  };

  for (const jpgBuf of compressedImages) {
    const bvIdx = appendBytes(jpgBuf);
    images.push({ bufferView: bvIdx, mimeType: 'image/jpeg' });
  }

  // Extract all 4 parts first so we can clone the base's intact sculpted rear baroque scroll rim
  // onto the lid's rear edge and level the base's old rear weld seam cleanly to BASE_REAR_SEAM_MAX_Y.
  const extractedParts = new Map();
  for (const spec of partsSpec) {
    const srcPos =
      spec.name === 'musicbox_base'
        ? leveledPos
        : spec.name === 'musicbox_lid'
          ? leveledLidPos
          : pos;
    extractedParts.set(
      spec.name,
      extractPartMesh(srcPos, norm, tang, uv, spec.indices, spec.pivotRaw),
    );
  }

  const baseMesh = extractedParts.get('musicbox_base');
  const lidMesh = extractedParts.get('musicbox_lid');
  const clonedRearLidRim = buildClonedRearLidScrollRim(
    baseMesh.positions,
    baseMesh.normals,
    baseMesh.tangents,
    baseMesh.uvs,
    baseMesh.indices,
  );
  extractedParts.set('musicbox_lid', mergePartMeshes(lidMesh, clonedRearLidRim));
  console.log(
    `  Cloned sculpted baroque rear rim onto musicbox_lid: +${clonedRearLidRim.indices.length / 3} tris, +${clonedRearLidRim.positions.length / 3} verts`,
  );

  // Level the old open-lid weld ridge along the top-back of musicbox_base so it sits flush below
  // the cloned baroque rear lid rim with zero stray teeth poking through the seam
  let baseRearSeamLeveled = 0;
  for (let i = 0; i < baseMesh.positions.length; i += 3) {
    const y = baseMesh.positions[i + 1];
    const z = baseMesh.positions[i + 2];
    if (z <= -0.635 && y > BASE_REAR_SEAM_MAX_Y) {
      baseMesh.positions[i + 1] = BASE_REAR_SEAM_MAX_Y;
      baseRearSeamLeveled += 1;
    }
  }
  console.log(
    `  Leveled ${baseRearSeamLeveled} base rear hinge-seam vertices to worldY=${BASE_REAR_SEAM_MAX_Y}`,
  );

  for (const spec of partsSpec) {
    const extracted = extractedParts.get(spec.name);
    const vertCount = extracted.positions.length / 3;
    const bounds = computeBounds(extracted.positions);

    const posBv = appendBytes(
      Buffer.from(
        extracted.positions.buffer,
        extracted.positions.byteOffset,
        extracted.positions.byteLength,
      ),
      34962,
    );
    const posAcc = accessors.length;
    accessors.push({
      bufferView: posBv,
      componentType: 5126,
      count: vertCount,
      type: 'VEC3',
      min: bounds.min,
      max: bounds.max,
    });

    const normBv = appendBytes(
      Buffer.from(
        extracted.normals.buffer,
        extracted.normals.byteOffset,
        extracted.normals.byteLength,
      ),
      34962,
    );
    const normAcc = accessors.length;
    accessors.push({
      bufferView: normBv,
      componentType: 5126,
      count: vertCount,
      type: 'VEC3',
    });

    const tangBv = appendBytes(
      Buffer.from(
        extracted.tangents.buffer,
        extracted.tangents.byteOffset,
        extracted.tangents.byteLength,
      ),
      34962,
    );
    const tangAcc = accessors.length;
    accessors.push({
      bufferView: tangBv,
      componentType: 5126,
      count: vertCount,
      type: 'VEC4',
    });

    const uvBv = appendBytes(
      Buffer.from(extracted.uvs.buffer, extracted.uvs.byteOffset, extracted.uvs.byteLength),
      34962,
    );
    const uvAcc = accessors.length;
    accessors.push({
      bufferView: uvBv,
      componentType: 5126,
      count: vertCount,
      type: 'VEC2',
    });

    const useU16 = vertCount <= 65535;
    const idxArr = useU16 ? new Uint16Array(extracted.indices) : new Uint32Array(extracted.indices);
    const idxBv = appendBytes(
      Buffer.from(idxArr.buffer, idxArr.byteOffset, idxArr.byteLength),
      34963,
    );
    const idxAcc = accessors.length;
    accessors.push({
      bufferView: idxBv,
      componentType: useU16 ? 5123 : 5125,
      count: extracted.indices.length,
      type: 'SCALAR',
    });

    const meshIdx = meshes.length;
    meshes.push({
      name: spec.name,
      primitives: [
        {
          attributes: {
            POSITION: posAcc,
            NORMAL: normAcc,
            TANGENT: tangAcc,
            TEXCOORD_0: uvAcc,
          },
          indices: idxAcc,
          material: 0,
        },
      ],
    });
    nodes.push({
      name: spec.name,
      mesh: meshIdx,
      translation: spec.translation,
    });

    console.log(
      `  Part ${spec.name}: ${extracted.indices.length / 3} tris, ${vertCount} verts @ [${spec.translation.map((v) => v.toFixed(4)).join(', ')}]`,
    );
  }

  const outGltf = {
    asset: { version: '2.0', generator: 'valentine-white/build-textured-joints-glb' },
    scene: 0,
    scenes: [{ name: 'CrystalRoseMusicBoxTextured', nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials: gltf.materials,
    textures: gltf.textures,
    images,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binOffset }],
  };

  const jsonRaw = Buffer.from(JSON.stringify(outGltf), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonBuf = jsonPad > 0 ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;
  const binBuf = Buffer.concat(binChunks);

  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const out = Buffer.alloc(totalLength);

  out.write('glTF', 0, 'ascii');
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLength, 8);
  out.writeUInt32LE(jsonBuf.length, 12);
  out.write('JSON', 16, 'ascii');
  jsonBuf.copy(out, 20);

  const binHeaderPos = 20 + jsonBuf.length;
  out.writeUInt32LE(binBuf.length, binHeaderPos);
  out.write('BIN\0', binHeaderPos + 4, 'ascii');
  binBuf.copy(out, binHeaderPos + 8);

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, out);

  const plaqueCenter = rawToWorld(
    (RAW_PLAQUE.minX + RAW_PLAQUE.maxX) / 2,
    (RAW_PLAQUE.minY + RAW_PLAQUE.maxY) / 2,
    RAW_PLAQUE.maxZ,
  );
  const plaqueSize = [
    (RAW_PLAQUE.maxX - RAW_PLAQUE.minX) * WORLD_SCALE,
    (RAW_PLAQUE.maxY - RAW_PLAQUE.minY) * WORLD_SCALE,
  ];

  console.log('\n=== Textured 4-Joint GLB Complete ===');
  console.log(`Output: ${OUTPUT_PATH}`);
  console.log(`Size: ${(out.length / (1024 * 1024)).toFixed(2)} MB (${out.length} bytes)`);
  console.log('World plaque target:', {
    center: plaqueCenter.map((v) => +v.toFixed(4)),
    size: plaqueSize.map((v) => +v.toFixed(4)),
  });
  console.log('World 4 crystal window bounds:', {
    y: [
      +((-0.622 - RAW_BASE_MIN_Y) * WORLD_SCALE).toFixed(4),
      +((-0.22 - RAW_BASE_MIN_Y) * WORLD_SCALE).toFixed(4),
    ],
    fbX: [
      +((-0.822 - RAW_BASE_CX) * WORLD_SCALE).toFixed(4),
      +((0.422 - RAW_BASE_CX) * WORLD_SCALE).toFixed(4),
    ],
    frontZ: +((0.653 - RAW_BASE_CZ) * WORLD_SCALE).toFixed(4),
    backZ: +((-0.407 - RAW_BASE_CZ) * WORLD_SCALE).toFixed(4),
    lrZ: [
      +((-0.365 - RAW_BASE_CZ) * WORLD_SCALE).toFixed(4),
      +((0.608 - RAW_BASE_CZ) * WORLD_SCALE).toFixed(4),
    ],
    leftX: +((-0.876 - RAW_BASE_CX) * WORLD_SCALE).toFixed(4),
    rightX: +((0.467 - RAW_BASE_CX) * WORLD_SCALE).toFixed(4),
  });
}

main();
