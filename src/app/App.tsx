import { useEffect, useRef } from 'react';
import { MESSAGES_VI, UI_TEXT } from '@/content';
import { getWindupCaption, type WindupStep } from '@/domain/messages';
import { HomeEntry } from '@/features/home-entry';
import { focusElementSafely } from '@/shared/lib';
import { CrystalButton } from '@/shared/ui';
import { useStoryController, type StoryEngineFactory } from './model';
import './App.css';

export interface AppProps {
  readonly engineFactory?: StoryEngineFactory;
}

export function App({ engineFactory }: AppProps = {}) {
  const {
    state,
    reducedMotion,
    canvasHostRef,
    revealCrystal,
    retryLoad,
    toggleReducedMotion,
    startWindup,
    resetStory,
  } = useStoryController({ engineFactory });

  const windupButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousPhaseRef = useRef(state.phase);

  const isHomeOverlayActive =
    state.phase === 'homeLoading' ||
    state.phase === 'homeError' ||
    state.phase === 'homeReady' ||
    state.phase === 'revealingCrystal';

  const isScene1Active = state.phase === 'scene1Ready' || state.phase === 'winding';

  // Move focus cleanly to the primary Scene 1 wind-up button right after the crystal veil finishes dissolving
  useEffect(() => {
    if (previousPhaseRef.current === 'revealingCrystal' && state.phase === 'scene1Ready') {
      focusElementSafely(windupButtonRef.current);
    }
    previousPhaseRef.current = state.phase;
  }, [state.phase]);

  const nextWindupStep = Math.min(state.windupCount + 1, 3) as WindupStep;
  const activeStepForCaption: WindupStep | null =
    state.activeWindupStep ?? (state.windupCount === 0 ? null : state.windupCount);
  const currentCaption =
    activeStepForCaption !== null ? getWindupCaption(MESSAGES_VI, activeStepForCaption) : undefined;

  return (
    <main className="app-stage">
      <div className="app-stage__canvas" ref={canvasHostRef} aria-hidden="true" />

      {isHomeOverlayActive ? (
        <HomeEntry
          phase={state.phase}
          copy={{
            brandMark: UI_TEXT.brandMark,
            eyebrow: UI_TEXT.home.eyebrow,
            title: UI_TEXT.home.title,
            subtitle: UI_TEXT.home.subtitle,
            loading: UI_TEXT.home.loading,
            loadError: UI_TEXT.home.loadError,
            cta: UI_TEXT.home.cta,
            retry: UI_TEXT.home.retry,
            reducedMotion: UI_TEXT.home.reducedMotion,
          }}
          reducedMotion={reducedMotion}
          onReveal={revealCrystal}
          onRetry={retryLoad}
          onToggleReducedMotion={toggleReducedMotion}
        />
      ) : (
        <div className="app-stage__hud">
          <header className="app-stage__header">
            <span className="app-stage__brand">{UI_TEXT.brandMark}</span>
            <CrystalButton
              variant="ghost"
              compact
              active={reducedMotion}
              aria-pressed={reducedMotion}
              onClick={toggleReducedMotion}
            >
              {UI_TEXT.home.reducedMotion}
            </CrystalButton>
          </header>

          {isScene1Active && (
            <section className="app-stage__scene1-controls" aria-label="Điều khiển lên dây cót">
              <div
                className="app-stage__step-track"
                aria-label={UI_TEXT.scene1.progressLabel(state.windupCount)}
              >
                {([1, 2, 3] as const).map((step, index) => {
                  const isFilled = step <= state.windupCount || step === state.activeWindupStep;
                  const isLineActive =
                    step < state.windupCount ||
                    (state.activeWindupStep !== null && step < state.activeWindupStep);
                  return (
                    <span key={step} className="app-stage__step-segment">
                      <span
                        className={
                          isFilled
                            ? 'app-stage__step-dot app-stage__step-dot--active'
                            : 'app-stage__step-dot'
                        }
                      />
                      {index < 2 && (
                        <span
                          className={
                            isLineActive
                              ? 'app-stage__step-line app-stage__step-line--active'
                              : 'app-stage__step-line'
                          }
                        />
                      )}
                    </span>
                  );
                })}
              </div>

              <p className="app-stage__caption" aria-live="polite">
                {currentCaption ? currentCaption.text : ''}
              </p>

              <CrystalButton
                ref={windupButtonRef}
                variant="windup"
                disabled={state.phase !== 'scene1Ready'}
                onClick={startWindup}
              >
                {state.phase === 'winding'
                  ? UI_TEXT.scene1.windingLabel
                  : UI_TEXT.scene1.windupButton(nextWindupStep)}
              </CrystalButton>
            </section>
          )}

          {state.phase === 'scene2Ready' && (
            <section className="app-stage__scene2-bar" aria-label="Điều khiển Cảnh 2">
              <CrystalButton variant="ghost" compact onClick={resetStory}>
                {UI_TEXT.scene2.replay}
              </CrystalButton>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
