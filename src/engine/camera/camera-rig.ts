import * as THREE from 'three';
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
      ? { fov: 44, position: [0.12, 1.38, 4.55], target: [0.04, 0.56, 0] }
      : { fov: 36, position: [0.18, 1.24, 3.85], target: [0.06, 0.52, 0] };
  }

  if (preset === 'scene2') {
    return isCompact
      ? { fov: 46, position: [0, 2.35, 7.2], target: [0, 2.65, 0] }
      : { fov: 40, position: [0, 2.05, 6.2], target: [0, 2.35, 0] };
  }

  // scene1 hero framing: music box + right wind-up key + open crystal lid cleanly above bottom UI
  return isCompact
    ? { fov: 44, position: [0.14, 1.56, 4.15], target: [0.08, 0.52, 0] }
    : { fov: 36, position: [0.22, 1.42, 3.45], target: [0.08, 0.54, 0] };
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private preset: CameraPresetName = 'scene1';
  private isCompact = false;
  private reducedMotion = false;
  private pointerX = 0;
  private pointerY = 0;
  private readonly basePosition = new THREE.Vector3();
  private readonly targetPosition = new THREE.Vector3();
  private readonly lookAtTarget = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();

  constructor(initialViewport: ViewportSize) {
    this.isCompact = initialViewport.isCompact;
    const pose = getCameraPoseForPreset(this.preset, this.isCompact);
    this.camera = new THREE.PerspectiveCamera(
      pose.fov,
      initialViewport.width / initialViewport.height,
      0.1,
      45,
    );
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
    if (this.reducedMotion) {
      this.applyPoseImmediate(pose);
    }
  }

  setPreset(preset: CameraPresetName, immediate = false): void {
    this.preset = preset;
    const pose = getCameraPoseForPreset(preset, this.isCompact);
    this.camera.fov = pose.fov;
    this.camera.updateProjectionMatrix();
    this.basePosition.set(pose.position[0], pose.position[1], pose.position[2]);
    this.lookAtTarget.set(pose.target[0], pose.target[1], pose.target[2]);
    if (immediate || this.reducedMotion) {
      this.applyPoseImmediate(pose);
    }
  }

  setPointerNormalized(nx: number, ny: number): void {
    this.pointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    if (enabled) {
      this.pointerX = 0;
      this.pointerY = 0;
      this.applyPoseImmediate(getCameraPoseForPreset(this.preset, this.isCompact));
    }
  }

  update(deltaSeconds: number): void {
    const parallaxX = this.reducedMotion ? 0 : this.pointerX * 0.14;
    const parallaxY = this.reducedMotion ? 0 : -this.pointerY * 0.08;

    this.targetPosition.set(
      this.basePosition.x + parallaxX,
      this.basePosition.y + parallaxY,
      this.basePosition.z,
    );

    const damping = this.reducedMotion ? 1 : 1 - Math.exp(-4.5 * deltaSeconds);
    this.camera.position.lerp(this.targetPosition, damping);
    this.currentLookAt.lerp(this.lookAtTarget, damping);
    this.camera.lookAt(this.currentLookAt);
  }

  private applyPoseImmediate(pose: CameraPose): void {
    this.basePosition.set(pose.position[0], pose.position[1], pose.position[2]);
    this.lookAtTarget.set(pose.target[0], pose.target[1], pose.target[2]);
    this.camera.position.copy(this.basePosition);
    this.currentLookAt.copy(this.lookAtTarget);
    this.camera.lookAt(this.currentLookAt);
  }
}
