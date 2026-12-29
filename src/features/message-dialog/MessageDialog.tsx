import { useEffect, useId, useRef } from 'react';
import { createFocusTrap, focusElementSafely } from '@/shared/lib';
import './MessageDialog.css';

export interface MessageDialogProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly text: string;
  readonly closeLabel: string;
  readonly reducedMotion: boolean;
  readonly onClose: () => void;
}

export function MessageDialog({
  eyebrow,
  title,
  text,
  closeLabel,
  reducedMotion,
  onClose,
}: MessageDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) {
      return undefined;
    }
    focusElementSafely(closeButtonRef.current);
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
    ? 'message-dialog message-dialog--reduced-motion'
    : 'message-dialog';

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
      </div>
    </div>
  );
}
