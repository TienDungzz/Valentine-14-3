import { describe, expect, it } from 'vitest';
import { getPerformanceProfile, resolvePerformanceTier } from './performance-tier';

describe('resolvePerformanceTier & getPerformanceProfile', () => {
  it('selects high tier for capable desktop hardware', () => {
    expect(resolvePerformanceTier(false, { hardwareConcurrency: 8, deviceMemory: 16 })).toBe(
      'high',
    );
    const profile = getPerformanceProfile(false, { hardwareConcurrency: 8, deviceMemory: 16 });
    expect(profile.maxDpr).toBe(2);
    expect(profile.skyStarCount).toBe(380);
  });

  it('selects medium tier for standard compact mobile devices', () => {
    expect(resolvePerformanceTier(true, { hardwareConcurrency: 6, deviceMemory: 6 })).toBe(
      'medium',
    );
    const profile = getPerformanceProfile(true, { hardwareConcurrency: 6, deviceMemory: 6 });
    expect(profile.maxDpr).toBe(1.5);
    expect(profile.shadowMapSize).toBe(512);
  });

  it('selects low tier for constrained mobile or low-core/low-RAM devices', () => {
    expect(resolvePerformanceTier(true, { hardwareConcurrency: 4, deviceMemory: 4 })).toBe('low');
    expect(resolvePerformanceTier(false, { hardwareConcurrency: 2, deviceMemory: 8 })).toBe('low');
    const profile = getPerformanceProfile(true, { hardwareConcurrency: 4, deviceMemory: 3 });
    expect(profile.maxDpr).toBe(1.25);
    expect(profile.crystalDustCount).toBe(26);
    expect(profile.driftingPetalCount).toBe(3);
  });
});
