import { useEffect, useRef } from 'react';
import { MESSAGES_VI, UI_TEXT } from '@/content';
import { getWindupCaption, type WindupStep } from '@/domain/messages';
import { HomeEntry } from '@/features/home-entry';
import { WindupControls } from '@/features/windup-controls';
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

  const isScene1HudVisible =
    state.phase === 'scene1Ready' || state.phase === 'winding' || state.phase === 'transitioning';

  // Move focus cleanly to the primary Scene 1 wind-up button right after Home reveal or Replay reset
  useEffect(() => {
    const prev = previousPhaseRef.current;
    if (
      state.phase === 'scene1Ready' &&
      (prev === 'revealingCrystal' || prev === 'scene2Ready' || prev === 'transitioning')
    ) {
      focusElementSafely(windupButtonRef.current);
    }
    previousPhaseRef.current = state.phase;
  }, [state.phase]);

  const nextWindupStep = Math.min(state.windupCount + 1, 3) as WindupStep;
  const activeStepForCaption: WindupStep | null =
    state.activeWindupStep ?? (state.windupCount === 0 ? null : state.windupCount);
  const currentCaption =
    activeStepForCaption !== null ? getWindupCaption(MESSAGES_VI, activeStepForCaption) : undefined;

  const windupButtonLabel =
    state.phase === 'winding'
      ? UI_TEXT.scene1.windingLabel
      : UI_TEXT.scene1.windupButton(nextWindupStep);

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
            <div className="app-stage__header-actions">
              {state.phase === 'scene2Ready' && (
                <CrystalButton variant="ghost" compact onClick={resetStory}>
                  {UI_TEXT.scene2.replay}
                </CrystalButton>
              )}
              <CrystalButton
                variant="ghost"
                compact
                active={reducedMotion}
                aria-pressed={reducedMotion}
                onClick={toggleReducedMotion}
              >
                {UI_TEXT.home.reducedMotion}
              </CrystalButton>
            </div>
          </header>

          {isScene1HudVisible && (
            <WindupControls
              ref={windupButtonRef}
              phase={state.phase}
              windupCount={state.windupCount}
              activeStep={state.activeWindupStep}
              caption={currentCaption ? currentCaption.text : ''}
              progressAriaLabel={UI_TEXT.scene1.progressLabel(state.windupCount)}
              buttonLabel={windupButtonLabel}
              reducedMotion={reducedMotion}
              onWindup={startWindup}
            />
          )}
        </div>
      )}
    </main>
  );
}
