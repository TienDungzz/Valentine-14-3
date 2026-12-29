import { describe, expect, it } from 'vitest';
import { WINDUP_STAR_BATCHES } from '@/shared/config';
import { computeHeartStarLayout } from './heart-layout';

describe('computeHeartStarLayout (14-star symmetrical heart)', () => {
  it('produces 14 stars with exact mirror symmetry (1 top + 6 left + 1 bottom + 6 right)', () => {
    for (const isCompact of [false, true]) {
      const layout = computeHeartStarLayout(isCompact);
      expect(layout).toHaveLength(14);

      const topDip = layout[0]!;
      const bottomTip = layout[7]!;
      expect(topDip.id).toBe('star-01');
      expect(bottomTip.id).toBe('star-08');
      expect(topDip.position[0]).toBe(0);
      expect(bottomTip.position[0]).toBe(0);
      expect(topDip.position[1]).toBeGreaterThan(bottomTip.position[1]);

      // Verify all 6 left/right pairs satisfy exact mirror symmetry (±dx, equal y & z)
      for (let offset = 1; offset <= 6; offset += 1) {
        const left = layout[offset]!;
        const right = layout[14 - offset]!;
        expect(left.position[0]).toBeLessThan(0);
        expect(right.position[0]).toBeGreaterThan(0);
        expect(left.position[0]).toBeCloseTo(-right.position[0], 6);
        expect(left.position[1]).toBeCloseTo(right.position[1], 6);
        expect(left.position[2]).toBeCloseTo(right.position[2], 6);
      }
    }
  });

  it('partitions stars across the 3 windup waves matching 4 + 5 + 5 = 14', () => {
    const layout = computeHeartStarLayout(false);
    const counts = [
      layout.filter((s) => s.wave === 1).length,
      layout.filter((s) => s.wave === 2).length,
      layout.filter((s) => s.wave === 3).length,
    ];
    expect(counts).toEqual([...WINDUP_STAR_BATCHES]);
  });
});
