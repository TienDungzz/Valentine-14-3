import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createInitialStoryState, transitionStoryState, type StoryState } from '@/domain/story';
import { createStoryEngine, type StoryEngineAdapter } from '@/engine';
import { STORY_TIMINGS } from '@/shared/config';
import { getSystemReducedMotion, subscribeSystemReducedMotion } from '@/shared/lib';

export type StoryEngineFactory = (container: HTMLElement) => StoryEngineAdapter;

export interface UseStoryControllerOptions {
  readonly engineFactory?: StoryEngineFactory;
}

export interface StoryController {
  readonly state: StoryState;
  readonly reducedMotion: boolean;
  readonly canvasHostRef: React.RefObject<HTMLDivElement | null>;
  revealCrystal(): void;
  retryLoad(): void;
  toggleReducedMotion(): void;
  startWindup(): void;
  resetStory(): void;
}

const REDUCED_MOTION_REVEAL_MS = 160;

export function useStoryController(options: UseStoryControllerOptions = {}): StoryController {
  const { engineFactory = createStoryEngine } = options;

  const [state, dispatch] = useReducer(transitionStoryState, undefined, createInitialStoryState);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => getSystemReducedMotion());
  const manualMotionOverrideRef = useRef(false);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StoryEngineAdapter | null>(null);
  const sessionTokenRef = useRef(0);
  const revealTimerRef = useRef<number | null>(null);
  const phaseRef = useRef(state.phase);
  const windupCountRef = useRef(state.windupCount);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    phaseRef.current = state.phase;
    windupCountRef.current = state.windupCount;
  }, [state.phase, state.windupCount]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const clearRevealTimer = useCallback((): void => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  // Follow OS reduced-motion preference unless user explicitly toggled it
  useEffect(() => {
    return subscribeSystemReducedMotion((matches) => {
      if (!manualMotionOverrideRef.current) {
        setReducedMotion(matches);
      }
    });
  }, []);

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
    runPreload(engine);

    return () => {
      sessionTokenRef.current += 1;
      clearRevealTimer();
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

  const toggleReducedMotion = useCallback((): void => {
    manualMotionOverrideRef.current = true;
    setReducedMotion((prev) => {
      const next = !prev;
      reducedMotionRef.current = next;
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

  const resetStory = useCallback((): void => {
    sessionTokenRef.current += 1;
    clearRevealTimer();
    engineRef.current?.resetToScene1();
    dispatch({ type: 'RESET_STORY' });
  }, [clearRevealTimer]);

  return {
    state,
    reducedMotion,
    canvasHostRef,
    revealCrystal,
    retryLoad,
    toggleReducedMotion,
    startWindup,
    resetStory,
  };
}
