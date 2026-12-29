import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ViewportSize } from '../runtime';

export type CameraPresetName = 'home' | 'scene1' | 'scene2';

export interface CameraPose {
  readonly fov: number;
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
}

interface ActiveCameraTimeline {
  elapsed: number;
  duration: number;
  readonly startPos: THREE.Vector3;
  readonly endPos: THREE.Vector3;
  readonly startTarget: THREE.Vector3;
  readonly endTarget: THREE.Vector3;
  readonly startFov: number;
  readonly endFov: number;
  readonly onProgress?: (t: number) => void;
  readonly resolve: () => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function getCameraPoseForPreset(preset: CameraPresetName, isCompact: boolean): CameraPose {
  if (preset === 'home') {
    return isCompact
      ? { fov: 44, position: [0.38, 2.02, 5.85], target: [0.04, 1.18, 0] }
      : { fov: 35, position: [0.46, 1.98, 5.25], target: [0.04, 1.24, 0] };
  }

  if (preset === 'scene2') {
    // Pulls wide back matching Mockup 3: the crystal music box & round wooden pedestal sit small
    // and delicate at the very bottom edge while the 14-star heart fills the upper starry sky
    // (camera.y slightly above target.y so OrbitControls polar clamp never nudges framing)
    return isCompact
      ? { fov: 48, position: [0, 6.25, 14.8], target: [0, 5.35, 0] }
      : { fov: 44, position: [0, 6.1, 13.8], target: [0, 5.25, 0] };
  }

  // scene1 elevated 3/4 oblique hero framing showing all 4 feet + open crystal lid & rose cleanly
  return isCompact
    ? { fov: 44, position: [0.48, 2.1, 5.45], target: [0.06, 0.9, 0] }
    : { fov: 35, position: [0.62, 1.98, 4.65], target: [0.06, 0.9, 0] };
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls | null;
  private preset: CameraPresetName = 'scene1';
  private isCompact = false;
  private reducedMotion = false;
  private isTransitioning = false;
  private userHasOrbited = false;
  private pointerX = 0;
  private pointerY = 0;
  private activeTimeline: ActiveCameraTimeline | null = null;
  private readonly basePosition = new THREE.Vector3();
  private readonly targetPosition = new THREE.Vector3();
  private readonly lookAtTarget = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();

  private readonly handleControlStart = (): void => {
    if (this.activeTimeline) {
      return;
    }
    this.isTransitioning = false;
    this.userHasOrbited = true;
  };

  constructor(initialViewport: ViewportSize, domElement?: HTMLElement) {
    this.isCompact = initialViewport.isCompact;
    const pose = getCameraPoseForPreset(this.preset, this.isCompact);
    this.camera = new THREE.PerspectiveCamera(
      pose.fov,
      initialViewport.width / initialViewport.height,
      0.1,
      75,
    );

    if (domElement) {
      this.controls = new OrbitControls(this.camera, domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.065;
      this.controls.enablePan = false;
      this.controls.enableRotate = true;
      this.controls.enableZoom = true;
      this.controls.rotateSpeed = 0.72;
      this.controls.zoomSpeed = 0.85;
      this.controls.minDistance = 2.05;
      this.controls.maxDistance = 19.5;
      this.controls.minPolarAngle = 0.16;
      this.controls.maxPolarAngle = Math.PI * 0.488;
      this.controls.addEventListener('start', this.handleControlStart);
    } else {
      this.controls = null;
    }

    this.applyPoseImmediate(pose);
  }

  resize(viewport: ViewportSize): void {
    this.isCompact = viewport.isCompact;
    const pose = getCameraPoseForPreset(this.preset, this.isCompact);
    this.camera.aspect = viewport.width / viewport.height;

    if (this.activeTimeline) {
      this.activeTimeline.endPos.set(pose.position[0], pose.position[1], pose.position[2]);
      this.activeTimeline.endTarget.set(pose.target[0], pose.target[1], pose.target[2]);
      this.camera.updateProjectionMatrix();
      return;
    }

    this.camera.fov = pose.fov;
    this.camera.updateProjectionMatrix();
    this.basePosition.set(pose.position[0], pose.position[1], pose.position[2]);
    this.lookAtTarget.set(pose.target[0], pose.target[1], pose.target[2]);
    if (this.reducedMotion && !this.userHasOrbited) {
      this.applyPoseImmediate(pose);
    }
  }

  setPreset(preset: CameraPresetName, immediate = false): void {
    this.cancelActiveTimeline();
    this.preset = preset;
    this.userHasOrbited = false;
    const pose = getCameraPoseForPreset(preset, this.isCompact);
    this.camera.fov = pose.fov;
    this.camera.updateProjectionMatrix();
    this.basePosition.set(pose.position[0], pose.position[1], pose.position[2]);
    this.lookAtTarget.set(pose.target[0], pose.target[1], pose.target[2]);

    if (this.controls) {
      // Unlock 360-deg orbit & zoom once past the Home crystal veil
      this.controls.enabled = preset !== 'home';
    }

    if (immediate || this.reducedMotion) {
      this.isTransitioning = false;
      this.applyPoseImmediate(pose);
    } else {
      this.isTransitioning = true;
    }
  }

  /**
   * Executes a single unified cinematic camera timeline from the current camera pose to `preset`,
   * driven purely by RenderLoop `deltaSeconds` so tab visibility pauses and resumes seamlessly.
   */
  transitionToPreset(
    preset: CameraPresetName,
    durationSeconds: number,
    useReducedMotion: boolean,
    onProgress?: (t: number) => void,
  ): Promise<void> {
    this.cancelActiveTimeline();
    this.preset = preset;
    this.userHasOrbited = false;
    this.isTransitioning = false;

    const pose = getCameraPoseForPreset(preset, this.isCompact);

    if (useReducedMotion || this.reducedMotion || durationSeconds <= 0) {
      this.applyPoseImmediate(pose);
      if (this.controls) {
        this.controls.enabled = preset !== 'home';
      }
      onProgress?.(1);
      return Promise.resolve();
    }

    if (this.controls) {
      // Lock orbit drag while the cinematic camera sweep runs so user taps never break framing
      this.controls.enabled = false;
    }

    return new Promise<void>((resolve) => {
      this.activeTimeline = {
        elapsed: 0,
        duration: durationSeconds,
        startPos: this.camera.position.clone(),
        endPos: new THREE.Vector3(pose.position[0], pose.position[1], pose.position[2]),
        startTarget: this.currentLookAt.clone(),
        endTarget: new THREE.Vector3(pose.target[0], pose.target[1], pose.target[2]),
        startFov: this.camera.fov,
        endFov: pose.fov,
        onProgress,
        resolve,
      };
    });
  }

  cancelActiveTimeline(): void {
    if (!this.activeTimeline) {
      return;
    }
    const prev = this.activeTimeline;
    this.activeTimeline = null;
    if (this.controls) {
      this.controls.enabled = this.preset !== 'home';
    }
    prev.resolve();
  }

  setPointerNormalized(nx: number, ny: number): void {
    this.pointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    if (this.controls) {
      this.controls.enableDamping = !enabled;
    }
    if (enabled) {
      this.pointerX = 0;
      this.pointerY = 0;
      if (this.activeTimeline) {
        const tl = this.activeTimeline;
        this.activeTimeline = null;
        this.applyPoseImmediate(getCameraPoseForPreset(this.preset, this.isCompact));
        if (this.controls) {
          this.controls.enabled = this.preset !== 'home';
        }
        tl.onProgress?.(1);
        tl.resolve();
        return;
      }
      if (!this.userHasOrbited) {
        this.isTransitioning = false;
        this.applyPoseImmediate(getCameraPoseForPreset(this.preset, this.isCompact));
      }
    }
  }

  update(deltaSeconds: number): void {
    // 1. Single unified cinematic timeline transition (e.g. Scene 1 -> Scene 2)
    if (this.activeTimeline) {
      const tl = this.activeTimeline;
      tl.elapsed += deltaSeconds;
      const rawT = tl.duration <= 0 ? 1 : Math.min(1, tl.elapsed / tl.duration);
      const t = easeInOutCubic(rawT);

      // Gentle upward arc during the pullback so the camera glides organically with the rising stars
      const arcLift = Math.sin(rawT * Math.PI) * 0.28;
      this.camera.position.lerpVectors(tl.startPos, tl.endPos, t);
      this.camera.position.y += arcLift;
      this.currentLookAt.lerpVectors(tl.startTarget, tl.endTarget, t);

      const nextFov = THREE.MathUtils.lerp(tl.startFov, tl.endFov, t);
      if (Math.abs(this.camera.fov - nextFov) > 0.001) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }

      if (this.controls) {
        this.controls.target.copy(this.currentLookAt);
        this.controls.update();
      } else {
        this.camera.lookAt(this.currentLookAt);
      }

      tl.onProgress?.(t);

      if (rawT >= 1) {
        this.basePosition.copy(tl.endPos);
        this.lookAtTarget.copy(tl.endTarget);
        this.activeTimeline = null;
        if (this.controls) {
          this.controls.enabled = this.preset !== 'home';
        }
        tl.resolve();
      }
      return;
    }

    // 2. Free 360-degree user orbit & zoom mode
    if (this.controls && this.controls.enabled && !this.isTransitioning && this.userHasOrbited) {
      this.controls.update();
      return;
    }

    // 3. Soft home parallax or settling damping toward preset pose
    const useParallax = this.preset === 'home' && !this.reducedMotion;
    const parallaxX = useParallax ? this.pointerX * 0.14 : 0;
    const parallaxY = useParallax ? -this.pointerY * 0.08 : 0;

    this.targetPosition.set(
      this.basePosition.x + parallaxX,
      this.basePosition.y + parallaxY,
      this.basePosition.z,
    );

    const damping = this.reducedMotion ? 1 : 1 - Math.exp(-4.5 * deltaSeconds);
    this.camera.position.lerp(this.targetPosition, damping);
    this.currentLookAt.lerp(this.lookAtTarget, damping);

    if (this.controls) {
      this.controls.target.copy(this.currentLookAt);
      this.controls.update();
      if (
        this.isTransitioning &&
        this.camera.position.distanceTo(this.targetPosition) < 0.015 &&
        this.currentLookAt.distanceTo(this.lookAtTarget) < 0.015
      ) {
        this.isTransitioning = false;
      }
    } else {
      this.camera.lookAt(this.currentLookAt);
    }
  }

  dispose(): void {
    this.cancelActiveTimeline();
    if (this.controls) {
      this.controls.removeEventListener('start', this.handleControlStart);
      this.controls.dispose();
    }
  }

  private applyPoseImmediate(pose: CameraPose): void {
    this.camera.fov = pose.fov;
    this.camera.updateProjectionMatrix();
    this.basePosition.set(pose.position[0], pose.position[1], pose.position[2]);
    this.lookAtTarget.set(pose.target[0], pose.target[1], pose.target[2]);
    this.camera.position.copy(this.basePosition);
    this.currentLookAt.copy(this.lookAtTarget);
    if (this.controls) {
      this.controls.target.copy(this.currentLookAt);
      this.controls.update();
    } else {
      this.camera.lookAt(this.currentLookAt);
    }
  }
}
