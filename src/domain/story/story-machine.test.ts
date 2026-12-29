import { describe, expect, it } from 'vitest';
import { STAR_IDS } from '../messages';
import { createInitialStoryState, transitionStoryState } from './index';

function reachScene2Ready() {
  let state = createInitialStoryState();
  state = transitionStoryState(state, { type: 'ASSETS_LOADED' });
  state = transitionStoryState(state, { type: 'REVEAL_CRYSTAL' });
  state = transitionStoryState(state, { type: 'CRYSTAL_REVEALED' });

  for (let step = 1; step <= 3; step += 1) {
    state = transitionStoryState(state, { type: 'START_WINDUP' });
    state = transitionStoryState(state, { type: 'WINDUP_STEP_COMPLETED' });
  }

  state = transitionStoryState(state, { type: 'TRANSITION_COMPLETED' });
  return state;
}

describe('story state machine (Valentine White 14/3)', () => {
  it('handles home loading, error retry, and crystal veil reveal without duplicate triggers', () => {
    let state = createInitialStoryState();
    expect(state.phase).toBe('homeLoading');

    // Cannot reveal crystal veil while loading
    expect(transitionStoryState(state, { type: 'REVEAL_CRYSTAL' })).toBe(state);

    // Load failure -> retry -> loaded
    state = transitionStoryState(state, { type: 'ASSETS_FAILED' });
    expect(state.phase).toBe('homeError');
    state = transitionStoryState(state, { type: 'RETRY_LOAD' });
    expect(state.phase).toBe('homeLoading');
    state = transitionStoryState(state, { type: 'ASSETS_LOADED' });
    expect(state.phase).toBe('homeReady');

    // Reveal crystal once; repeated REVEAL_CRYSTAL is ignored
    state = transitionStoryState(state, { type: 'REVEAL_CRYSTAL' });
    expect(state.phase).toBe('revealingCrystal');
    expect(transitionStoryState(state, { type: 'REVEAL_CRYSTAL' })).toBe(state);

    state = transitionStoryState(state, { type: 'CRYSTAL_REVEALED' });
    expect(state.phase).toBe('scene1Ready');
    expect(state.windupCount).toBe(0);
  });

  it('requires exactly 3 windup steps before transitioning to scene 2', () => {
    let state = createInitialStoryState();
    state = transitionStoryState(state, { type: 'ASSETS_LOADED' });
    state = transitionStoryState(state, { type: 'REVEAL_CRYSTAL' });
    state = transitionStoryState(state, { type: 'CRYSTAL_REVEALED' });

    // Step 1
    state = transitionStoryState(state, { type: 'START_WINDUP' });
    expect(state.phase).toBe('winding');
    expect(state.activeWindupStep).toBe(1);
    // Duplicate click during winding is blocked
    expect(transitionStoryState(state, { type: 'START_WINDUP' })).toBe(state);
    state = transitionStoryState(state, { type: 'WINDUP_STEP_COMPLETED' });
    expect(state.phase).toBe('scene1Ready');
    expect(state.windupCount).toBe(1);

    // Step 2
    state = transitionStoryState(state, { type: 'START_WINDUP' });
    expect(state.activeWindupStep).toBe(2);
    state = transitionStoryState(state, { type: 'WINDUP_STEP_COMPLETED' });
    expect(state.phase).toBe('scene1Ready');
    expect(state.windupCount).toBe(2);

    // Step 3 -> automatic transitioning
    state = transitionStoryState(state, { type: 'START_WINDUP' });
    expect(state.activeWindupStep).toBe(3);
    state = transitionStoryState(state, { type: 'WINDUP_STEP_COMPLETED' });
    expect(state.phase).toBe('transitioning');
    expect(state.windupCount).toBe(3);

    // Cannot open stars during camera transition
    expect(transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-01' })).toBe(state);

    state = transitionStoryState(state, { type: 'TRANSITION_COMPLETED' });
    expect(state.phase).toBe('scene2Ready');
  });

  it('tracks 14 unique stars without duplicate counting and auto-opens finale once at 14/14', () => {
    let state = reachScene2Ready();

    // Open star-01 twice -> count stays 1
    state = transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-01' });
    expect(state.activeDialog).toEqual({ kind: 'star', starId: 'star-01' });
    expect(state.openedStarIds.size).toBe(1);
    // Cannot open another star while a dialog is already open
    expect(transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-02' })).toBe(state);
    state = transitionStoryState(state, { type: 'CLOSE_DIALOG' });
    expect(state.activeDialog).toBeNull();

    state = transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-01' });
    expect(state.openedStarIds.size).toBe(1);
    state = transitionStoryState(state, { type: 'CLOSE_DIALOG' });

    // Cannot open finale before 14/14
    expect(transitionStoryState(state, { type: 'OPEN_FINALE' })).toBe(state);

    // Open remaining 13 stars
    for (const starId of STAR_IDS.slice(1, 13)) {
      state = transitionStoryState(state, { type: 'OPEN_STAR', starId });
      state = transitionStoryState(state, { type: 'CLOSE_DIALOG' });
    }
    expect(state.openedStarIds.size).toBe(13);
    expect(state.finaleUnlocked).toBe(false);

    // Open the 14th star -> finale unlocks, and closing star dialog auto-opens finale once
    state = transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-14' });
    expect(state.openedStarIds.size).toBe(14);
    expect(state.finaleUnlocked).toBe(true);
    expect(state.activeDialog).toEqual({ kind: 'star', starId: 'star-14' });

    state = transitionStoryState(state, { type: 'CLOSE_DIALOG' });
    expect(state.activeDialog).toEqual({ kind: 'finale' });
    expect(state.finaleAutoShown).toBe(true);

    // Close finale
    state = transitionStoryState(state, { type: 'CLOSE_DIALOG' });
    expect(state.activeDialog).toBeNull();

    // Reopening a star and closing does NOT auto-open finale again
    state = transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-05' });
    state = transitionStoryState(state, { type: 'CLOSE_DIALOG' });
    expect(state.activeDialog).toBeNull();

    // Manual reopen of finale works
    state = transitionStoryState(state, { type: 'OPEN_FINALE' });
    expect(state.activeDialog).toEqual({ kind: 'finale' });
  });

  it('resets cleanly back to scene1Ready without showing the home crystal veil again', () => {
    let state = reachScene2Ready();
    state = transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-01' });

    state = transitionStoryState(state, { type: 'RESET_STORY' });
    expect(state.phase).toBe('scene1Ready');
    expect(state.windupCount).toBe(0);
    expect(state.activeWindupStep).toBeNull();
    expect(state.openedStarIds.size).toBe(0);
    expect(state.activeDialog).toBeNull();
    expect(state.finaleUnlocked).toBe(false);
    expect(state.finaleAutoShown).toBe(false);
  });

  it('supports circular prev/next navigation across all 14 stars while updating progress and unlocking finale', () => {
    let state = reachScene2Ready();

    // Ignored when no star dialog is open
    expect(transitionStoryState(state, { type: 'NAVIGATE_STAR', direction: 'next' })).toBe(state);

    // Start at star-01 -> prev wraps to star-14
    state = transitionStoryState(state, { type: 'OPEN_STAR', starId: 'star-01' });
    state = transitionStoryState(state, { type: 'NAVIGATE_STAR', direction: 'prev' });
    expect(state.activeDialog).toEqual({ kind: 'star', starId: 'star-14' });
    expect(state.openedStarIds.size).toBe(2);

    // Next wraps back to star-01 without incrementing count
    state = transitionStoryState(state, { type: 'NAVIGATE_STAR', direction: 'next' });
    expect(state.activeDialog).toEqual({ kind: 'star', starId: 'star-01' });
    expect(state.openedStarIds.size).toBe(2);

    // Step next 12 times (star-02..star-13) -> unlocks 14/14!
    for (let i = 0; i < 12; i += 1) {
      state = transitionStoryState(state, { type: 'NAVIGATE_STAR', direction: 'next' });
    }
    expect(state.activeDialog).toEqual({ kind: 'star', starId: 'star-13' });
    expect(state.openedStarIds.size).toBe(14);
    expect(state.finaleUnlocked).toBe(true);

    // Closing dialog now auto-opens finale once
    state = transitionStoryState(state, { type: 'CLOSE_DIALOG' });
    expect(state.activeDialog).toEqual({ kind: 'finale' });
    // NAVIGATE_STAR is ignored while Finale is open
    expect(transitionStoryState(state, { type: 'NAVIGATE_STAR', direction: 'next' })).toBe(state);
  });
});
