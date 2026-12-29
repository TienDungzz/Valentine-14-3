import { forwardRef } from 'react';
import type { WindupStep } from '@/domain/messages';
import type { StoryPhase } from '@/domain/story';
import { CrystalButton } from '@/shared/ui';
import './WindupControls.css';

export interface WindupControlsProps {
  readonly phase: StoryPhase;
  readonly windupCount: 0 | 1 | 2 | 3;
  readonly activeStep: WindupStep | null;
  readonly caption: string;
  readonly progressAriaLabel: string;
  readonly buttonLabel: string;
  readonly reducedMotion: boolean;
  readonly onWindup: () => void;
}

const WINDUP_STEPS: readonly WindupStep[] = [1, 2, 3];

export const WindupControls = forwardRef<HTMLButtonElement, WindupControlsProps>(
  function WindupControls(
    {
      phase,
      windupCount,
      activeStep,
      caption,
      progressAriaLabel,
      buttonLabel,
      reducedMotion,
      onWindup,
    },
    ref,
  ) {
    const isInteractive = phase === 'scene1Ready' && windupCount < 3;
    const isTransitioning = phase === 'transitioning';

    const rootClassName = [
      'windup-controls',
      isTransitioning ? 'windup-controls--fading' : '',
      reducedMotion ? 'windup-controls--reduced-motion' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <section className={rootClassName} aria-label="Điều khiển lên dây cót">
        <div className="windup-controls__track" role="status" aria-label={progressAriaLabel}>
          {WINDUP_STEPS.map((step, index) => {
            const isFilled = step <= windupCount || step === activeStep;
            const isLineActive = step < windupCount || (activeStep !== null && step < activeStep);

            return (
              <span key={step} className="windup-controls__segment">
                <span
                  className={
                    isFilled
                      ? 'windup-controls__dot windup-controls__dot--active'
                      : 'windup-controls__dot'
                  }
                  aria-hidden="true"
                />
                {index < WINDUP_STEPS.length - 1 && (
                  <span
                    className={
                      isLineActive
                        ? 'windup-controls__line windup-controls__line--active'
                        : 'windup-controls__line'
                    }
                    aria-hidden="true"
                  />
                )}
              </span>
            );
          })}
        </div>

        <p
          className={
            caption
              ? 'windup-controls__caption windup-controls__caption--visible'
              : 'windup-controls__caption'
          }
          aria-live="polite"
        >
          {caption}
        </p>

        <CrystalButton
          ref={ref}
          variant="windup"
          disabled={!isInteractive}
          aria-busy={phase === 'winding'}
          onClick={onWindup}
        >
          {buttonLabel}
        </CrystalButton>
      </section>
    );
  },
);
