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
import { createStarAscentSystem, type StarAscentSystemController } from '../stars';
import type { MusicBoxLidPreviewPose, ProjectedStarPoint, StoryEngineAdapter } from '../types';

const DEG_TO_RAD = Math.PI / 180;

const STEP_TARGET_POSES: Record<
  WindupStep,
  { lidRad: number; glow: number; spin: number; celebration: number }
> = {
  1: { lidRad: 30 * DEG_TO_RAD, glow: 1.45, spin: 0.3, celebration: 0.15 },
  2: { lidRad: 95 * DEG_TO_RAD, glow: 2.1, spin: 0.68, celebration: 0.5 },
  3: { lidRad: 95 * DEG_TO_RAD, glow: 2.65, spin: 0.96, celebration: 1.0 },
};

interface ActiveWindupAnimation {
  elapsed: number;
  duration: number;
  readonly onProgress: (t: number) => void;
  readonly onFastForward: () => void;
  readonly resolve: () => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createStoryEngine(container: HTMLElement): StoryEngineAdapter {
  const assetLoader = new MusicBoxAssetLoader();
  let cameraRig: CameraRig | null = null;
  let table: CrystalTableController | null = null;
  let atmosphere: SpringAtmosphereController | null = null;
  let stars: StarAscentSystemController | null = null;
  let musicBox: MusicBoxAssembly | null = null;
  let activeAnim: ActiveWindupAnimation | null = null;
  let currentLidAngle = 0;
  let currentKeyAngle = 0;
  let currentGlow = 0.9;
  let currentSpin = 0;
  let currentCelebration = 0;
  let reducedMotion = false;
  let disposed = false;
  let inConstellationView = false;
  let projectedStarsListener: ((points: readonly ProjectedStarPoint[]) => void) | null = null;
  let lastProjectedStars: ProjectedStarPoint[] | null = null;

  const emitProjectedStarsIfChanged = (force = false): void => {
    if (!inConstellationView || !projectedStarsListener || !stars || !cameraRig) {
      return;
    }
    const vp = runtime.getViewportSize();
    const next = stars.projectStars(cameraRig.camera, vp.width, vp.height);
    if (!force && lastProjectedStars && lastProjectedStars.length === next.length) {
      let moved = false;
      for (let i = 0; i < next.length; i += 1) {
        const a = lastProjectedStars[i]!;
        const b = next[i]!;
        if (a.visible !== b.visible || Math.abs(a.x - b.x) >= 1.2 || Math.abs(a.y - b.y) >= 1.2) {
          moved = true;
          break;
        }
      }
      if (!moved) {
        return;
      }
    }
    lastProjectedStars = next;
    projectedStarsListener(next);
  };

  const runtime = new WebGLRuntime(container, (viewport) => {
    cameraRig?.resize(viewport);
    stars?.setCompactLayout(viewport.isCompact);
    emitProjectedStarsIfChanged(true);
  });

  const initialViewport = runtime.getViewportSize();
  cameraRig = new CameraRig(initialViewport, runtime.renderer.domElement);
  cameraRig.setPreset('home', true);

  table = createCrystalTable();
  runtime.scene.add(table.group);

  atmosphere = createSpringAtmosphere(runtime.performanceProfile);
  runtime.scene.add(atmosphere.group);

  stars = createStarAscentSystem(initialViewport.isCompact);
  runtime.scene.add(stars.group);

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
    stars?.update(deltaSeconds, elapsedSeconds);
    atmosphere?.update(deltaSeconds, elapsedSeconds);
    cameraRig?.update(deltaSeconds);

    if (cameraRig) {
      runtime.render(cameraRig.camera);
      emitProjectedStarsIfChanged(false);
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

    enterScene1(useReducedMotion: boolean): void {
      if (!cameraRig || disposed) {
        return;
      }
      cameraRig.setPreset('scene1', useReducedMotion || reducedMotion);
    },

    setLidPreviewPose(pose: MusicBoxLidPreviewPose): void {
      if (!musicBox) {
        return;
      }
      cancelActiveAnimation();
      if (pose === 'closed') {
        currentLidAngle = 0;
        currentGlow = 0.9;
        currentSpin = 0;
        musicBox.setLidAngle(0);
        musicBox.setInnerGlow(0.9);
        musicBox.setRoseSpinSpeed(0);
      } else if (pose === 'half') {
        currentLidAngle = 30 * DEG_TO_RAD;
        currentGlow = 1.45;
        currentSpin = 0.3;
        musicBox.setLidAngle(currentLidAngle);
        musicBox.setInnerGlow(currentGlow);
        musicBox.setRoseSpinSpeed(currentSpin);
      } else {
        currentLidAngle = 95 * DEG_TO_RAD;
        currentGlow = 2.2;
        currentSpin = 0.7;
        musicBox.setLidAngle(currentLidAngle);
        musicBox.setInnerGlow(currentGlow);
        musicBox.setRoseSpinSpeed(currentSpin);
      }
    },

    async playWindupStep(step: WindupStep, useReducedMotion: boolean): Promise<void> {
      if (!musicBox || disposed) {
        return;
      }
      cancelActiveAnimation();

      const target = STEP_TARGET_POSES[step];
      const startLid = currentLidAngle;
      const startKey = currentKeyAngle;
      const endKey = startKey + Math.PI * 2;
      const startGlow = currentGlow;
      const startSpin = currentSpin;
      const startCelebration = currentCelebration;
      const box = musicBox;
      const isReduced = useReducedMotion || reducedMotion;

      const applyFinalPose = (): void => {
        currentLidAngle = target.lidRad;
        currentKeyAngle = endKey;
        currentGlow = target.glow;
        currentSpin = target.spin;
        currentCelebration = target.celebration;
        box.setLidAngle(currentLidAngle);
        box.setKeyAngle(currentKeyAngle);
        box.setInnerGlow(currentGlow);
        box.setRoseSpinSpeed(isReduced ? 0 : currentSpin);
        atmosphere?.setCelebrationBoost(currentCelebration);
      };

      // Release this step's symmetrical star wave (4 + 5 + 5 = 14) from the crystal music box
      stars?.releaseWave(step, isReduced);

      if (isReduced) {
        applyFinalPose();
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
            currentSpin = THREE.MathUtils.lerp(startSpin, target.spin, t);
            currentCelebration = THREE.MathUtils.lerp(startCelebration, target.celebration, t);
            box.setLidAngle(currentLidAngle);
            box.setKeyAngle(currentKeyAngle);
            box.setInnerGlow(currentGlow);
            box.setRoseSpinSpeed(currentSpin);
            atmosphere?.setCelebrationBoost(currentCelebration);
          },
          onFastForward: () => {
            applyFinalPose();
            box.setRoseSpinSpeed(0);
          },
          resolve,
        };
      });
    },

    async transitionToConstellation(useReducedMotion: boolean): Promise<void> {
      if (!cameraRig || disposed) {
        return;
      }
      const isReduced = useReducedMotion || reducedMotion;
      await cameraRig.transitionToPreset(
        'scene2',
        STORY_TIMINGS.cameraTransitionSeconds,
        isReduced,
        (t) => {
          stars?.setConstellationVisibility(t);
        },
      );
      if (!disposed) {
        inConstellationView = true;
        emitProjectedStarsIfChanged(true);
      }
    },

    syncOpenedStars(openedStarIds: ReadonlySet<StarId>, finaleUnlocked: boolean): void {
      stars?.syncOpenedStars(openedStarIds, finaleUnlocked);
    },

    setHighlightedStar(starId: StarId | null): void {
      stars?.setHighlightedStar(starId);
    },

    onProjectedStars(listener: ((points: readonly ProjectedStarPoint[]) => void) | null): void {
      projectedStarsListener = listener;
      if (listener && inConstellationView) {
        emitProjectedStarsIfChanged(true);
      }
    },

    resetToScene1(): void {
      cancelActiveAnimation();
      cameraRig?.cancelActiveTimeline();
      inConstellationView = false;
      lastProjectedStars = null;
      currentLidAngle = 0;
      currentKeyAngle = 0;
      currentGlow = 0.9;
      currentSpin = 0;
      currentCelebration = 0;
      musicBox?.reset();
      stars?.reset();
      atmosphere?.setCelebrationBoost(0);
      cameraRig?.setPreset('scene1', reducedMotion);
    },

    setReducedMotion(enabled: boolean): void {
      reducedMotion = enabled;
      if (enabled && activeAnim) {
        const done = activeAnim;
        activeAnim = null;
        done.onFastForward();
        done.resolve();
      }
      if (musicBox) {
        musicBox.setRoseSpinSpeed(enabled ? 0 : currentSpin);
      }
      stars?.setReducedMotion(enabled);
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
      if (stars) {
        runtime.scene.remove(stars.group);
        stars.dispose();
        stars = null;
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
