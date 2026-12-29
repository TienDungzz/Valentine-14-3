import { describe, expect, it } from 'vitest';
import { parseAssetsManifest } from './manifest';

describe('parseAssetsManifest', () => {
  it('parses a valid manifest containing the unified split music box GLB', () => {
    const manifest = parseAssetsManifest({
      version: 1,
      project: 'valentine-white-14-03',
      assets: [
        {
          id: 'musicbox-split',
          url: '/models/music-box/musicbox-split.glb',
          triangles: 81490,
          sizeBytes: 2715676,
        },
      ],
    });

    expect(manifest.version).toBe(1);
    expect(manifest.assets).toHaveLength(1);
    expect(manifest.assets[0]?.id).toBe('musicbox-split');
  });

  it('rejects unsafe external URLs or path traversal', () => {
    expect(() =>
      parseAssetsManifest({
        version: 1,
        project: 'valentine-white-14-03',
        assets: [
          {
            id: 'musicbox-split',
            url: 'https://evil.example/musicbox-split.glb',
            triangles: 81490,
            sizeBytes: 1000,
          },
        ],
      }),
    ).toThrow(/Invalid relative GLB url/);
  });

  it('rejects manifests missing the required music box asset', () => {
    expect(() =>
      parseAssetsManifest({
        version: 1,
        project: 'valentine-white-14-03',
        assets: [],
      }),
    ).toThrow(/Missing required asset/);
  });
});
