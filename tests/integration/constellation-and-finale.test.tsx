import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { MESSAGES_EN, MESSAGES_VI } from '@/content';
import type { StoryEngineAdapter } from '@/engine';

function createInstantMockEngine(): StoryEngineAdapter {
  return {
    preloadScene1: vi.fn().mockResolvedValue(undefined),
    enterScene1: vi.fn(),
    setLidPreviewPose: vi.fn(),
    playWindupStep: vi.fn().mockResolvedValue(undefined),
    transitionToConstellation: vi.fn().mockResolvedValue(undefined),
    syncOpenedStars: vi.fn(),
    setHighlightedStar: vi.fn(),
    onProjectedStars: vi.fn(),
    resetToScene1: vi.fn(),
    setReducedMotion: vi.fn(),
    dispose: vi.fn(),
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Scene 2 14-star constellation, Finale 14/14, VI/EN switching, and Replay integration', () => {
  it('opens all 14 stars without duplicate counting, auto-opens Finale once, switches to EN, and resets cleanly on Replay', async () => {
    vi.useFakeTimers();
    const engine = createInstantMockEngine();

    render(<App engineFactory={() => engine} />);

    // Enter Scene 1 and complete all 3 windup steps -> Scene 2
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ }));
    act(() => {
      vi.advanceTimersByTime(1300);
    });

    for (let step = 1; step <= 3; step += 1) {
      fireEvent.click(screen.getByRole('button', { name: `Lên dây cót (${step}/3)` }));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
    }

    // Verify Scene 2 starts at 0/14
    expect(screen.getByRole('status')).toHaveTextContent('Đã mở: 0/14');
    expect(screen.queryByRole('button', { name: /Đọc lại lời kết/ })).not.toBeInTheDocument();

    // Open Star 1 -> verifies exact 1-to-1 title/text, progress 1/14, and focus return on Close
    const star1Btn = screen.getByRole('button', {
      name: 'Mở lời nhắn từ vì sao số 1 — Chưa mở',
    });
    fireEvent.click(star1Btn);

    const star1Msg = MESSAGES_VI.starMessages[0]!;
    expect(screen.getByRole('dialog', { name: star1Msg.title })).toBeInTheDocument();
    expect(screen.getByText('Vì sao số 1/14')).toBeInTheDocument();
    expect(screen.getByText(star1Msg.text)).toBeInTheDocument();
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent('Đã mở: 1/14');

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    const star1OpenedBtn = screen.getByRole('button', {
      name: 'Mở lại lời nhắn từ vì sao số 1 — Đã mở',
    });
    expect(star1OpenedBtn).toHaveFocus();

    // Reopen Star 1 -> must NOT increment progress past 1/14
    fireEvent.click(star1OpenedBtn);
    expect(screen.getByRole('dialog', { name: star1Msg.title })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đã mở: 1/14');

    // Open stars 2 through 13
    for (let order = 2; order <= 13; order += 1) {
      fireEvent.click(
        screen.getByRole('button', { name: `Mở lời nhắn từ vì sao số ${order} — Chưa mở` }),
      );
      expect(screen.getByText(`Vì sao số ${order}/14`)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    }
    expect(screen.getByRole('status')).toHaveTextContent('Đã mở: 13/14');

    // Open the 14th star -> closing its dialog MUST auto-open "Lời kết đêm 14/3" exactly once
    fireEvent.click(screen.getByRole('button', { name: 'Mở lời nhắn từ vì sao số 14 — Chưa mở' }));
    expect(screen.getByText('Vì sao số 14/14')).toBeInTheDocument();
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent('Đã mở: 14/14');

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));

    // Finale letter auto-opened!
    const finaleDialog = screen.getByRole('dialog', { name: MESSAGES_VI.finaleMessage.title });
    expect(finaleDialog).toBeInTheDocument();
    expect(screen.getByText(MESSAGES_VI.finaleMessage.signature)).toBeInTheDocument();
    expect(engine.syncOpenedStars).toHaveBeenLastCalledWith(
      expect.objectContaining({ size: 14 }),
      true,
    );

    // Close Finale -> focus moves to "Đọc lại lời kết"
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    const reopenFinaleBtn = screen.getByRole('button', { name: /Đọc lại lời kết/ });
    expect(reopenFinaleBtn).toHaveFocus();

    // Switch to English in Scene 2 -> verifies live translation of HUD + Finale letter
    fireEvent.click(screen.getByRole('button', { name: 'EN — Tiếng Anh' }));
    expect(screen.getByRole('status')).toHaveTextContent('Opened: 14/14');

    // Reopening Star 14 & closing must NOT auto-open Finale a second time
    fireEvent.click(screen.getByRole('button', { name: 'Reopen message from star 14 — Opened' }));
    expect(screen.getByText(MESSAGES_EN.starMessages[13]!.text)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(
      screen.queryByRole('dialog', { name: MESSAGES_EN.finaleMessage.title }),
    ).not.toBeInTheDocument();

    // Manual reopen of Finale via "Read finale again" -> Replay from inside Finale resets cleanly
    fireEvent.click(screen.getByRole('button', { name: /Read finale again/ }));
    expect(
      screen.getByRole('dialog', { name: MESSAGES_EN.finaleMessage.title }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Replay/ }));
    expect(engine.resetToScene1).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole('button', { name: /Open the 14\/3 music box/ }),
    ).not.toBeInTheDocument();
    const step1ResetBtn = screen.getByRole('button', { name: 'Wind the key (1/3)' });
    expect(step1ResetBtn).toBeEnabled();
    expect(step1ResetBtn).toHaveFocus();
    expect(engine.syncOpenedStars).toHaveBeenLastCalledWith(
      expect.objectContaining({ size: 0 }),
      false,
    );
  });
});
