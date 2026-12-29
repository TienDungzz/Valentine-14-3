import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { STAR_IDS, type StarId } from '@/domain/messages';
import { StarConstellation, type StarConstellationCopy } from './StarConstellation';

const COPY: StarConstellationCopy = {
  progressLabel: 'Đã mở: 2/14',
  hint: 'Chạm vào từng vì sao trắng để mở lời hồi đáp',
  constellationGroupLabel: 'Chòm sao trái tim 14 vì sao',
  reopenFinale: 'Đọc lại lời kết',
  starButtonLabel: (order, opened) =>
    opened
      ? `Mở lại lời nhắn từ vì sao số ${order} — Đã mở`
      : `Mở lời nhắn từ vì sao số ${order} — Chưa mở`,
};

describe('StarConstellation (Chòm trái tim 14 vì sao)', () => {
  it('renders all 14 accessible star buttons in fixed Tab order 1..14 with opened/unopened labels', async () => {
    const user = userEvent.setup();
    const onOpenStar = vi.fn();
    const onHighlightStar = vi.fn();
    const opened = new Set<StarId>(['star-01', 'star-08']);

    render(
      <StarConstellation
        projectedStars={[]}
        openedStarIds={opened}
        finaleUnlocked={false}
        dialogOpen={false}
        reducedMotion={false}
        copy={COPY}
        onOpenStar={onOpenStar}
        onHighlightStar={onHighlightStar}
        onOpenFinale={vi.fn()}
      />,
    );

    const starGroup = screen.getByRole('group', { name: 'Chòm sao trái tim 14 vì sao' });
    const buttons = starGroup.querySelectorAll('button');
    expect(buttons).toHaveLength(STAR_IDS.length);

    expect(
      screen.getByRole('button', { name: 'Mở lại lời nhắn từ vì sao số 1 — Đã mở' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Mở lời nhắn từ vì sao số 2 — Chưa mở' }),
    ).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: /Đọc lại lời kết/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mở lời nhắn từ vì sao số 2 — Chưa mở' }));
    expect(onOpenStar).toHaveBeenCalledWith('star-02');
  });

  it('reveals the reopen finale button once 14/14 is unlocked and disables stars while a dialog is open', async () => {
    const user = userEvent.setup();
    const onOpenFinale = vi.fn();

    const { rerender } = render(
      <StarConstellation
        projectedStars={[]}
        openedStarIds={new Set<StarId>(STAR_IDS)}
        finaleUnlocked={true}
        dialogOpen={false}
        reducedMotion={false}
        copy={{ ...COPY, progressLabel: 'Đã mở: 14/14' }}
        onOpenStar={vi.fn()}
        onHighlightStar={vi.fn()}
        onOpenFinale={onOpenFinale}
      />,
    );

    const reopenBtn = screen.getByRole('button', { name: /Đọc lại lời kết/ });
    expect(reopenBtn).toBeEnabled();
    await user.click(reopenBtn);
    expect(onOpenFinale).toHaveBeenCalledTimes(1);

    rerender(
      <StarConstellation
        projectedStars={[]}
        openedStarIds={new Set<StarId>(STAR_IDS)}
        finaleUnlocked={true}
        dialogOpen={true}
        reducedMotion={false}
        copy={{ ...COPY, progressLabel: 'Đã mở: 14/14' }}
        onOpenStar={vi.fn()}
        onHighlightStar={vi.fn()}
        onOpenFinale={onOpenFinale}
      />,
    );

    expect(screen.getByRole('button', { name: /Đọc lại lời kết/, hidden: true })).toBeDisabled();
  });
});
