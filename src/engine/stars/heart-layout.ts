import { STAR_IDS, type StarId, type WindupStep } from '@/domain/messages';

export interface HeartStarNode {
  readonly id: StarId;
  readonly order: number;
  readonly wave: WindupStep;
  readonly waveOrder: number;
  readonly position: readonly [number, number, number];
}

// Canonical 14-star heart coordinates around x = 0, positioned cleanly in the upper night sky
// well above the open crystal music box lid (box lid tops out at y ~ 2.28):
//   - star-01: top center dip (x = 0)
//   - star-02..star-07: 6 left-wing stars (top lobe -> lower side)
//   - star-08: bottom center tip (x = 0, y = 3.82 -> clear starry gap above the miniature box)
//   - star-09..star-14: 6 exact mirror right-wing stars (lower side -> top lobe)
// Guarantees 1 + 6 + 1 + 6 = 14 with exact mirror symmetry (±dx, y).
interface RawHeartSpec {
  readonly id: StarId;
  readonly dx: number;
  readonly y: number;
  readonly dz: number;
  readonly wave: WindupStep;
  readonly waveOrder: number;
}

const CANONICAL_HEART_SPECS: readonly RawHeartSpec[] = [
  // Top center dip (Wave 3 crowns the heart)
  { id: 'star-01', dx: 0, y: 8.12, dz: 0.08, wave: 3, waveOrder: 0 },
  // Left wing (top lobe -> bottom approach)
  { id: 'star-02', dx: -1.36, y: 8.92, dz: -0.06, wave: 3, waveOrder: 1 },
  { id: 'star-03', dx: -2.76, y: 8.22, dz: -0.14, wave: 3, waveOrder: 3 },
  { id: 'star-04', dx: -3.32, y: 7.02, dz: -0.1, wave: 2, waveOrder: 1 },
  { id: 'star-05', dx: -2.76, y: 5.88, dz: -0.04, wave: 2, waveOrder: 3 },
  { id: 'star-06', dx: -1.94, y: 4.98, dz: 0.0, wave: 1, waveOrder: 0 },
  { id: 'star-07', dx: -1.02, y: 4.32, dz: 0.06, wave: 1, waveOrder: 2 },
  // Bottom center tip (well above the open crystal music box lid)
  { id: 'star-08', dx: 0, y: 3.82, dz: 0.1, wave: 2, waveOrder: 0 },
  // Exact mirror right wing (bottom approach -> top lobe)
  { id: 'star-09', dx: 1.02, y: 4.32, dz: 0.06, wave: 1, waveOrder: 3 },
  { id: 'star-10', dx: 1.94, y: 4.98, dz: 0.0, wave: 1, waveOrder: 1 },
  { id: 'star-11', dx: 2.76, y: 5.88, dz: -0.04, wave: 2, waveOrder: 4 },
  { id: 'star-12', dx: 3.32, y: 7.02, dz: -0.1, wave: 2, waveOrder: 2 },
  { id: 'star-13', dx: 2.76, y: 8.22, dz: -0.14, wave: 3, waveOrder: 4 },
  { id: 'star-14', dx: 1.36, y: 8.92, dz: -0.06, wave: 3, waveOrder: 2 },
];

export function computeHeartStarLayout(isCompact: boolean): readonly HeartStarNode[] {
  const scaleX = isCompact ? 0.78 : 1.0;
  const scaleY = isCompact ? 0.88 : 1.0;
  const baseYOffset = isCompact ? 0.62 : 0.0;
  const anchorY = 3.82;

  return CANONICAL_HEART_SPECS.map((spec, index) => {
    const expectedId = STAR_IDS[index];
    if (expectedId !== spec.id) {
      throw new Error(`Heart layout star order mismatch at index ${index}`);
    }
    const scaledY = anchorY + (spec.y - anchorY) * scaleY + baseYOffset;
    return {
      id: spec.id,
      order: index + 1,
      wave: spec.wave,
      waveOrder: spec.waveOrder,
      position: [spec.dx * scaleX, scaledY, spec.dz] as const,
    };
  });
}
