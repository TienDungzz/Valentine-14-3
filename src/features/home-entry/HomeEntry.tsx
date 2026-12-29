import type { StoryPhase } from '@/domain/story';
import { CrystalButton } from '@/shared/ui';
import './HomeEntry.css';

export interface HomeEntryCopy {
  readonly brandMark: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly loading: string;
  readonly loadError: string;
  readonly cta: string;
  readonly retry: string;
  readonly reducedMotion: string;
}

export interface HomeEntryProps {
  readonly phase: StoryPhase;
  readonly copy: HomeEntryCopy;
  readonly reducedMotion: boolean;
  readonly onReveal: () => void;
  readonly onRetry: () => void;
  readonly onToggleReducedMotion: () => void;
}

export function HomeEntry({
  phase,
  copy,
  reducedMotion,
  onReveal,
  onRetry,
  onToggleReducedMotion,
}: HomeEntryProps) {
  const isRevealing = phase === 'revealingCrystal';
  const isLoading = phase === 'homeLoading';
  const isError = phase === 'homeError';
  const isReady = phase === 'homeReady';

  const rootClassName = [
    'home-entry',
    isRevealing ? 'home-entry--revealing' : '',
    reducedMotion ? 'home-entry--reduced-motion' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={rootClassName} aria-labelledby="home-entry-title">
      <div className="home-entry__veil" aria-hidden="true" />
      <div className="home-entry__bloom" aria-hidden="true" />

      <div className="home-entry__corner home-entry__corner--top-left" aria-hidden="true">
        <img
          className="home-entry__corner-img"
          src="/images/home/crystal-corner-top.png"
          alt=""
          width={358}
          height={382}
          decoding="async"
        />
      </div>
      <div className="home-entry__corner home-entry__corner--top-right" aria-hidden="true">
        <img
          className="home-entry__corner-img"
          src="/images/home/crystal-corner-top.png"
          alt=""
          width={358}
          height={382}
          decoding="async"
        />
      </div>
      <div className="home-entry__corner home-entry__corner--bottom-left" aria-hidden="true">
        <img
          className="home-entry__corner-img"
          src="/images/home/crystal-corner-bottom.png"
          alt=""
          width={358}
          height={382}
          decoding="async"
        />
      </div>
      <div className="home-entry__corner home-entry__corner--bottom-right" aria-hidden="true">
        <img
          className="home-entry__corner-img"
          src="/images/home/crystal-corner-bottom.png"
          alt=""
          width={358}
          height={382}
          decoding="async"
        />
      </div>

      <span className="home-entry__brand" aria-hidden="true">
        {copy.brandMark}
      </span>

      <div className="home-entry__content">
        <div className="home-entry__medallion" aria-hidden="true">
          <img
            className="home-entry__medallion-img"
            src="/images/home/medallion-14-03.png"
            alt=""
            width={144}
            height={144}
            decoding="async"
          />
        </div>
        <p className="home-entry__eyebrow">{copy.eyebrow}</p>
        <h1 className="home-entry__title" id="home-entry-title">
          {copy.title}
        </h1>
        <p className="home-entry__subtitle">{copy.subtitle}</p>

        <div className="home-entry__actions">
          {isError ? (
            <>
              <p className="home-entry__error" role="alert">
                {copy.loadError}
              </p>
              <CrystalButton variant="primary" onClick={onRetry}>
                {copy.retry}
              </CrystalButton>
            </>
          ) : (
            <>
              <CrystalButton
                variant="primary"
                disabled={!isReady}
                aria-busy={isLoading}
                onClick={onReveal}
              >
                {isLoading ? copy.loading : `✦ ${copy.cta}`}
              </CrystalButton>
              <span className="sr-only" aria-live="polite">
                {isLoading ? copy.loading : ''}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="home-entry__motion-corner">
        <CrystalButton
          variant="ghost"
          compact
          active={reducedMotion}
          aria-pressed={reducedMotion}
          disabled={isRevealing}
          onClick={onToggleReducedMotion}
        >
          {copy.reducedMotion}
        </CrystalButton>
      </div>
    </section>
  );
}
