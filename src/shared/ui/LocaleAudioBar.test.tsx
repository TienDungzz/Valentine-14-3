import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleAudioBar, type LocaleAudioBarLabels } from './LocaleAudioBar';

const LABELS: LocaleAudioBarLabels = {
  languageGroupLabel: 'Chọn ngôn ngữ',
  viLabel: 'VI — Tiếng Việt',
  enLabel: 'EN — Tiếng Anh',
  soundLabel: 'Âm thanh hộp nhạc',
};

describe('LocaleAudioBar (VI / EN + Âm thanh)', () => {
  it('marks active locale with aria-pressed and switches cleanly between VI and EN', async () => {
    const user = userEvent.setup();
    const onChangeLocale = vi.fn();

    render(
      <LocaleAudioBar
        locale="vi"
        soundEnabled={false}
        labels={LABELS}
        onChangeLocale={onChangeLocale}
        onToggleSound={vi.fn()}
      />,
    );

    const viBtn = screen.getByRole('button', { name: LABELS.viLabel });
    const enBtn = screen.getByRole('button', { name: LABELS.enLabel });

    expect(viBtn).toHaveAttribute('aria-pressed', 'true');
    expect(enBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(enBtn);
    expect(onChangeLocale).toHaveBeenCalledWith('en');
  });

  it('toggles sound mute/unmute with accessible aria-pressed state', async () => {
    const user = userEvent.setup();
    const onToggleSound = vi.fn();

    const { rerender } = render(
      <LocaleAudioBar
        locale="vi"
        soundEnabled={false}
        labels={LABELS}
        onChangeLocale={vi.fn()}
        onToggleSound={onToggleSound}
      />,
    );

    const soundBtn = screen.getByRole('button', { name: LABELS.soundLabel });
    expect(soundBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(soundBtn);
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    rerender(
      <LocaleAudioBar
        locale="vi"
        soundEnabled={true}
        labels={LABELS}
        onChangeLocale={vi.fn()}
        onToggleSound={onToggleSound}
      />,
    );

    expect(screen.getByRole('button', { name: LABELS.soundLabel })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
