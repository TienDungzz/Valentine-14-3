import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ViewportSize } from '../runtime';

export type CameraPresetName = 'home' | 'scene1' | 'scene2';

export interface CameraPose {
  readonly fov: number;
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
}

export function getCameraPoseForPreset(preset: CameraPresetName, isCompact: boolean): CameraPose {
  if (preset === 'home') {
    return isCompact
      ? { fov: 44, position: [0.38, 2.02, 5.85], target: [0.04, 1.18, 0] }
      : { fov: 35, position: [0.46, 1.98, 5.25], target: [0.04, 1.24, 0] };
  }

  if (preset === 'scene2') {
    return isCompact
      ? { fov: 46, position: [0, 2.55, 7.6], target: [0, 2.75, 0] }
      : { fov: 40, position: [0, 2.2, 6.5], target: [0, 2.45, 0] };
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
  private readonly basePosition = new THREE.Vector3();
  private readonly targetPosition = new THREE.Vector3();
  private readonly lookAtTarget = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();

  private readonly handleControlStart = (): void => {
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
      45,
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
      this.controls.maxDistance = 8.5;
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
    this.camera.fov = pose.fov;
    this.camera.updateProjectionMatrix();
    this.basePosition.set(pose.position[0], pose.position[1], pose.position[2]);
    this.lookAtTarget.set(pose.target[0], pose.target[1], pose.target[2]);
    if (this.reducedMotion && !this.userHasOrbited) {
      this.applyPoseImmediate(pose);
    }
  }

  setPreset(preset: CameraPresetName, immediate = false): void {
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
      if (!this.userHasOrbited) {
        this.isTransitioning = false;
        this.applyPoseImmediate(getCameraPoseForPreset(this.preset, this.isCompact));
      }
    }
  }

  update(deltaSeconds: number): void {
    // Free 360-degree user orbit & zoom mode
    if (this.controls && this.controls.enabled && !this.isTransitioning && this.userHasOrbited) {
      this.controls.update();
      return;
    }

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
    if (this.controls) {
      this.controls.removeEventListener('start', this.handleControlStart);
      this.controls.dispose();
    }
  }

  private applyPoseImmediate(pose: CameraPose): void {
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
