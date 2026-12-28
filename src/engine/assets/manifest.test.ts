import { describe, expect, it } from 'vitest';
import { parseAssetsManifest } from './manifest';

describe('parseAssetsManifest', () => {
  it('parses a valid manifest containing all 3 required music box GLBs', () => {
    const manifest = parseAssetsManifest({
      version: 1,
      project: 'valentine-white-14-03',
      assets: [
        {
          id: 'musicbox-base',
          url: '/models/music-box/musicbox-base.glb',
          triangles: 18000,
          sizeBytes: 1885412,
        },
        {
          id: 'crystal-rose',
          url: '/models/music-box/crystal-rose.glb',
          triangles: 18000,
          sizeBytes: 1870324,
        },
        {
          id: 'windup-key',
          url: '/models/music-box/windup-key.glb',
          triangles: 5000,
          sizeBytes: 492884,
        },
      ],
    });

    expect(manifest.version).toBe(1);
    expect(manifest.assets).toHaveLength(3);
  });

  it('rejects unsafe external URLs or path traversal', () => {
    expect(() =>
      parseAssetsManifest({
        version: 1,
        project: 'valentine-white-14-03',
        assets: [
          {
            id: 'musicbox-base',
            url: 'https://evil.example/base.glb',
            triangles: 18000,
            sizeBytes: 1000,
          },
          {
            id: 'crystal-rose',
            url: '/models/music-box/crystal-rose.glb',
            triangles: 18000,
            sizeBytes: 1000,
          },
          {
            id: 'windup-key',
            url: '/models/music-box/windup-key.glb',
            triangles: 5000,
            sizeBytes: 1000,
          },
        ],
      }),
    ).toThrow(/Invalid relative GLB url/);
  });

  it('rejects manifests missing any required music box asset', () => {
    expect(() =>
      parseAssetsManifest({
        version: 1,
        project: 'valentine-white-14-03',
        assets: [
          {
            id: 'musicbox-base',
            url: '/models/music-box/musicbox-base.glb',
            triangles: 18000,
            sizeBytes: 1000,
          },
        ],
      }),
    ).toThrow(/Missing required asset/);
  });
});
