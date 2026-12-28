import { describe, expect, it } from 'vitest';
import { getCameraPoseForPreset } from './camera-rig';

describe('camera-rig responsive presets', () => {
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
});
