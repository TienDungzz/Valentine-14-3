import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import type { StoryEngineAdapter } from '@/engine';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createMockEngine() {
  const preloadQueue: Deferred<void>[] = [];

  const engine: StoryEngineAdapter = {
    preloadScene1: vi.fn(() => {
      const deferred = createDeferred<void>();
      preloadQueue.push(deferred);
      return deferred.promise;
    }),
    enterScene1: vi.fn(),
    setLidPreviewPose: vi.fn(),
    playWindupStep: vi.fn().mockResolvedValue(undefined),
    transitionToConstellation: vi.fn().mockResolvedValue(undefined),
    syncOpenedStars: vi.fn(),
    resetToScene1: vi.fn(),
    setReducedMotion: vi.fn(),
    dispose: vi.fn(),
  };

  return { engine, preloadQueue };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Home crystal veil to Scene 1 integration', () => {
  it('hides Scene 1 controls behind crystal veil, blocks duplicate clicks, and moves focus to windup button', async () => {
    vi.useFakeTimers();
    const { engine, preloadQueue } = createMockEngine();

    render(<App engineFactory={() => engine} />);

    // While loading: CTA disabled, Scene 1 windup button not exposed
    const loadingCta = screen.getByRole('button', { name: 'Đang chuẩn bị hộp nhạc…' });
    expect(loadingCta).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Lên dây cót/ })).not.toBeInTheDocument();

    // Finish asset preload -> homeReady
    await act(async () => {
      preloadQueue[0]?.resolve();
      await Promise.resolve();
    });

    const openCta = screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ });
    expect(openCta).toBeEnabled();

    // Rapid double click triggers enterScene1 only once
    fireEvent.click(openCta);
    fireEvent.click(openCta);
    expect(engine.enterScene1).toHaveBeenCalledTimes(1);
    expect(openCta).toBeDisabled();

    // Advance crystal dissolve timer -> enters scene1Ready and focuses windup button
    act(() => {
      vi.advanceTimersByTime(1300);
    });

    expect(screen.queryByRole('button', { name: /Mở hộp nhạc 14\/3/ })).not.toBeInTheDocument();
    const windupButton = screen.getByRole('button', { name: 'Lên dây cót (1/3)' });
    expect(windupButton).toBeEnabled();
    expect(windupButton).toHaveFocus();
  });

  it('recovers cleanly from preload failure via Retry and supports reduced motion reveal', async () => {
    vi.useFakeTimers();
    const { engine, preloadQueue } = createMockEngine();

    render(<App engineFactory={() => engine} />);

    // First load fails
    await act(async () => {
      preloadQueue[0]?.reject(new Error('Network error'));
      await Promise.resolve();
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Chưa thể tải khung cảnh');

    // Click Retry -> starts second preload
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(engine.preloadScene1).toHaveBeenCalledTimes(2);

    await act(async () => {
      preloadQueue[1]?.resolve();
      await Promise.resolve();
    });

    // Enable reduced motion then reveal -> finishes quickly without waiting 1.25s
    const motionToggle = screen.getByRole('button', { name: 'Giảm chuyển động' });
    fireEvent.click(motionToggle);
    expect(engine.setReducedMotion).toHaveBeenLastCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ }));
    expect(engine.enterScene1).toHaveBeenCalledWith(true);

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(screen.getByRole('button', { name: 'Lên dây cót (1/3)' })).toHaveFocus();
  });
});
