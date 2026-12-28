import type * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { parseAssetsManifest, type AssetsManifest, type MusicBoxAssetId } from './manifest';

export interface LoadedMusicBoxAssets {
  readonly base: THREE.Group;
  readonly rose: THREE.Group;
  readonly key: THREE.Group;
}

const MANIFEST_URL = '/assets-manifest.json';

export class MusicBoxAssetLoader {
  private readonly gltfLoader = new GLTFLoader();
  private readonly cache = new Map<MusicBoxAssetId, GLTF>();
  private manifestPromise: Promise<AssetsManifest> | null = null;
  private disposed = false;

  async loadAll(): Promise<LoadedMusicBoxAssets> {
    if (this.disposed) {
      throw new Error('Asset loader has been disposed.');
    }

    const manifest = await this.loadManifest();
    const entries = new Map(manifest.assets.map((entry) => [entry.id, entry.url]));

    const [baseGltf, roseGltf, keyGltf] = await Promise.all([
      this.loadGlb('musicbox-base', entries.get('musicbox-base')!),
      this.loadGlb('crystal-rose', entries.get('crystal-rose')!),
      this.loadGlb('windup-key', entries.get('windup-key')!),
    ]);

    if (this.disposed) {
      throw new Error('Asset loader disposed during load.');
    }

    return {
      base: baseGltf.scene.clone(true),
      rose: roseGltf.scene.clone(true),
      key: keyGltf.scene.clone(true),
    };
  }

  dispose(): void {
    this.disposed = true;
    for (const gltf of this.cache.values()) {
      gltf.scene.traverse((object) => {
        if ('geometry' in object && object.geometry) {
          (object.geometry as THREE.BufferGeometry).dispose();
        }
        if ('material' in object && object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const mat of materials as THREE.Material[]) {
            disposeMaterialWithTextures(mat);
          }
        }
      });
    }
    this.cache.clear();
    this.manifestPromise = null;
  }

  private async loadManifest(): Promise<AssetsManifest> {
    if (!this.manifestPromise) {
      this.manifestPromise = fetch(MANIFEST_URL).then(async (response) => {
        if (!response.ok) {
          throw new Error(`Failed to fetch assets manifest (${response.status}).`);
        }
        const raw: unknown = await response.json();
        return parseAssetsManifest(raw);
      });
    }
    try {
      return await this.manifestPromise;
    } catch (error) {
      this.manifestPromise = null;
      throw error;
    }
  }

  private async loadGlb(id: MusicBoxAssetId, url: string): Promise<GLTF> {
    const cached = this.cache.get(id);
    if (cached) {
      return cached;
    }
    const gltf = await this.gltfLoader.loadAsync(url);
    if (!this.disposed) {
      this.cache.set(id, gltf);
    }
    return gltf;
  }
}

function disposeMaterialWithTextures(material: THREE.Material): void {
  const textureKeys = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'emissiveMap',
    'aoMap',
  ] as const;

  const record = material as unknown as Record<string, unknown>;
  for (const key of textureKeys) {
    const value = record[key];
    if (value && typeof value === 'object' && 'dispose' in value) {
      (value as { dispose: () => void }).dispose();
    }
  }
  material.dispose();
}
