import * as THREE from 'three';

/**
 * Builds a single shared plump, jewel-cut 5-pointed double-pyramid crystal star geometry (20 diamond
 * triangular facets with crisp flat normals so every star displays a bold, unmistakable 5-point
 * faceted silhouette matching Mockup 3).
 */
export function createFacetedCrystalStarGeometry(
  outerRadius = 0.275,
  innerRadius = 0.132,
  depth = 0.095,
): THREE.BufferGeometry {
  const points = 5;
  const totalRimVerts = points * 2;
  const rim: [number, number][] = [];

  for (let i = 0; i < totalRimVerts; i += 1) {
    // Start top point straight up at +Y (PI / 2)
    const angle = Math.PI / 2 + (i / totalRimVerts) * Math.PI * 2;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    rim.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }

  const positions: number[] = [];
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
  ): void => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  for (let i = 0; i < totalRimVerts; i += 1) {
    const [x0, y0] = rim[i]!;
    const [x1, y1] = rim[(i + 1) % totalRimVerts]!;
    // Front pyramid facet (outward normal +Z)
    pushTri(0, 0, depth, x0, y0, 0, x1, y1, 0);
    // Back pyramid facet (outward normal -Z)
    pushTri(0, 0, -depth, x1, y1, 0, x0, y0, 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
