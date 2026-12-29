import * as THREE from 'three';
import type { StarId, WindupStep } from '@/domain/messages';
import { STORY_TIMINGS } from '@/shared/config';
import { MusicBoxAssetLoader } from '../assets';
import { CameraRig } from '../camera';
import {
  createCrystalTable,
  createSpringAtmosphere,
  type CrystalTableController,
  type SpringAtmosphereController,
} from '../effects';
import { createMusicBoxAssembly, type MusicBoxAssembly } from '../music-box';
import { RenderLoop, WebGLRuntime } from '../runtime';
import type { MusicBoxLidPreviewPose, StoryEngineAdapter } from '../types';

const DEG_TO_RAD = Math.PI / 180;

const STEP_TARGET_ANGLES: Record<WindupStep, { lidRad: number; glow: number; spin: number }> = {
  1: { lidRad: 30 * DEG_TO_RAD, glow: 1.45, spin: 0.25 },
  2: { lidRad: 95 * DEG_TO_RAD, glow: 2.1, spin: 0.65 },
  3: { lidRad: 95 * DEG_TO_RAD, glow: 2.7, spin: 0.95 },
};

interface ActiveAnimation {
  elapsed: number;
  duration: number;
  onProgress: (t: number) => void;
  resolve: () => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createStoryEngine(container: HTMLElement): StoryEngineAdapter {
  const assetLoader = new MusicBoxAssetLoader();
  let cameraRig: CameraRig | null = null;
  let table: CrystalTableController | null = null;
  let atmosphere: SpringAtmosphereController | null = null;
  let musicBox: MusicBoxAssembly | null = null;
  let activeAnim: ActiveAnimation | null = null;
  let currentLidAngle = 0;
  let currentKeyAngle = 0;
  let currentGlow = 1.0;
  let disposed = false;

  const runtime = new WebGLRuntime(container, (viewport) => {
    cameraRig?.resize(viewport);
  });

  const initialViewport = runtime.getViewportSize();
  cameraRig = new CameraRig(initialViewport, runtime.renderer.domElement);
  cameraRig.setPreset('home', true);

  table = createCrystalTable();
  runtime.scene.add(table.group);

  atmosphere = createSpringAtmosphere(initialViewport.isCompact);
  runtime.scene.add(atmosphere.group);

  const handlePointerMove = (event: PointerEvent): void => {
    if (!cameraRig) {
      return;
    }
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    cameraRig.setPointerNormalized(nx, ny);
  };
  window.addEventListener('pointermove', handlePointerMove, { passive: true });

  const renderLoop = new RenderLoop((deltaSeconds, elapsedSeconds) => {
    if (activeAnim) {
      activeAnim.elapsed += deltaSeconds;
      const rawT =
        activeAnim.duration <= 0 ? 1 : Math.min(1, activeAnim.elapsed / activeAnim.duration);
      activeAnim.onProgress(easeInOutCubic(rawT));
      if (rawT >= 1) {
        const done = activeAnim;
        activeAnim = null;
        done.resolve();
      }
    }

    musicBox?.update(deltaSeconds);
    atmosphere?.update(deltaSeconds, elapsedSeconds);
    cameraRig?.update(deltaSeconds);

    if (cameraRig) {
      runtime.render(cameraRig.camera);
    }
  });

  const cancelActiveAnimation = (): void => {
    if (activeAnim) {
      const prev = activeAnim;
      activeAnim = null;
      prev.resolve();
    }
  };

  renderLoop.start();

  return {
    async preloadScene1(): Promise<void> {
      if (disposed) {
        throw new Error('Story engine has been disposed.');
      }
      if (musicBox) {
        return;
      }

      const assets = await assetLoader.loadAll();
      if (disposed) {
        return;
      }

      musicBox = createMusicBoxAssembly(assets);
      runtime.scene.add(musicBox.root);
    },

    enterScene1(reducedMotion: boolean): void {
      if (!cameraRig || disposed) {
        return;
      }
      cameraRig.setPreset('scene1', reducedMotion);
    },

    setLidPreviewPose(pose: MusicBoxLidPreviewPose): void {
      if (!musicBox) {
        return;
      }
      cancelActiveAnimation();
      if (pose === 'closed') {
        currentLidAngle = 0;
        currentGlow = 0.9;
        musicBox.setLidAngle(0);
        musicBox.setInnerGlow(0.9);
        musicBox.setRoseSpinSpeed(0);
      } else if (pose === 'half') {
        currentLidAngle = 30 * DEG_TO_RAD;
        currentGlow = 1.45;
        musicBox.setLidAngle(currentLidAngle);
        musicBox.setInnerGlow(currentGlow);
        musicBox.setRoseSpinSpeed(0.3);
      } else {
        currentLidAngle = 95 * DEG_TO_RAD;
        currentGlow = 2.2;
        musicBox.setLidAngle(currentLidAngle);
        musicBox.setInnerGlow(currentGlow);
        musicBox.setRoseSpinSpeed(0.7);
      }
    },

    async playWindupStep(step: WindupStep, reducedMotion: boolean): Promise<void> {
      if (!musicBox || disposed) {
        return;
      }
      cancelActiveAnimation();

      const target = STEP_TARGET_ANGLES[step];
      const startLid = currentLidAngle;
      const startKey = currentKeyAngle;
      const endKey = startKey + Math.PI * 2;
      const startGlow = currentGlow;
      const box = musicBox;

      if (reducedMotion) {
        currentLidAngle = target.lidRad;
        currentKeyAngle = endKey;
        currentGlow = target.glow;
        box.setLidAngle(currentLidAngle);
        box.setKeyAngle(currentKeyAngle);
        box.setInnerGlow(currentGlow);
        box.setRoseSpinSpeed(target.spin);
        return;
      }

      return new Promise<void>((resolve) => {
        activeAnim = {
          elapsed: 0,
          duration: STORY_TIMINGS.windupStepSeconds,
          onProgress: (t) => {
            currentLidAngle = THREE.MathUtils.lerp(startLid, target.lidRad, t);
            currentKeyAngle = THREE.MathUtils.lerp(startKey, endKey, t);
            currentGlow = THREE.MathUtils.lerp(startGlow, target.glow, t);
            box.setLidAngle(currentLidAngle);
            box.setKeyAngle(currentKeyAngle);
            box.setInnerGlow(currentGlow);
            box.setRoseSpinSpeed(target.spin * t);
          },
          resolve,
        };
      });
    },

    async transitionToConstellation(reducedMotion: boolean): Promise<void> {
      if (!cameraRig || disposed) {
        return;
      }
      cameraRig.setPreset('scene2', reducedMotion);
    },

    syncOpenedStars(_openedStarIds: ReadonlySet<StarId>, _finaleUnlocked: boolean): void {
      // Implemented in Phase 5 alongside the symmetrical 14-star constellation system.
    },

    resetToScene1(): void {
      cancelActiveAnimation();
      currentLidAngle = 0;
      currentKeyAngle = 0;
      currentGlow = 0.9;
      musicBox?.reset();
      cameraRig?.setPreset('scene1', false);
    },

    setReducedMotion(enabled: boolean): void {
      atmosphere?.setReducedMotion(enabled);
      cameraRig?.setReducedMotion(enabled);
    },

    dispose(): void {
      disposed = true;
      cancelActiveAnimation();
      renderLoop.dispose();
      window.removeEventListener('pointermove', handlePointerMove);

      if (musicBox) {
        runtime.scene.remove(musicBox.root);
        musicBox.dispose();
        musicBox = null;
      }
      if (table) {
        runtime.scene.remove(table.group);
        table.dispose();
        table = null;
      }
      if (atmosphere) {
        runtime.scene.remove(atmosphere.group);
        atmosphere.dispose();
        atmosphere = null;
      }
      cameraRig?.dispose();
      cameraRig = null;
      assetLoader.dispose();
      runtime.dispose();
    },
  };
}
