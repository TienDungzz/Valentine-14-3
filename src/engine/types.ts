import type { StarId, WindupStep } from '@/domain/messages';

export interface ProjectedStarPoint {
  readonly id: StarId;
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
}

export type MusicBoxLidPreviewPose = 'closed' | 'half' | 'open';

export interface StoryEngineAdapter {
  preloadScene1(): Promise<void>;
  enterScene1(reducedMotion: boolean): void;
  setLidPreviewPose(pose: MusicBoxLidPreviewPose): void;
  playWindupStep(step: WindupStep, reducedMotion: boolean): Promise<void>;
  transitionToConstellation(reducedMotion: boolean): Promise<void>;
  syncOpenedStars(openedStarIds: ReadonlySet<StarId>, finaleUnlocked: boolean): void;
  setHighlightedStar?(starId: StarId | null): void;
  onProjectedStars?(listener: ((points: readonly ProjectedStarPoint[]) => void) | null): void;
  resetToScene1(): void;
  setReducedMotion(enabled: boolean): void;
  dispose(): void;
}
