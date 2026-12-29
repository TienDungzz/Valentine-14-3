import { afterEach, describe, expect, it, vi } from 'vitest';
import { RenderLoop } from './render-loop';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RenderLoop visibility pause/resume and delta clamp', () => {
  it('pauses rAF on document hidden, clamps large delta spikes, and disposes cleanly', () => {
    const callbacks: FrameRequestCallback[] = [];
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      callbacks.push(cb);
      return callbacks.length;
    });
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    let hiddenFlag = false;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hiddenFlag,
    });

    const deltas: number[] = [];
    const loop = new RenderLoop((dt) => {
      deltas.push(dt);
    });

    loop.start();
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Frame 1 at t=1000ms -> delta 0
    callbacks[0]?.(1000);
    // Frame 2 at t=1500ms (500ms spike) -> clamped to maxDeltaSeconds (0.05s)
    callbacks[1]?.(1500);
    expect(deltas).toEqual([0, 0.05]);

    // Hide tab -> cancels pending frame and stops scheduling
    hiddenFlag = true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancelSpy).toHaveBeenCalled();
    const callsWhileHidden = rafSpy.mock.calls.length;

    // Show tab -> resumes scheduling cleanly with fresh timestamp (delta = 0)
    hiddenFlag = false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rafSpy.mock.calls.length).toBe(callsWhileHidden + 1);
    callbacks[callbacks.length - 1]?.(8000);
    expect(deltas[deltas.length - 1]).toBe(0);

    loop.dispose();
    expect(cancelSpy.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
