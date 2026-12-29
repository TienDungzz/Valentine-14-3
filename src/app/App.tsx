import { useCallback, useEffect, useRef, useState } from 'react';
import { getMessagesCatalog, getUiText, type Locale } from '@/content';
import {
  getConstellationProgress,
  getStarMessageById,
  getWindupCaption,
  type StarId,
  type WindupStep,
} from '@/domain/messages';
import { FinaleLetter } from '@/features/finale-letter';
import { HomeEntry } from '@/features/home-entry';
import { MessageDialog } from '@/features/message-dialog';
import { StarConstellation } from '@/features/star-constellation';
import { WindupControls } from '@/features/windup-controls';
import { focusElementSafely } from '@/shared/lib';
import { LocaleAudioBar } from '@/shared/ui';
import { useStoryController, type StoryEngineFactory } from './model';
import './App.css';

export interface AppProps {
  readonly engineFactory?: StoryEngineFactory;
}

export function App({ engineFactory }: AppProps = {}) {
  const [locale, setLocale] = useState<Locale>('vi');
  const uiText = getUiText(locale);
  const messages = getMessagesCatalog(locale);

  const {
    state,
    reducedMotion,
    soundEnabled,
    projectedStars,
    canvasHostRef,
    revealCrystal,
    retryLoad,
    toggleSound,
    startWindup,
    openStar,
    navigateStar,
    highlightStar,
    openFinale,
    closeDialog,
    resetStory,
  } = useStoryController({ engineFactory });

  const windupButtonRef = useRef<HTMLButtonElement | null>(null);
  const finaleTriggerRef = useRef<HTMLButtonElement | null>(null);
  const starButtonMapRef = useRef<Map<StarId, HTMLButtonElement>>(new Map());
  const lastOpenedStarIdRef = useRef<StarId | null>(null);
  const previousPhaseRef = useRef(state.phase);
  const previousDialogRef = useRef(state.activeDialog);

  // Sync <html lang> and <title> with active locale (WCAG 3.1.1 & 2.4.2)
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = uiText.documentTitle;
  }, [locale, uiText.documentTitle]);

  const registerStarButton = useCallback((starId: StarId, el: HTMLButtonElement | null): void => {
    if (el) {
      starButtonMapRef.current.set(starId, el);
    } else {
      starButtonMapRef.current.delete(starId);
    }
  }, []);

  const handlePrevStar = useCallback((): void => {
    navigateStar('prev');
  }, [navigateStar]);

  const handleNextStar = useCallback((): void => {
    navigateStar('next');
  }, [navigateStar]);

  useEffect(() => {
    if (state.activeDialog?.kind === 'star') {
      lastOpenedStarIdRef.current = state.activeDialog.starId;
    }
  }, [state.activeDialog]);

  const isHomeOverlayActive =
    state.phase === 'homeLoading' ||
    state.phase === 'homeError' ||
    state.phase === 'homeReady' ||
    state.phase === 'revealingCrystal';

  const isScene1HudVisible =
    state.phase === 'scene1Ready' || state.phase === 'winding' || state.phase === 'transitioning';

  const isScene2Active = state.phase === 'scene2Ready';
  const isDialogOpen = isScene2Active && state.activeDialog !== null;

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

  // Restore focus cleanly when closing a star dialog or the finale letter
  useEffect(() => {
    const prevDialog = previousDialogRef.current;
    if (prevDialog !== null && state.activeDialog === null && state.phase === 'scene2Ready') {
      if (prevDialog.kind === 'star') {
        const starBtn = starButtonMapRef.current.get(prevDialog.starId);
        focusElementSafely(starBtn);
      } else if (prevDialog.kind === 'finale') {
        const target =
          finaleTriggerRef.current ??
          (lastOpenedStarIdRef.current
            ? starButtonMapRef.current.get(lastOpenedStarIdRef.current)
            : null);
        focusElementSafely(target);
      }
    }
    previousDialogRef.current = state.activeDialog;
  }, [state.activeDialog, state.phase]);

  const nextWindupStep = Math.min(state.windupCount + 1, 3) as WindupStep;
  const activeStepForCaption: WindupStep | null =
    state.activeWindupStep ?? (state.windupCount === 0 ? null : state.windupCount);
  const currentCaption =
    activeStepForCaption !== null ? getWindupCaption(messages, activeStepForCaption) : undefined;

  const windupButtonLabel =
    state.phase === 'winding'
      ? uiText.scene1.windingLabel
      : uiText.scene1.windupButton(nextWindupStep);

  const constellationProgress = getConstellationProgress(state.openedStarIds);
  const activeStarMessage =
    state.activeDialog?.kind === 'star'
      ? getStarMessageById(messages, state.activeDialog.starId)
      : undefined;

  return (
    <main className="app-stage">
      <div className="app-stage__canvas" ref={canvasHostRef} aria-hidden="true" />

      <div className="app-stage__utility" aria-hidden={isDialogOpen || undefined}>
        <LocaleAudioBar
          locale={locale}
          soundEnabled={soundEnabled}
          disabled={state.phase === 'revealingCrystal' || isDialogOpen}
          labels={uiText.utility}
          onChangeLocale={setLocale}
          onToggleSound={toggleSound}
        />
      </div>

      {isHomeOverlayActive ? (
        <HomeEntry
          phase={state.phase}
          copy={{
            brandMark: uiText.brandMark,
            eyebrow: uiText.home.eyebrow,
            title: uiText.home.title,
            subtitle: uiText.home.subtitle,
            loading: uiText.home.loading,
            loadError: uiText.home.loadError,
            cta: uiText.home.cta,
            retry: uiText.home.retry,
          }}
          reducedMotion={reducedMotion}
          onReveal={revealCrystal}
          onRetry={retryLoad}
        />
      ) : (
        <div className="app-stage__hud">
          {isScene1HudVisible && (
            <>
              <header className="app-stage__header">
                <span className="app-stage__brand">{uiText.brandMark}</span>
              </header>

              <WindupControls
                ref={windupButtonRef}
                phase={state.phase}
                windupCount={state.windupCount}
                activeStep={state.activeWindupStep}
                caption={currentCaption ? currentCaption.text : ''}
                progressAriaLabel={uiText.scene1.progressLabel(state.windupCount)}
                buttonLabel={windupButtonLabel}
                reducedMotion={reducedMotion}
                onWindup={startWindup}
              />
            </>
          )}

          {isScene2Active && (
            <StarConstellation
              projectedStars={projectedStars}
              openedStarIds={state.openedStarIds}
              finaleUnlocked={state.finaleUnlocked}
              dialogOpen={state.activeDialog !== null}
              reducedMotion={reducedMotion}
              copy={{
                progressLabel: uiText.scene2.progressLabel(constellationProgress.openedCount),
                hint: uiText.scene2.hint,
                constellationGroupLabel: uiText.scene2.constellationGroupLabel,
                reopenFinale: uiText.scene2.reopenFinale,
                starButtonLabel: (order, opened) =>
                  opened
                    ? uiText.scene2.starButtonOpened(order)
                    : uiText.scene2.starButtonUnopened(order),
              }}
              onOpenStar={openStar}
              onHighlightStar={highlightStar}
              onOpenFinale={openFinale}
              registerStarButton={registerStarButton}
              finaleTriggerRef={finaleTriggerRef}
            />
          )}
        </div>
      )}

      {isScene2Active && state.activeDialog?.kind === 'star' && activeStarMessage && (
        <MessageDialog
          eyebrow={uiText.dialog.starHeading(activeStarMessage.order)}
          title={activeStarMessage.title}
          text={activeStarMessage.text}
          closeLabel={uiText.dialog.close}
          prevLabel={uiText.dialog.prevStar}
          nextLabel={uiText.dialog.nextStar}
          reducedMotion={reducedMotion}
          onClose={closeDialog}
          onPrev={handlePrevStar}
          onNext={handleNextStar}
        />
      )}

      {isScene2Active && state.activeDialog?.kind === 'finale' && (
        <FinaleLetter
          brandMark={uiText.brandMark}
          title={messages.finaleMessage.title}
          paragraphs={messages.finaleMessage.paragraphs}
          signature={messages.finaleMessage.signature}
          closeLabel={uiText.dialog.close}
          replayLabel={uiText.scene2.replay}
          reducedMotion={reducedMotion}
          onClose={closeDialog}
          onReplay={resetStory}
        />
      )}
    </main>
  );
}
