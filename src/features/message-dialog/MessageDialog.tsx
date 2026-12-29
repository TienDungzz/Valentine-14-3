import { useEffect, useId, useRef } from 'react';
import { createFocusTrap, focusElementSafely } from '@/shared/lib';
import './MessageDialog.css';

export interface MessageDialogProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly text: string;
  readonly closeLabel: string;
  readonly prevLabel?: string;
  readonly nextLabel?: string;
  readonly reducedMotion: boolean;
  readonly onClose: () => void;
  readonly onPrev?: () => void;
  readonly onNext?: () => void;
}

export function MessageDialog({
  eyebrow,
  title,
  text,
  closeLabel,
  prevLabel,
  nextLabel,
  reducedMotion,
  onClose,
  onPrev,
  onNext,
}: MessageDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const callbacksRef = useRef({ onClose, onPrev, onNext });

  useEffect(() => {
    callbacksRef.current = { onClose, onPrev, onNext };
  }, [onClose, onPrev, onNext]);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) {
      return undefined;
    }
    focusElementSafely(closeButtonRef.current);
    const cleanupTrap = createFocusTrap(node);
    const handleGlobalKeydown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        callbacksRef.current.onClose();
      } else if (event.key === 'ArrowLeft' && callbacksRef.current.onPrev) {
        event.preventDefault();
        callbacksRef.current.onPrev();
      } else if (event.key === 'ArrowRight' && callbacksRef.current.onNext) {
        event.preventDefault();
        callbacksRef.current.onNext();
      }
    };
    window.addEventListener('keydown', handleGlobalKeydown);
    return () => {
      cleanupTrap();
      window.removeEventListener('keydown', handleGlobalKeydown);
    };
  }, []);

  const rootClassName = reducedMotion
    ? 'message-dialog message-dialog--reduced-motion'
    : 'message-dialog';

  const hasNavigation = Boolean(onPrev && onNext && prevLabel && nextLabel);

  return (
    <div className={rootClassName}>
      <div className="message-dialog__backdrop" aria-hidden="true" onClick={onClose} />
      <div
        ref={dialogRef}
        className="message-dialog__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="message-dialog__header">
          <p className="message-dialog__eyebrow">{eyebrow}</p>
          <button
            ref={closeButtonRef}
            type="button"
            className="message-dialog__close"
            aria-label={closeLabel}
            onClick={onClose}
          >
            <svg
              className="message-dialog__close-icon"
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
        </div>

        <h2 className="message-dialog__title" id={titleId}>
          {title}
        </h2>
        <p className="message-dialog__body">{text}</p>

        {hasNavigation && (
          <div className="message-dialog__nav">
            <button type="button" className="message-dialog__nav-btn" onClick={onPrev}>
              <svg
                className="message-dialog__nav-icon"
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              <span>{prevLabel}</span>
            </button>

            <button type="button" className="message-dialog__nav-btn" onClick={onNext}>
              <span>{nextLabel}</span>
              <svg
                className="message-dialog__nav-icon"
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
