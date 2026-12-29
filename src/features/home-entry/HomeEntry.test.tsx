import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HomeEntry, type HomeEntryCopy } from './HomeEntry';

const SAMPLE_COPY: HomeEntryCopy = {
  brandMark: '14 · 03',
  eyebrow: 'Valentine Trắng — 14/3',
  title: 'Ba nhịp lên dây, mười bốn vì sao hồi đáp.',
  subtitle: 'Chạm nhẹ để mở lớp kính pha lê, đánh thức hộp nhạc đêm 14/3.',
  loading: 'Đang chuẩn bị hộp nhạc…',
  loadError: 'Chưa thể tải khung cảnh. Vui lòng thử lại.',
  cta: 'Mở hộp nhạc 14/3',
  retry: 'Thử lại',
  reducedMotion: 'Giảm chuyển động',
};

describe('HomeEntry (Kính pha lê mờ)', () => {
  it('disables CTA while scene assets are loading', async () => {
    const user = userEvent.setup();
    const onReveal = vi.fn();

    render(
      <HomeEntry
        phase="homeLoading"
        copy={SAMPLE_COPY}
        reducedMotion={false}
        onReveal={onReveal}
        onRetry={vi.fn()}
        onToggleReducedMotion={vi.fn()}
      />,
    );

    const cta = screen.getByRole('button', { name: SAMPLE_COPY.loading });
    expect(cta).toBeDisabled();
    await user.click(cta);
    expect(onReveal).not.toHaveBeenCalled();
  });

  it('shows accessible error alert and retry button on load failure', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <HomeEntry
        phase="homeError"
        copy={SAMPLE_COPY}
        reducedMotion={false}
        onReveal={vi.fn()}
        onRetry={onRetry}
        onToggleReducedMotion={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(SAMPLE_COPY.loadError);
    await user.click(screen.getByRole('button', { name: SAMPLE_COPY.retry }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('triggers onReveal when ready and locks controls during reveal', async () => {
    const user = userEvent.setup();
    const onReveal = vi.fn();

    const { rerender } = render(
      <HomeEntry
        phase="homeReady"
        copy={SAMPLE_COPY}
        reducedMotion={false}
        onReveal={onReveal}
        onRetry={vi.fn()}
        onToggleReducedMotion={vi.fn()}
      />,
    );

    const cta = screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ });
    expect(cta).toBeEnabled();
    await user.click(cta);
    expect(onReveal).toHaveBeenCalledTimes(1);

    rerender(
      <HomeEntry
        phase="revealingCrystal"
        copy={SAMPLE_COPY}
        reducedMotion={false}
        onReveal={onReveal}
        onRetry={vi.fn()}
        onToggleReducedMotion={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Mở hộp nhạc 14\/3/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: SAMPLE_COPY.reducedMotion })).toBeDisabled();
  });

  it('exposes aria-pressed on the reduced motion toggle', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();

    render(
      <HomeEntry
        phase="homeReady"
        copy={SAMPLE_COPY}
        reducedMotion={true}
        onReveal={vi.fn()}
        onRetry={vi.fn()}
        onToggleReducedMotion={onToggle}
      />,
    );

    const toggle = screen.getByRole('button', { name: SAMPLE_COPY.reducedMotion });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await user.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
