export const REQUIRED_MUSIC_BOX_ASSET_IDS = [
  'musicbox-base',
  'crystal-rose',
  'windup-key',
] as const;

export type MusicBoxAssetId = (typeof REQUIRED_MUSIC_BOX_ASSET_IDS)[number];

export interface ManifestAssetEntry {
  readonly id: MusicBoxAssetId;
  readonly url: string;
  readonly triangles: number;
  readonly sizeBytes: number;
}

export interface AssetsManifest {
  readonly version: number;
  readonly project: string;
  readonly assets: readonly ManifestAssetEntry[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidRelativeAssetUrl(url: string): boolean {
  if (!url.startsWith('/') || url.startsWith('//') || url.includes('..')) {
    return false;
  }
  return url.endsWith('.glb');
}

function isRequiredAssetId(id: string): id is MusicBoxAssetId {
  return (REQUIRED_MUSIC_BOX_ASSET_IDS as readonly string[]).includes(id);
}

export function parseAssetsManifest(raw: unknown): AssetsManifest {
  if (!isRecord(raw)) {
    throw new Error('Assets manifest must be a JSON object.');
  }

  const version = raw['version'];
  const project = raw['project'];
  const assetsRaw = raw['assets'];

  if (version !== 1) {
    throw new Error('Unsupported assets manifest version.');
  }
  if (typeof project !== 'string' || project.trim().length === 0) {
    throw new Error('Assets manifest project must be a non-empty string.');
  }
  if (!Array.isArray(assetsRaw)) {
    throw new Error('Assets manifest assets field must be an array.');
  }

  const assets: ManifestAssetEntry[] = [];
  const seenIds = new Set<string>();

  for (const item of assetsRaw) {
    if (!isRecord(item)) {
      throw new Error('Each asset entry must be an object.');
    }
    const id = item['id'];
    const url = item['url'];
    const triangles = item['triangles'];
    const sizeBytes = item['sizeBytes'];

    if (typeof id !== 'string' || !isRequiredAssetId(id)) {
      continue;
    }
    if (seenIds.has(id)) {
      throw new Error(`Duplicate asset id in manifest: ${id}`);
    }
    if (typeof url !== 'string' || !isValidRelativeAssetUrl(url)) {
      throw new Error(`Invalid relative GLB url for asset: ${id}`);
    }
    if (typeof triangles !== 'number' || !Number.isFinite(triangles) || triangles <= 0) {
      throw new Error(`Invalid triangles count for asset: ${id}`);
    }
    if (typeof sizeBytes !== 'number' || !Number.isFinite(sizeBytes) || sizeBytes <= 0) {
      throw new Error(`Invalid sizeBytes for asset: ${id}`);
    }

    seenIds.add(id);
    assets.push({ id, url, triangles, sizeBytes });
  }

  for (const requiredId of REQUIRED_MUSIC_BOX_ASSET_IDS) {
    if (!seenIds.has(requiredId)) {
      throw new Error(`Missing required asset in manifest: ${requiredId}`);
    }
  }

  return { version, project, assets };
}
