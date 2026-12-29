import './LocaleAudioBar.css';

export type LocaleCode = 'vi' | 'en';

export interface LocaleAudioBarLabels {
  readonly languageGroupLabel: string;
  readonly viLabel: string;
  readonly enLabel: string;
  readonly soundLabel: string;
}

export interface LocaleAudioBarProps {
  readonly locale: LocaleCode;
  readonly soundEnabled: boolean;
  readonly disabled?: boolean;
  readonly labels: LocaleAudioBarLabels;
  readonly onChangeLocale: (locale: LocaleCode) => void;
  readonly onToggleSound: () => void;
}

export function LocaleAudioBar({
  locale,
  soundEnabled,
  disabled = false,
  labels,
  onChangeLocale,
  onToggleSound,
}: LocaleAudioBarProps) {
  return (
    <div className="locale-audio-bar">
      <div
        className="locale-audio-bar__lang-group"
        role="group"
        aria-label={labels.languageGroupLabel}
      >
        <button
          type="button"
          lang="vi"
          className={
            locale === 'vi'
              ? 'locale-audio-bar__lang locale-audio-bar__lang--active'
              : 'locale-audio-bar__lang'
          }
          aria-label={labels.viLabel}
          aria-pressed={locale === 'vi'}
          disabled={disabled}
          onClick={() => onChangeLocale('vi')}
        >
          <span className="locale-audio-bar__lang-label">VI</span>
        </button>

        <span className="locale-audio-bar__divider" aria-hidden="true">
          /
        </span>

        <button
          type="button"
          lang="en"
          className={
            locale === 'en'
              ? 'locale-audio-bar__lang locale-audio-bar__lang--active'
              : 'locale-audio-bar__lang'
          }
          aria-label={labels.enLabel}
          aria-pressed={locale === 'en'}
          disabled={disabled}
          onClick={() => onChangeLocale('en')}
        >
          <span className="locale-audio-bar__lang-label">EN</span>
        </button>
      </div>

      <button
        type="button"
        className={
          soundEnabled
            ? 'locale-audio-bar__sound locale-audio-bar__sound--active'
            : 'locale-audio-bar__sound'
        }
        aria-label={labels.soundLabel}
        aria-pressed={soundEnabled}
        disabled={disabled}
        onClick={onToggleSound}
      >
        {soundEnabled ? (
          <svg
            className="locale-audio-bar__icon"
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6" />
          </svg>
        ) : (
          <svg
            className="locale-audio-bar__icon"
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
            <path d="m16 9 5 6" />
            <path d="m21 9-5 6" />
          </svg>
        )}
      </button>
    </div>
  );
}
