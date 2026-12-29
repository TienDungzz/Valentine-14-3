import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import type { StoryEngineAdapter } from '@/engine';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function createStepMockEngine() {
  const windupDeferreds: Deferred<void>[] = [];
  const transitionDeferreds: Deferred<void>[] = [];

  const engine: StoryEngineAdapter = {
    preloadScene1: vi.fn().mockResolvedValue(undefined),
    enterScene1: vi.fn(),
    setLidPreviewPose: vi.fn(),
    playWindupStep: vi.fn(() => {
      const deferred = createDeferred<void>();
      windupDeferreds.push(deferred);
      return deferred.promise;
    }),
    transitionToConstellation: vi.fn(() => {
      const deferred = createDeferred<void>();
      transitionDeferreds.push(deferred);
      return deferred.promise;
    }),
    syncOpenedStars: vi.fn(),
    resetToScene1: vi.fn(),
    setReducedMotion: vi.fn(),
    dispose: vi.fn(),
  };

  return { engine, windupDeferreds, transitionDeferreds };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Scene 1 3-step windup to Scene 2 transition integration', () => {
  it('runs all 3 windup steps sequentially without spam duplication and transitions cleanly to Scene 2', async () => {
    vi.useFakeTimers();
    const { engine, windupDeferreds, transitionDeferreds } = createStepMockEngine();

    render(<App engineFactory={() => engine} />);

    // Enter Scene 1 from Home crystal veil
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ }));
    act(() => {
      vi.advanceTimersByTime(1300);
    });

    // Step 1/3: spam-clicking must trigger only 1 playWindupStep(1, false)
    const step1Btn = screen.getByRole('button', { name: 'Lên dây cót (1/3)' });
    fireEvent.click(step1Btn);
    fireEvent.click(step1Btn);
    expect(engine.playWindupStep).toHaveBeenCalledTimes(1);
    expect(engine.playWindupStep).toHaveBeenLastCalledWith(1, false);
    expect(screen.getByRole('button', { name: 'Đang lên dây…' })).toBeDisabled();
    expect(screen.getByText('Từ ngày 14/2, điều ngọt ngào ấy vẫn luôn ở lại.')).toBeInTheDocument();

    await act(async () => {
      windupDeferreds[0]?.resolve();
      await Promise.resolve();
    });

    // Step 2/3
    const step2Btn = screen.getByRole('button', { name: 'Lên dây cót (2/3)' });
    expect(step2Btn).toBeEnabled();
    fireEvent.click(step2Btn);
    expect(engine.playWindupStep).toHaveBeenLastCalledWith(2, false);
    expect(
      screen.getByText('Hôm nay 14/3, gửi lại em lời hồi đáp dịu dàng nhất.'),
    ).toBeInTheDocument();

    await act(async () => {
      windupDeferreds[1]?.resolve();
      await Promise.resolve();
    });

    // Step 3/3 -> automatically starts camera transition to Scene 2
    const step3Btn = screen.getByRole('button', { name: 'Lên dây cót (3/3)' });
    fireEvent.click(step3Btn);
    expect(engine.playWindupStep).toHaveBeenLastCalledWith(3, false);
    expect(
      screen.getByText('Và cho những ngày sau này, mong ta luôn đi cùng nhau.'),
    ).toBeInTheDocument();

    await act(async () => {
      windupDeferreds[2]?.resolve();
      await Promise.resolve();
    });

    expect(engine.transitionToConstellation).toHaveBeenCalledTimes(1);
    expect(engine.transitionToConstellation).toHaveBeenCalledWith(false);

    // Finish camera transition -> Scene 2 ready with 14-star constellation HUD
    await act(async () => {
      transitionDeferreds[0]?.resolve();
      await Promise.resolve();
    });

    expect(screen.getByRole('status')).toHaveTextContent('Đã mở: 0/14');
    expect(screen.queryByRole('button', { name: /Lên dây cót/ })).not.toBeInTheDocument();
  });

  it('propagates system prefers-reduced-motion=true through all 3 windup steps and camera transition', async () => {
    vi.useFakeTimers();
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });

    try {
      const { engine, windupDeferreds, transitionDeferreds } = createStepMockEngine();

      render(<App engineFactory={() => engine} />);
      await act(async () => {
        await Promise.resolve();
      });

      fireEvent.click(screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ }));
      act(() => {
        vi.advanceTimersByTime(200);
      });

      for (let step = 1; step <= 3; step += 1) {
        fireEvent.click(screen.getByRole('button', { name: `Lên dây cót (${step}/3)` }));
        expect(engine.playWindupStep).toHaveBeenLastCalledWith(step, true);
        await act(async () => {
          windupDeferreds[step - 1]?.resolve();
          await Promise.resolve();
        });
      }

      expect(engine.transitionToConstellation).toHaveBeenCalledWith(true);
      await act(async () => {
        transitionDeferreds[0]?.resolve();
        await Promise.resolve();
      });

      expect(screen.getByRole('status')).toHaveTextContent('Đã mở: 0/14');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
