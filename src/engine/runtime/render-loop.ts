import { STORY_TIMINGS } from '@/shared/config';

export type FrameUpdateCallback = (deltaSeconds: number, elapsedSeconds: number) => void;

export class RenderLoop {
  private readonly onUpdate: FrameUpdateCallback;
  private rafId: number | null = null;
  private lastTimestampMs: number | null = null;
  private elapsedSeconds = 0;
  private running = false;
  private pausedByVisibility = false;

  constructor(onUpdate: FrameUpdateCallback) {
    this.onUpdate = onUpdate;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.pausedByVisibility = document.hidden;
    if (!this.pausedByVisibility) {
      this.scheduleNextFrame();
    }
  }

  stop(): void {
    this.running = false;
    this.cancelFrame();
    this.lastTimestampMs = null;
  }

  dispose(): void {
    this.stop();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private readonly handleVisibilityChange = (): void => {
    if (!this.running) {
      return;
    }
    if (document.hidden) {
      this.pausedByVisibility = true;
      this.cancelFrame();
      this.lastTimestampMs = null;
    } else if (this.pausedByVisibility) {
      this.pausedByVisibility = false;
      this.lastTimestampMs = null;
      this.scheduleNextFrame();
    }
  };

  private readonly tick = (timestampMs: number): void => {
    this.rafId = null;
    if (!this.running || this.pausedByVisibility) {
      return;
    }

    const rawDelta =
      this.lastTimestampMs === null ? 0 : (timestampMs - this.lastTimestampMs) / 1000;
    this.lastTimestampMs = timestampMs;

    const deltaSeconds = Math.min(Math.max(rawDelta, 0), STORY_TIMINGS.maxDeltaSeconds);
    this.elapsedSeconds += deltaSeconds;
    this.onUpdate(deltaSeconds, this.elapsedSeconds);

    if (this.running && !this.pausedByVisibility) {
      this.scheduleNextFrame();
    }
  };

  private scheduleNextFrame(): void {
    if (this.rafId !== null) {
      return;
    }
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private cancelFrame(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
