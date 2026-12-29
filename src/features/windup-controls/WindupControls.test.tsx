import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WindupControls } from './WindupControls';

describe('WindupControls (3 nhịp lên dây cót)', () => {
  it('renders accessible progress label, caption, and triggers onWindup when ready', async () => {
    const user = userEvent.setup();
    const onWindup = vi.fn();

    render(
      <WindupControls
        phase="scene1Ready"
        windupCount={0}
        activeStep={null}
        caption=""
        progressAriaLabel="Nhịp lên dây: 0/3"
        buttonLabel="Lên dây cót (1/3)"
        reducedMotion={false}
        onWindup={onWindup}
      />,
    );

    expect(screen.getByRole('status', { name: 'Nhịp lên dây: 0/3' })).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Lên dây cót (1/3)' });
    expect(button).toBeEnabled();

    await user.click(button);
    expect(onWindup).toHaveBeenCalledTimes(1);
  });

  it('locks the windup button and announces caption while winding a step', async () => {
    const user = userEvent.setup();
    const onWindup = vi.fn();

    render(
      <WindupControls
        phase="winding"
        windupCount={0}
        activeStep={1}
        caption="Từ ngày 14/2, điều ngọt ngào ấy vẫn luôn ở lại."
        progressAriaLabel="Nhịp lên dây: 0/3"
        buttonLabel="Đang lên dây…"
        reducedMotion={false}
        onWindup={onWindup}
      />,
    );

    const button = screen.getByRole('button', { name: 'Đang lên dây…' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Từ ngày 14/2, điều ngọt ngào ấy vẫn luôn ở lại.')).toBeInTheDocument();

    await user.click(button);
    expect(onWindup).not.toHaveBeenCalled();
  });

  it('disables interaction and fades softly during Scene 1 to Scene 2 transition', () => {
    const { container } = render(
      <WindupControls
        phase="transitioning"
        windupCount={3}
        activeStep={null}
        caption="Và cho những ngày sau này, mong ta luôn đi cùng nhau."
        progressAriaLabel="Nhịp lên dây: 3/3"
        buttonLabel="Lên dây cót (3/3)"
        reducedMotion={true}
        onWindup={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Lên dây cót (3/3)' })).toBeDisabled();
    expect(container.querySelector('.windup-controls--fading')).not.toBeNull();
    expect(container.querySelector('.windup-controls--reduced-motion')).not.toBeNull();
  });
});
