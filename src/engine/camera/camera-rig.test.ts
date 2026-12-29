import { describe, expect, it, vi } from 'vitest';
import { CameraRig, getCameraPoseForPreset } from './camera-rig';

describe('camera-rig responsive presets & timeline', () => {
  it('pulls camera farther back with wider FOV on compact mobile viewports', () => {
    const desktopScene1 = getCameraPoseForPreset('scene1', false);
    const mobileScene1 = getCameraPoseForPreset('scene1', true);

    expect(mobileScene1.fov).toBeGreaterThan(desktopScene1.fov);
    expect(mobileScene1.position[2]).toBeGreaterThan(desktopScene1.position[2]);
  });

  it('pulls back and looks higher upward for scene2 constellation', () => {
    const scene1 = getCameraPoseForPreset('scene1', false);
    const scene2 = getCameraPoseForPreset('scene2', false);

    expect(scene2.position[2]).toBeGreaterThan(scene1.position[2]);
    expect(scene2.target[1]).toBeGreaterThan(scene1.target[1]);
  });

  it('advances single camera timeline strictly via update deltaSeconds and resolves cleanly', async () => {
    const rig = new CameraRig({ width: 1280, height: 720, isCompact: false });
    rig.setPreset('scene1', true);

    const progressValues: number[] = [];
    const done = vi.fn();
    const promise = rig
      .transitionToPreset('scene2', 2.0, false, (t) => {
        progressValues.push(t);
      })
      .then(done);

    // Mid-transition at 1.0s: still in progress (does not resolve prematurely)
    rig.update(1.0);
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    expect(progressValues.at(-1)).toBeCloseTo(0.5, 2);

    // Complete transition at 2.0s
    rig.update(1.0);
    await promise;
    expect(done).toHaveBeenCalledTimes(1);
    expect(progressValues.at(-1)).toBe(1);

    const scene2 = getCameraPoseForPreset('scene2', false);
    expect(rig.camera.position.z).toBeCloseTo(scene2.position[2], 3);
    expect(rig.camera.fov).toBeCloseTo(scene2.fov, 3);
    rig.dispose();
  });

  it('settles camera transition immediately when reduced motion is enabled', async () => {
    const rig = new CameraRig({ width: 1280, height: 720, isCompact: false });
    rig.setPreset('scene1', true);

    const onProgress = vi.fn();
    await rig.transitionToPreset('scene2', 3.6, true, onProgress);

    expect(onProgress).toHaveBeenCalledWith(1);
    const scene2 = getCameraPoseForPreset('scene2', false);
    expect(rig.camera.position.z).toBeCloseTo(scene2.position[2], 3);
    rig.dispose();
  });
});
