import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MessageDialog } from './MessageDialog';

describe('MessageDialog (Hộp thoại lời nhắn vì sao)', () => {
  it('renders plain text star message safely, focuses close button, supports Prev/Next & arrows, and closes on click or Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onPrev = vi.fn();
    const onNext = vi.fn();

    render(
      <MessageDialog
        eyebrow="Vì sao số 8/14"
        title="Điều nhỏ bé"
        text="Mình thích cách tụi mình nhớ những chi tiết rất nhỏ của nhau."
        closeLabel="Đóng"
        prevLabel="Trước"
        nextLabel="Tiếp"
        reducedMotion={false}
        onClose={onClose}
        onPrev={onPrev}
        onNext={onNext}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Điều nhỏ bé' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Vì sao số 8/14')).toBeInTheDocument();
    expect(
      screen.getByText('Mình thích cách tụi mình nhớ những chi tiết rất nhỏ của nhau.'),
    ).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: 'Đóng' });
    expect(closeBtn).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Trước' }));
    expect(onPrev).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Tiếp' }));
    expect(onNext).toHaveBeenCalledTimes(1);

    await user.keyboard('{ArrowLeft}');
    expect(onPrev).toHaveBeenCalledTimes(2);

    await user.keyboard('{ArrowRight}');
    expect(onNext).toHaveBeenCalledTimes(2);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('never executes raw HTML strings in message text', () => {
    const rawHtml = '<img src=x onerror=alert(1)> Lời nhắn an toàn';
    render(
      <MessageDialog
        eyebrow="Vì sao số 1/14"
        title="Khởi đầu"
        text={rawHtml}
        closeLabel="Đóng"
        reducedMotion={true}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText(rawHtml)).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });
});
