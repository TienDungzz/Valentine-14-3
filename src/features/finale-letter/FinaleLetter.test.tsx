import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FinaleLetter } from './FinaleLetter';

describe('FinaleLetter (Lời kết đêm 14/3)', () => {
  it('renders title, all paragraphs, signature, focuses primary Replay CTA, and closes via icon button or Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onReplay = vi.fn();

    render(
      <FinaleLetter
        brandMark="14 · 03"
        title="Lời kết đêm 14/3"
        paragraphs={['Đoạn mở đầu.', 'Đoạn kết ấm áp.']}
        signature="— Gửi riêng cho bạn, đêm 14/3."
        closeLabel="Đóng"
        replayLabel="Xem lại"
        reducedMotion={false}
        onClose={onClose}
        onReplay={onReplay}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Lời kết đêm 14/3' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Đoạn mở đầu.')).toBeInTheDocument();
    expect(screen.getByText('Đoạn kết ấm áp.')).toBeInTheDocument();
    expect(screen.getByText('— Gửi riêng cho bạn, đêm 14/3.')).toBeInTheDocument();

    const replayBtn = screen.getByRole('button', { name: /Xem lại/ });
    expect(replayBtn).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    const closeBtn = screen.getByRole('button', { name: 'Đóng' });
    await user.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);

    await user.click(replayBtn);
    expect(onReplay).toHaveBeenCalledTimes(1);
  });
});
