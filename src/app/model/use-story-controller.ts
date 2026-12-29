import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { STAR_IDS, type StarId } from '@/domain/messages';
import { createInitialStoryState, transitionStoryState, type StoryState } from '@/domain/story';
import { createStoryEngine, type ProjectedStarPoint, type StoryEngineAdapter } from '@/engine';
import { STORY_TIMINGS } from '@/shared/config';
import {
  createMusicBoxAudio,
  getSystemReducedMotion,
  subscribeSystemReducedMotion,
  type MusicBoxAudioController,
} from '@/shared/lib';

export type StoryEngineFactory = (container: HTMLElement) => StoryEngineAdapter;

export interface UseStoryControllerOptions {
  readonly engineFactory?: StoryEngineFactory;
}

export interface StoryController {
  readonly state: StoryState;
  readonly reducedMotion: boolean;
  readonly soundEnabled: boolean;
  readonly projectedStars: readonly ProjectedStarPoint[];
  readonly canvasHostRef: React.RefObject<HTMLDivElement | null>;
  revealCrystal(): void;
  retryLoad(): void;
  toggleSound(): void;
  startWindup(): void;
  openStar(starId: StarId): void;
  navigateStar(direction: 'prev' | 'next'): void;
  highlightStar(starId: StarId | null): void;
  openFinale(): void;
  closeDialog(): void;
  resetStory(): void;
}

const REDUCED_MOTION_REVEAL_MS = 160;

export function useStoryController(options: UseStoryControllerOptions = {}): StoryController {
  const { engineFactory = createStoryEngine } = options;

  const [state, dispatch] = useReducer(transitionStoryState, undefined, createInitialStoryState);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => getSystemReducedMotion());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [projectedStars, setProjectedStars] = useState<readonly ProjectedStarPoint[]>([]);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StoryEngineAdapter | null>(null);
  const audioRef = useRef<MusicBoxAudioController | null>(null);
  const sessionTokenRef = useRef(0);
  const revealTimerRef = useRef<number | null>(null);
  const phaseRef = useRef(state.phase);
  const windupCountRef = useRef(state.windupCount);
  const activeDialogRef = useRef(state.activeDialog);
  const reducedMotionRef = useRef(reducedMotion);
  const previousDialogKindRef = useRef(state.activeDialog?.kind ?? null);

  useEffect(() => {
    phaseRef.current = state.phase;
    windupCountRef.current = state.windupCount;
    activeDialogRef.current = state.activeDialog;
  }, [state.phase, state.windupCount, state.activeDialog]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const clearRevealTimer = useCallback((): void => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  // Follow OS reduced-motion preference automatically
  useEffect(() => {
    return subscribeSystemReducedMotion((matches) => {
      setReducedMotion(matches);
    });
  }, []);

  // Manage crystal music box Web Audio synthesizer lifecycle
  useEffect(() => {
    const audio = createMusicBoxAudio();
    audioRef.current = audio;
    return () => {
      audioRef.current = null;
      audio.dispose();
    };
  }, []);

  // Play finale chime whenever the Finale letter opens
  useEffect(() => {
    const currentKind = state.activeDialog?.kind ?? null;
    if (currentKind === 'finale' && previousDialogKindRef.current !== 'finale') {
      audioRef.current?.playFinaleChime();
    }
    previousDialogKindRef.current = currentKind;
  }, [state.activeDialog]);

  // Propagate reducedMotion to engine and complete any in-flight reveal cleanly
  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
    if (reducedMotion && phaseRef.current === 'revealingCrystal') {
      clearRevealTimer();
      revealTimerRef.current = window.setTimeout(() => {
        revealTimerRef.current = null;
        dispatch({ type: 'CRYSTAL_REVEALED' });
      }, REDUCED_MOTION_REVEAL_MS);
    }
  }, [clearRevealTimer, reducedMotion]);

  // Sync opened 14-star constellation state & finale glow to 3D engine whenever progress changes
  useEffect(() => {
    engineRef.current?.syncOpenedStars(state.openedStarIds, state.finaleUnlocked);
  }, [state.openedStarIds, state.finaleUnlocked]);

  const runPreload = useCallback((engine: StoryEngineAdapter): void => {
    const token = sessionTokenRef.current + 1;
    sessionTokenRef.current = token;

    engine
      .preloadScene1()
      .then(() => {
        if (sessionTokenRef.current !== token) {
          return;
        }
        dispatch({ type: 'ASSETS_LOADED' });
      })
      .catch(() => {
        if (sessionTokenRef.current !== token) {
          return;
        }
        dispatch({ type: 'ASSETS_FAILED' });
      });
  }, []);

  // Mount WebGL engine once and preload Scene 1 behind the Home crystal veil
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) {
      return;
    }

    const engine = engineFactory(host);
    engineRef.current = engine;
    engine.setReducedMotion(reducedMotionRef.current);
    engine.onProjectedStars?.((points) => {
      setProjectedStars(points);
    });
    runPreload(engine);

    return () => {
      sessionTokenRef.current += 1;
      clearRevealTimer();
      engine.onProjectedStars?.(null);
      engineRef.current = null;
      engine.dispose();
    };
  }, [clearRevealTimer, engineFactory, runPreload]);

  const revealCrystal = useCallback((): void => {
    if (phaseRef.current !== 'homeReady') {
      return;
    }

    phaseRef.current = 'revealingCrystal';
    dispatch({ type: 'REVEAL_CRYSTAL' });
    audioRef.current?.playRevealChime();
    engineRef.current?.enterScene1(reducedMotionRef.current);

    clearRevealTimer();
    const delayMs = reducedMotionRef.current
      ? REDUCED_MOTION_REVEAL_MS
      : Math.round(STORY_TIMINGS.crystalRevealSeconds * 1000);

    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = null;
      dispatch({ type: 'CRYSTAL_REVEALED' });
    }, delayMs);
  }, [clearRevealTimer]);

  const retryLoad = useCallback((): void => {
    if (phaseRef.current !== 'homeError' || !engineRef.current) {
      return;
    }
    phaseRef.current = 'homeLoading';
    dispatch({ type: 'RETRY_LOAD' });
    runPreload(engineRef.current);
  }, [runPreload]);

  const toggleSound = useCallback((): void => {
    setSoundEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const startWindup = useCallback((): void => {
    if (phaseRef.current !== 'scene1Ready' || windupCountRef.current >= 3 || !engineRef.current) {
      return;
    }

    const nextStep = (windupCountRef.current + 1) as 1 | 2 | 3;
    const token = sessionTokenRef.current;
    phaseRef.current = 'winding';
    dispatch({ type: 'START_WINDUP' });
    audioRef.current?.playWindupChime(nextStep);

    engineRef.current
      .playWindupStep(nextStep, reducedMotionRef.current)
      .then(() => {
        if (sessionTokenRef.current !== token) {
          return;
        }
        dispatch({ type: 'WINDUP_STEP_COMPLETED' });
        if (nextStep === 3 && engineRef.current) {
          return engineRef.current.transitionToConstellation(reducedMotionRef.current).then(() => {
            if (sessionTokenRef.current !== token) {
              return;
            }
            dispatch({ type: 'TRANSITION_COMPLETED' });
          });
        }
        return undefined;
      })
      .catch(() => {
        // Keep current state stable if engine disposed mid-animation
      });
  }, []);

  const openStar = useCallback((starId: StarId): void => {
    const order = STAR_IDS.indexOf(starId) + 1;
    audioRef.current?.playStarChime(order > 0 ? order : 1);
    engineRef.current?.setHighlightedStar?.(starId);
    dispatch({ type: 'OPEN_STAR', starId });
  }, []);

  const navigateStar = useCallback((direction: 'prev' | 'next'): void => {
    const dialog = activeDialogRef.current;
    if (phaseRef.current !== 'scene2Ready' || dialog?.kind !== 'star') {
      return;
    }
    const currentIdx = STAR_IDS.indexOf(dialog.starId);
    if (currentIdx >= 0) {
      const delta = direction === 'next' ? 1 : -1;
      const nextIdx = (currentIdx + delta + STAR_IDS.length) % STAR_IDS.length;
      const nextStarId = STAR_IDS[nextIdx]!;
      audioRef.current?.playStarChime(nextIdx + 1);
      engineRef.current?.setHighlightedStar?.(nextStarId);
    }
    dispatch({ type: 'NAVIGATE_STAR', direction });
  }, []);

  const highlightStar = useCallback((starId: StarId | null): void => {
    engineRef.current?.setHighlightedStar?.(starId);
  }, []);

  const openFinale = useCallback((): void => {
    engineRef.current?.setHighlightedStar?.(null);
    dispatch({ type: 'OPEN_FINALE' });
  }, []);

  const closeDialog = useCallback((): void => {
    engineRef.current?.setHighlightedStar?.(null);
    dispatch({ type: 'CLOSE_DIALOG' });
  }, []);

  const resetStory = useCallback((): void => {
    sessionTokenRef.current += 1;
    clearRevealTimer();
    setProjectedStars([]);
    engineRef.current?.setHighlightedStar?.(null);
    engineRef.current?.resetToScene1();
    dispatch({ type: 'RESET_STORY' });
  }, [clearRevealTimer]);

  return {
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
  };
}
