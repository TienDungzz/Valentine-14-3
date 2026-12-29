import { useEffect, useId, useRef } from 'react';
import { createFocusTrap, focusElementSafely } from '@/shared/lib';
import { CrystalButton } from '@/shared/ui';
import './FinaleLetter.css';

export interface FinaleLetterProps {
  readonly brandMark: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly signature: string;
  readonly closeLabel: string;
  readonly replayLabel?: string;
  readonly reducedMotion: boolean;
  readonly onClose: () => void;
  readonly onReplay?: () => void;
}

export function FinaleLetter({
  brandMark,
  title,
  paragraphs,
  signature,
  closeLabel,
  replayLabel,
  reducedMotion,
  onClose,
  onReplay,
}: FinaleLetterProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const replayButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) {
      return undefined;
    }
    focusElementSafely(replayButtonRef.current ?? closeButtonRef.current);
    const cleanupTrap = createFocusTrap(node);
    const handleGlobalEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleGlobalEscape);
    return () => {
      cleanupTrap();
      window.removeEventListener('keydown', handleGlobalEscape);
    };
  }, [onClose]);

  const rootClassName = reducedMotion
    ? 'finale-letter finale-letter--reduced-motion'
    : 'finale-letter';

  return (
    <div className={rootClassName}>
      <div className="finale-letter__backdrop" aria-hidden="true" onClick={onClose} />
      <div
        ref={dialogRef}
        className="finale-letter__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="finale-letter__frame" aria-hidden="true">
          <span className="finale-letter__corner finale-letter__corner--tl" />
          <span className="finale-letter__corner finale-letter__corner--tr" />
          <span className="finale-letter__corner finale-letter__corner--bl" />
          <span className="finale-letter__corner finale-letter__corner--br" />
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          className="finale-letter__close"
          aria-label={closeLabel}
          onClick={onClose}
        >
          <svg
            className="finale-letter__close-icon"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        <p className="finale-letter__brand">{brandMark}</p>
        <h2 className="finale-letter__title" id={titleId}>
          {title}
        </h2>

        <div className="finale-letter__body">
          {paragraphs.map((paragraph, index) => (
            <p key={index} className="finale-letter__paragraph">
              {paragraph}
            </p>
          ))}
        </div>

        <p className="finale-letter__signature">{signature}</p>

        {replayLabel && onReplay && (
          <div className="finale-letter__actions">
            <CrystalButton ref={replayButtonRef} variant="windup" onClick={onReplay}>
              {`✦ ${replayLabel}`}
            </CrystalButton>
          </div>
        )}
      </div>
    </div>
  );
}
