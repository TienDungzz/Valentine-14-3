import type { StarId, WindupStep } from '../messages';

export type StoryPhase =
  | 'homeLoading'
  | 'homeError'
  | 'homeReady'
  | 'revealingCrystal'
  | 'scene1Ready'
  | 'winding'
  | 'transitioning'
  | 'scene2Ready';

export type WindupCount = 0 | WindupStep;

export type ActiveDialog =
  { readonly kind: 'star'; readonly starId: StarId } | { readonly kind: 'finale' };

export interface StoryState {
  readonly phase: StoryPhase;
  readonly windupCount: WindupCount;
  readonly activeWindupStep: WindupStep | null;
  readonly openedStarIds: ReadonlySet<StarId>;
  readonly activeDialog: ActiveDialog | null;
  readonly finaleUnlocked: boolean;
  readonly finaleAutoShown: boolean;
}

export type StoryEvent =
  | { readonly type: 'ASSETS_LOADED' }
  | { readonly type: 'ASSETS_FAILED' }
  | { readonly type: 'RETRY_LOAD' }
  | { readonly type: 'REVEAL_CRYSTAL' }
  | { readonly type: 'CRYSTAL_REVEALED' }
  | { readonly type: 'START_WINDUP' }
  | { readonly type: 'WINDUP_STEP_COMPLETED' }
  | { readonly type: 'TRANSITION_COMPLETED' }
  | { readonly type: 'OPEN_STAR'; readonly starId: StarId }
  | { readonly type: 'NAVIGATE_STAR'; readonly direction: 'prev' | 'next' }
  | { readonly type: 'OPEN_FINALE' }
  | { readonly type: 'CLOSE_DIALOG' }
  | { readonly type: 'RESET_STORY' };
