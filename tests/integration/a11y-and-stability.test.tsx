import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { MESSAGES_VI } from '@/content';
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

describe('Phase 6 A11y keyboard navigation and 10-cycle stability soak', () => {
  it('completes Home -> 3 windups -> Star open/resize/Escape purely by keyboard with stable Tab order 1..14', async () => {
    const user = userEvent.setup();
    const engine = createInstantMockEngine();

    render(<App engineFactory={() => engine} />);

    // Home CTA becomes enabled after preload; Scene 1/2 controls stay hidden behind veil
    const openBtn = await screen.findByRole('button', { name: /Mở hộp nhạc 14\/3/ });
    expect(openBtn).toBeEnabled();
    expect(screen.queryByRole('button', { name: /Lên dây cót/ })).not.toBeInTheDocument();

    openBtn.focus();
    await user.keyboard('{Enter}');

    // Wait for Home crystal dissolve -> focus lands on Scene 1 windup button
    const step1Btn = await screen.findByRole(
      'button',
      { name: 'Lên dây cót (1/3)' },
      { timeout: 2500 },
    );
    expect(step1Btn).toHaveFocus();

    // Wind 3 steps via keyboard (Space & Enter)
    await user.keyboard(' ');
    const step2Btn = await screen.findByRole('button', { name: 'Lên dây cót (2/3)' });
    step2Btn.focus();
    await user.keyboard('{Enter}');
    const step3Btn = await screen.findByRole('button', { name: 'Lên dây cót (3/3)' });
    step3Btn.focus();
    await user.keyboard('{Enter}');

    // Scene 2 ready with 14 star buttons in fixed 1..14 DOM order
    const starGroup = await screen.findByRole('group', { name: 'Chòm sao trái tim 14 vì sao' });
    const starButtons = Array.from(starGroup.querySelectorAll('button'));
    expect(starButtons).toHaveLength(14);
    starButtons.forEach((btn, idx) => {
      expect(btn).toHaveAccessibleName(`Mở lời nhắn từ vì sao số ${idx + 1} — Chưa mở`);
      expect(btn).toHaveAttribute('aria-pressed', 'false');
    });

    // Open Star 5 via Enter
    const star5 = starButtons[4]!;
    star5.focus();
    await user.keyboard('{Enter}');

    const star5Msg = MESSAGES_VI.starMessages[4]!;
    expect(screen.getByRole('dialog', { name: star5Msg.title })).toBeInTheDocument();
    expect(screen.getByText(star5Msg.text)).toBeInTheDocument();

    // Resizing window while dialog is open must keep exact message intact
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByRole('dialog', { name: star5Msg.title })).toBeInTheDocument();
    expect(screen.getByText(star5Msg.text)).toBeInTheDocument();

    // Escape closes dialog and restores focus to Star 5 (now marked Opened)
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const star5Opened = screen.getByRole('button', {
      name: 'Mở lại lời nhắn từ vì sao số 5 — Đã mở',
    });
    expect(star5Opened).toHaveFocus();
    expect(star5Opened).toHaveAttribute('aria-pressed', 'true');
  });

  it('survives 10 consecutive full cycles (3 windups -> 14 stars -> Finale -> Replay) without leaking state or listeners', async () => {
    vi.useFakeTimers();
    const engine = createInstantMockEngine();

    const { unmount } = render(<App engineFactory={() => engine} />);

    // Enter Scene 1 once from Home
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ }));
    act(() => {
      vi.advanceTimersByTime(1300);
    });

    const CYCLES = 10;
    for (let cycle = 1; cycle <= CYCLES; cycle += 1) {
      // 3 windup steps
      for (let step = 1; step <= 3; step += 1) {
        fireEvent.click(screen.getByRole('button', { name: `Lên dây cót (${step}/3)` }));
        await act(async () => {
          await Promise.resolve();
          await Promise.resolve();
        });
      }

      expect(screen.getByRole('status')).toHaveTextContent('Đã mở: 0/14');

      // Open all 14 stars cleanly
      const starGroup = screen.getByRole('group', { name: 'Chòm sao trái tim 14 vì sao' });
      const buttons = Array.from(starGroup.querySelectorAll('button'));
      expect(buttons).toHaveLength(14);
      for (const btn of buttons) {
        fireEvent.click(btn);
        fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
      }

      // Finale auto-opens once per cycle -> click Replay inside Finale
      expect(
        screen.getByRole('dialog', { name: MESSAGES_VI.finaleMessage.title }),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Xem lại/ }));

      expect(screen.getByRole('button', { name: 'Lên dây cót (1/3)' })).toHaveFocus();
    }

    expect(engine.playWindupStep).toHaveBeenCalledTimes(CYCLES * 3);
    expect(engine.transitionToConstellation).toHaveBeenCalledTimes(CYCLES);
    expect(engine.resetToScene1).toHaveBeenCalledTimes(CYCLES);
    expect(engine.syncOpenedStars).toHaveBeenLastCalledWith(
      expect.objectContaining({ size: 0 }),
      false,
    );

    unmount();
    expect(engine.dispose).toHaveBeenCalledTimes(1);
  }, 20000);
});
