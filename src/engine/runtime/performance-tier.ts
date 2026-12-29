export type PerformanceTier = 'high' | 'medium' | 'low';

export interface PerformanceProfile {
  readonly tier: PerformanceTier;
  readonly maxDpr: number;
  readonly skyStarCount: number;
  readonly crystalDustCount: number;
  readonly driftingPetalCount: number;
  readonly shadowMapSize: number;
  readonly bloomScale: number;
}

interface NavigatorWithHints {
  readonly hardwareConcurrency?: number;
  readonly deviceMemory?: number;
}

const PROFILES: Readonly<Record<PerformanceTier, PerformanceProfile>> = {
  high: {
    tier: 'high',
    maxDpr: 2,
    skyStarCount: 380,
    crystalDustCount: 70,
    driftingPetalCount: 9,
    shadowMapSize: 1024,
    bloomScale: 1,
  },
  medium: {
    tier: 'medium',
    maxDpr: 1.5,
    skyStarCount: 220,
    crystalDustCount: 42,
    driftingPetalCount: 5,
    shadowMapSize: 512,
    bloomScale: 0.75,
  },
  low: {
    tier: 'low',
    maxDpr: 1.25,
    skyStarCount: 140,
    crystalDustCount: 26,
    driftingPetalCount: 3,
    shadowMapSize: 512,
    bloomScale: 0.5,
  },
};

export function resolvePerformanceTier(
  isCompact: boolean,
  hints?: NavigatorWithHints,
): PerformanceTier {
  const nav =
    hints ?? (typeof navigator !== 'undefined' ? (navigator as unknown as NavigatorWithHints) : {});
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 8;
  const memoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;

  if ((isCompact && (cores <= 4 || memoryGb <= 4)) || cores <= 2 || memoryGb <= 2) {
    return 'low';
  }
  if (isCompact || cores <= 4 || memoryGb <= 4) {
    return 'medium';
  }
  return 'high';
}

export function getPerformanceProfile(
  isCompact: boolean,
  hints?: NavigatorWithHints,
): PerformanceProfile {
  return PROFILES[resolvePerformanceTier(isCompact, hints)];
}
