import { STAR_IDS, type StarId, type WindupStep } from '../messages';
import type { StoryEvent, StoryState } from './types';

const TOTAL_WINDUP_STEPS = 3;
const TOTAL_STARS = STAR_IDS.length;

export function createInitialStoryState(): StoryState {
  return {
    phase: 'homeLoading',
    windupCount: 0,
    activeWindupStep: null,
    openedStarIds: new Set<StarId>(),
    activeDialog: null,
    finaleUnlocked: false,
    finaleAutoShown: false,
  };
}

export function transitionStoryState(state: StoryState, event: StoryEvent): StoryState {
  switch (event.type) {
    case 'ASSETS_LOADED': {
      if (state.phase !== 'homeLoading') {
        return state;
      }
      return { ...state, phase: 'homeReady' };
    }

    case 'ASSETS_FAILED': {
      if (state.phase !== 'homeLoading') {
        return state;
      }
      return { ...state, phase: 'homeError' };
    }

    case 'RETRY_LOAD': {
      if (state.phase !== 'homeError') {
        return state;
      }
      return { ...state, phase: 'homeLoading' };
    }

    case 'REVEAL_CRYSTAL': {
      if (state.phase !== 'homeReady') {
        return state;
      }
      return { ...state, phase: 'revealingCrystal' };
    }

    case 'CRYSTAL_REVEALED': {
      if (state.phase !== 'revealingCrystal') {
        return state;
      }
      return { ...state, phase: 'scene1Ready' };
    }

    case 'START_WINDUP': {
      if (state.phase !== 'scene1Ready' || state.windupCount >= TOTAL_WINDUP_STEPS) {
        return state;
      }
      const nextStep = (state.windupCount + 1) as WindupStep;
      return {
        ...state,
        phase: 'winding',
        activeWindupStep: nextStep,
      };
    }

    case 'WINDUP_STEP_COMPLETED': {
      if (state.phase !== 'winding' || state.activeWindupStep === null) {
        return state;
      }
      const completedCount = state.activeWindupStep;
      if (completedCount >= TOTAL_WINDUP_STEPS) {
        return {
          ...state,
          phase: 'transitioning',
          windupCount: 3,
          activeWindupStep: null,
        };
      }
      return {
        ...state,
        phase: 'scene1Ready',
        windupCount: completedCount,
        activeWindupStep: null,
      };
    }

    case 'TRANSITION_COMPLETED': {
      if (state.phase !== 'transitioning') {
        return state;
      }
      return {
        ...state,
        phase: 'scene2Ready',
      };
    }

    case 'OPEN_STAR': {
      if (state.phase !== 'scene2Ready' || state.activeDialog !== null) {
        return state;
      }
      const alreadyOpened = state.openedStarIds.has(event.starId);
      const nextOpened = alreadyOpened
        ? state.openedStarIds
        : new Set<StarId>([...state.openedStarIds, event.starId]);
      const nextFinaleUnlocked = state.finaleUnlocked || nextOpened.size === TOTAL_STARS;

      return {
        ...state,
        openedStarIds: nextOpened,
        activeDialog: { kind: 'star', starId: event.starId },
        finaleUnlocked: nextFinaleUnlocked,
      };
    }

    case 'NAVIGATE_STAR': {
      if (state.phase !== 'scene2Ready' || state.activeDialog?.kind !== 'star') {
        return state;
      }
      const currentIdx = STAR_IDS.indexOf(state.activeDialog.starId);
      if (currentIdx < 0) {
        return state;
      }
      const delta = event.direction === 'next' ? 1 : -1;
      const nextIdx = (currentIdx + delta + TOTAL_STARS) % TOTAL_STARS;
      const nextStarId = STAR_IDS[nextIdx]!;
      const alreadyOpened = state.openedStarIds.has(nextStarId);
      const nextOpened = alreadyOpened
        ? state.openedStarIds
        : new Set<StarId>([...state.openedStarIds, nextStarId]);
      const nextFinaleUnlocked = state.finaleUnlocked || nextOpened.size === TOTAL_STARS;

      return {
        ...state,
        openedStarIds: nextOpened,
        activeDialog: { kind: 'star', starId: nextStarId },
        finaleUnlocked: nextFinaleUnlocked,
      };
    }

    case 'OPEN_FINALE': {
      if (state.phase !== 'scene2Ready' || state.activeDialog !== null || !state.finaleUnlocked) {
        return state;
      }
      return {
        ...state,
        activeDialog: { kind: 'finale' },
        finaleAutoShown: true,
      };
    }

    case 'CLOSE_DIALOG': {
      if (state.phase !== 'scene2Ready' || state.activeDialog === null) {
        return state;
      }
      if (state.activeDialog.kind === 'star' && state.finaleUnlocked && !state.finaleAutoShown) {
        return {
          ...state,
          activeDialog: { kind: 'finale' },
          finaleAutoShown: true,
        };
      }
      return {
        ...state,
        activeDialog: null,
      };
    }

    case 'RESET_STORY': {
      if (
        state.phase === 'homeLoading' ||
        state.phase === 'homeError' ||
        state.phase === 'homeReady' ||
        state.phase === 'revealingCrystal'
      ) {
        return state;
      }
      return {
        phase: 'scene1Ready',
        windupCount: 0,
        activeWindupStep: null,
        openedStarIds: new Set<StarId>(),
        activeDialog: null,
        finaleUnlocked: false,
        finaleAutoShown: false,
      };
    }
  }
}
